# BG3 — BÁO CÁO CHẤT LƯỢNG DỮ LIỆU, QUY TẮC LÀM SẠCH & MÔ HÌNH DỮ LIỆU CHUẨN HÓA

| Thông tin tài liệu | Chi tiết |
|---|---|
| **Mã hồ sơ / Đề tài** | DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM) |
| **Hạng mục bàn giao** | Hạng mục C – Sản phẩm bàn giao **BG3** (Đồng bộ 2 Quá trình với Web App `Be Mobility Studio`) |
| **Mã nguồn pipeline** | `src/scripts/02_data_cleaning_and_modeling.py` (chạy hoàn tất trong **27,0 giây**, 0 warning) |
| **Tệp đối soát tự động** | `data/processed/cleaning_audit_log.json` & bộ kiểm thử `tests/test_step3_cleaning.py` (**14/14 PASS**) |
| **3 bảng sạch đầu ra** | `trips_clean.parquet` (63,58 MB) · `zone_hour_panel.parquet` (14,19 MB) · `driver_cohort.parquet` (0,78 MB) |
| **Bảng ngoài tích hợp** | `data/external/ext_holidays_events_hcmc.csv` · `data/external/ext_hcmc_flood_zones.csv` |

> [!NOTE]
> **Nguyên tắc làm sạch bảo toàn thông tin (Zero Arbitrary Deletion):** Trong tổng số **3.599.958** dòng gốc, pipeline **CHỈ loại bỏ đúng 4.000 dòng trùng lặp tuyệt đối** ở `trip_requests.csv` (`0,11%`). Toàn bộ **434.707** lượt lỗi định dạng, lỗi đơn vị, cước đảo dấu, thiếu giờ đăng xuất, sai ngày gia nhập và khuyết giá trị đều được **sửa chữa tất định hoặc gán `NULL` kèm cờ kiểm toán (`is_*_fixed` / `is_*_imputed`)** để đảm bảo tính tái lập 100%.

---

## QUÁ TRÌNH 1 — KIỂM TOÁN DỮ LIỆU GỐC (TRƯỚC LÀM SẠCH)

### 1.1. Bốn chỉ số tổng quan dữ liệu thô (`/data/raw/`)

| Chỉ tiêu kiểm toán dữ liệu gốc | Giá trị thực tế | Ghi chú đối chiếu |
|---|---:|---|
| **Tổng số dòng gốc (6 tệp CSV)** | **3.599.958 dòng** | Đọc nguyên trạng 100% từ `/data/raw/` |
| **Tổng lượt lỗi phát hiện (11 nhóm lỗi)** | **438.707 lượt** | Gồm `4.000` bản ghi trùng tuyệt đối + `434.707` lượt sai định dạng / giá trị / khuyết |
| **Tỷ lệ lượt lỗi trên tổng dòng gốc** | **12,19%** | Tính chuẩn bằng `calcErrorRate()`; riêng nhóm lỗi nghiêm trọng phá KPI/khóa ngoại chỉ **0,79%** (`28.294` lượt) |
| **Số bảng phát hiện có lỗi** | **5 / 6 bảng** | 5 bảng giao dịch có lỗi; riêng `zones.csv` sạch chuẩn 30/30 dòng làm danh mục gốc |

### 1.2. Danh mục 11 lỗi phát hiện trên dữ liệu gốc

| Mã QT | Bảng gốc | Cột bị lỗi | Mô tả lỗi dễ hiểu | Ví dụ giá trị lỗi thực tế | Số dòng ảnh hưởng | Tỷ lệ % (trên bảng) |
|---|---|---|---|---|---:|---:|
| **R01** | `trip_requests` | `request_id` | Yêu cầu đặt xe trùng lặp tuyệt đối (giống nhau 100% mọi cột) | `RQ00000547` xuất hiện 2 lần giống hệt nhau | **4.000** | 0,19% |
| **R02** | `trip_requests` | `request_ts` | Hỗn hợp 2 định dạng thời gian (`DD/MM/YYYY HH:MM`) & mất phần giây | `RQ00000001`: `01/01/2024 00:02` vs `2024-01-01 00:02:35` | **410.413** | 19,97% |
| **R03** | `trip_requests` | `pickup_zone` | Mã khu vực viết thường, thiếu số `0` đệm (`z1`–`z30`) làm đứt khóa ngoại | `RQ00000421`: `z10` thay vì `Z10` (không khớp `zones.csv`) | **8.152** | 0,40% |
| **R04** | `trip_requests` | `est_fare` | Cước phí ước tính mang giá trị âm (`< 0`) do lỗi đảo dấu | `RQ00001037`: `-20.000 đ` (`min = -430.000 đ`) | **1.198** | 0,06% |
| **R05** | `trip_requests` | `surge_multiplier` | Thiếu hệ số giá động (`NULL`) ngẫu nhiên | `RQ00000057`: `surge_multiplier = NaN` tại `Z27` lúc `05h` | **6.167** | 0,30% |
| **R06** | `trip_requests` | `pickup_eta_min` & `actual_pickup_min` | Thời gian đón thực tế mang mã lỗi cực đoan `999.0` phút (`pickup_eta_min` sạch trong `[1,0; 48,4]`) | `RQ00000589`: `actual_pickup_min = 999.0` phút | **3.429** | 0,17% |
| **R07** | `weather_hourly` | `rain_mm` | Thiếu giá trị đo lượng mưa theo giờ (`NULL`) | `2024-01-01 07:00` cụm Trung tâm có `rain_mm = NaN` | **938** | 1,07% |
| **R08** | `events` | `expected_attendance` | Thiếu quy mô khán giả dự kiến (`NULL`) | `EV008` (Lễ hội Ánh Sáng 2024) có `expected_attendance = NaN` | **6** | 3,80% |
| **R09** | `driver_shifts` | `online_hours` | Lưu sai đơn vị **phút** thay vì **giờ** (`> 24`, miền `90–780`) | `D00001` ngày `05/10/2025` (`15:51–23:50`) ghi `479,4` | **2.899** | 0,20% |
| **R10** | `driver_shifts` | `logout_ts` | Ca làm việc có giờ đăng nhập & số giờ chạy nhưng thiếu giờ đăng xuất (`NULL`) | `D00003` ngày `20/06/2024`: `login 08:23`, `7,38h`, `logout = NaN` | **1.445** | 0,10% |
| **R11** | `drivers` | `join_date` | Ngày gia nhập muộn hơn ca làm việc đầu tiên (gồm 7 tài xế ghi tháng `01/2026`) | `D03430`: `join_date = 2026-01-24`, ca đầu `2025-12-11` | **60** | 0,71% |

> *Ghi chú đối soát trước vs. sau khử trùng ở `trip_requests`:* Do **R01** loại 4.000 dòng trùng lặp trước khi chạy các quy tắc sửa cột, số dòng lỗi giảm đúng bằng số dòng lỗi nằm trong 4.000 bản ghi trùng (`411.179 → 410.413`, `8.172 → 8.152`, `1.203 → 1.198`, `6.183 → 6.167`, `3.432 → 3.429`).

### 1.3. Mẫu 9 dòng dữ liệu gốc có lỗi thực tế (Raw Sample)

| Bảng gốc | Mã định danh | Thời gian / Ngày | Khu vực | Cước / Giờ chạy | Giá / Đón / Ghi chú | Vị trí & Lỗi phát hiện |
|---|---|---|---|---|---|---|
| `trip_requests` | **`RQ00000547 (×2)`** | `2024-01-01 09:07:49` | `Z06` | `116.000 đ` | `1,0× · Đón 5,0p` | Trùng lặp tuyệt đối 2 dòng (R01) |
| `trip_requests` | `RQ00000001` | **`01/01/2024 00:02`** | `Z23` | `117.000 đ` | `1,0× · Đón 4,3p` | Sai định dạng & mất giây (R02) |
| `trip_requests` | `RQ00000421` | `2024-01-01 08:24:58` | **`z10`** | `89.000 đ` | `1,2× · Đón 9,6p` | Mã viết thường đứt khóa ngoại (R03) |
| `trip_requests` | `RQ00001037` | `2024-01-01 13:55:17` | `Z12` | **`-20.000 đ`** | `1,0× · Đón 4,7p` | Cước phí âm đảo dấu (R04) |
| `trip_requests` | `RQ00000057` | `2024-01-01 05:31:28` | `Z27` | `126.000 đ` | **`Surge = NULL`** | Thiếu hệ số giá động (R05) |
| `trip_requests` | `RQ00000589` | `2024-01-01 09:32:41` | `Z06` | `106.000 đ` | **`Đón thực = 999,0p`** | Mã lỗi đón cực đoan 999 phút (R06) |
| `driver_shifts` | `D00001 · 05/10/25` | `15:51 → 23:50` | Ca trực | **`479,4 (phút)`** | `logout` hợp lệ | Lưu bằng phút thay vì giờ (R09) |
| `driver_shifts` | `D00003 · 20/06/24` | **`08:23 → NULL`** | Ca trực | `7,38 giờ` | Thiếu giờ thoát | Thiếu thời điểm đăng xuất (R10) |
| `drivers` | `D03430` | **`Gia nhập: 2026-01-24`** | `Z08` | `Ca đầu: 2025-12-11` | Lệch `+44` ngày | Ngày gia nhập tương lai > ca đầu (R11) |

---

## QUÁ TRÌNH 2 — KẾT QUẢ LÀM SẠCH & DỮ LIỆU CHUẨN HÓA (SAU LÀM SẠCH)

### 2.1. Bảng đối soát số dòng Trước – Loại – Sửa – Sau làm sạch (Khớp 100%)

| Bảng dữ liệu | Số dòng gốc | Số dòng loại bỏ | Số lượt sửa / chuẩn hóa | Số dòng sạch | Kiểm tra khớp (`Gốc = Sạch + Loại`) |
|---|---:|---:|---:|---:|---|
| `zones.csv` | 30 | 0 | 0 | **30** | **Khớp 100%** *(bảng chuẩn)* |
| `drivers.csv` | 8.400 | 0 | 60 | **8.400** | **Khớp 100%** *(7 mã 01/2026)* |
| `driver_shifts.csv` | 1.448.177 | 0 | 4.344 | **1.448.177** | **Khớp 100%** *(2.899 R09 + 1.445 R10)* |
| `trip_requests.csv` | 2.055.473 | **4.000** | 429.359 | **2.051.473** | **Khớp 100%** *(loại trùng R01)* |
| `weather_hourly.csv` | 87.720 | 0 | 938 | **87.720** | **Khớp 100%** *(nội suy R07)* |
| `events.csv` | 158 | 0 | 6 | **158** | **Khớp 100%** *(điền trung vị R08)* |
| **TỔNG CỘNG (6 bảng)** | **3.599.958** | **4.000** | **434.707** | **3.595.958** | **Khớp 100% (`99,89%` giữ lại)** |

### 2.2. So sánh trực quan Trước → Sau làm sạch (9 bản ghi thực tế)

| Bản ghi (Bảng) | Trường dữ liệu | Giá trị gốc (Lỗi) | Giá trị sau làm sạch | Quy tắc làm sạch đã áp dụng |
|---|---|---|---|---|
| `RQ00000547` (`trip_requests`) | `request_id` | Xuất hiện 2 dòng trùng 100% | **Giữ 1 bản ghi duy nhất (`Z06`, `116.000 đ`)** | **R01:** Loại trùng theo `request_id` (`keep='first'`). |
| `RQ00000001` (`trip_requests`) | `request_ts` | `01/01/2024 00:02` (mất giây) | **`2024-01-01 00:02:00` (ISO-8601)** | **R02:** Parse tường minh 2 định dạng + gắn cờ `is_ts_missing_seconds = 1`. |
| `RQ00000421` (`trip_requests`) | `pickup_zone` | `z10` (đứt khóa ngoại `zones`) | **`Z10` (Quận 11 · khớp 100%)** | **R03:** Viết hoa + đệm số `0` 2 chữ số (`z1 → Z01`) + cờ `is_pickup_zone_fixed = 1`. |
| `RQ00001037` (`trip_requests`) | `est_fare` | `-20.000 đ` (giá trị âm) | **`20.000 đ` (khớp đơn giá/km)** | **R04:** Lấy trị tuyệt đối `abs(est_fare)` + gắn cờ `is_est_fare_sign_fixed = 1`. |
| `RQ00000057` (`trip_requests`) | `surge_multiplier` | `NULL (NaN)` | **`1,0×` (trung vị `Z27` lúc `05h`)** | **R05:** Nội suy trung vị cùng `(pickup_zone, giờ thực tế)` + gắn cờ `is_surge_imputed = 1`. |
| `RQ00000589` (`trip_requests`) | `actual_pickup_min` | `999,0` phút (mã lỗi) | **`NULL` (bỏ khỏi trung bình đón)** | **R06:** Gán `NULL` cho `> 90p` hoặc `≤ 0` + cờ `is_actual_pickup_invalid = 1`; giữ `NULL` hợp lệ của `pickup_eta_min` cho `'Không có tài xế'`. |
| `D00001 · 05/10/25` (`shifts`) | `online_hours` | `479,4` (nhầm đơn vị phút) | **`7,99` giờ (khớp `15:51–23:50`)** | **R09:** Chia `60` cho toàn bộ ca `online_hours > 24` + gắn cờ `is_online_hours_unit_fixed = 1`. |
| `D00003 · 20/06/24` (`shifts`) | `logout_ts` | `NULL` (`login 08:23`, `7,38h`) | **`2024-06-20 15:45:48`** | **R10:** Chạy sau R09, tái tạo `login_ts + online_hours` (KHÔNG xóa ca) + gắn cờ `is_logout_imputed = 1`. |
| `D03430` (`drivers`) | `effective_join_date` | `2026-01-24` (sau ca đầu `11/12/25`) | **`2025-12-11` (giữ `raw_join_date`)** | **R11:** KHÔNG xóa tài xế; tạo `effective_join_date = min(raw_join_date, first_shift_date)` + gắn cờ `has_join_date_anomaly = 1`. |

### 2.3. Đánh giá Chất lượng dữ liệu Trước vs. Sau làm sạch theo 5 chiều chuẩn

| Chiều chất lượng dữ liệu | Điểm Trước | Điểm Sau | Cải thiện | Chi tiết đối chiếu Trước vs. Sau làm sạch |
|---|---:|---:|---:|---|
| **1. Đầy đủ (Completeness)** | **78,2%** | **100,0%** | `+21,8 đ%` | Khắc phục `6.167` surge NULL, `1.445` logout NULL, `938` mưa NULL, `6` sự kiện NULL và điền đủ `114.642` ô 0 cầu lên lưới chuẩn `526.320` ô. Giữ nguyên `NULL` hợp lệ ở `driver_id`/`pickup_eta_min` cho trạng thái `'Không có tài xế'`. |
| **2. Không trùng lặp (Uniqueness)** | **99,8%** | **100,0%** | `+0,2 đ%` | Loại chính xác `4.000` bản ghi trùng tuyệt đối ở `trip_requests`; bảo toàn `2.051.473` `request_id` duy nhất. |
| **3. Hợp lệ (Validity)** | **79,6%** | **100,0%** | `+20,4 đ%` | Chuẩn hóa `410.413` chuỗi ngày giờ về ISO-8601, sửa `1.198` cước âm, vô hiệu hóa `3.429` mã đón `999,0p` và quy đổi `2.899` ca `online_hours` từ phút về giờ (`[1,5; 13,0]`h). |
| **4. Nhất quán (Consistency)** | **99,3%** | **100,0%** | `+0,7 đ%` | Chuẩn hóa `8.152` mã `z1–z30` → `Z01–Z30`, khôi phục `100%` khóa ngoại `zones`/`weather_hourly` (0 bản ghi mồ côi), sửa `60` tài xế lệch ngày gia nhập và khớp `SUM(panel.total_requests) = 2.051.473`. |
| **5. Kịp thời & Phủ giờ (Timeliness)** | **99,2%** | **100,0%** | `+0,8 đ%` | Phủ đủ 731 ngày / 17.544 giờ (`01/01/2024 – 31/12/2025`), cắt biên chính xác 140 ca xuyên đêm sang `01/01/2026` và đưa 7 tài xế có `join_date` ở `01/2026` về `effective_join_date ≤ 2025-12-31`. |

### 2.4. Đặc tả 3 bảng dữ liệu sạch đầu ra `.parquet` (`/data/processed/`)

Tất cả 3 bảng được nén bằng `pyarrow`, giảm dung lượng **4,3 lần** so với CSV thô (tổng chỉ **78,55 MB** thay vì 340,6 MB) và đọc vào RAM trong `< 1 giây`:

| STT | Tên tệp (`/data/processed/`) | Quy mô & Dung lượng | Phục vụ câu hỏi | Nội dung & Các cột dẫn xuất cốt lõi |
|---|---|---|---|---|
| **1** | `trips_clean.parquet` | **2.051.473 dòng × 48 cột** *(63,58 MB)* | **Q1, Q3, Q4** | Yêu cầu đặt xe sạch & khử trùng, gắn đầy đủ khu vực (`zone_type`, `weather_area`, `is_flood_prone_zone`), thời tiết (`rain_mm`, `temp_c`, `is_rain`), sự kiện (`is_event`, `is_event_dispersal`), lịch Lễ/Tết (`is_tet`, `is_holiday`), `bucket_3h` (`B0–B7`), `season` (`Mùa mưa`/`Mùa khô`), tách sạch đặc trưng lúc đặt xe cho Q4 và 6 cờ kiểm toán. |
| **2** | `zone_hour_panel.parquet` | **526.320 dòng × 51 cột** *(14,19 MB)* | **Q1, Q2, Q5, Q7, Q8** | Lưới đầy đủ `30 khu vực × 731 ngày × 24 giờ` (bảo toàn **114.642 ô có 0 yêu cầu** để không làm sai lệch WAPE Q2). Tích hợp tổng yêu cầu, hoàn thành, khách hủy, tài xế hủy, không có tài xế, `est_demand_100pct`, `FR/RCR/DCR/NDR`, cung tài xế theo giao phút (`effective_driver_hours`, `active_drivers_count`), mưa, ngập, sự kiện và Tết/Lễ. |
| **3** | `driver_cohort.parquet` | **8.400 dòng × 43 cột** *(0,78 MB)* | **Q3, Q6** | Bảng cấp từng tài xế tách rõ **5.400 tài xế mới 2024–2025** (kèm 11 tài xế chưa kích hoạt) vs 3.000 tài xế cũ, đủ chỉ số 2 tuần đầu (`geph_w1_2`, `incentive_w1_2`, `incentive_share_w1_2`), `last_shift_date`, `tenure_days` và trạng thái rời bỏ chuẩn BG1: **`is_churned` (30 ngày = `34,78%` trên 8.103 tài xế đủ điều kiện)** kèm kiểm tra độ nhạy **45 ngày (`34,03%`)**, **60 ngày (`33,23%`)** và tỷ lệ quay lại sau nghỉ ≥ 30 ngày chỉ **`1,03%`** (`86` tài xế). |
