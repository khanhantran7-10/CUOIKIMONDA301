# BG3 — BÁO CÁO CHẤT LƯỢNG DỮ LIỆU, QUY TẮC LÀM SẠCH & MÔ HÌNH DỮ LIỆU CHUẨN HÓA

| Thông tin tài liệu | Chi tiết |
|---|---|
| **Mã hồ sơ / Đề tài** | DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM) |
| **Hạng mục bàn giao** | Hạng mục C – Sản phẩm bàn giao **BG3** |
| **Mã nguồn pipeline** | `src/scripts/02_data_cleaning_and_modeling.py` (chạy hoàn tất trong **27,0 giây**, 0 warning) |
| **Tệp đối soát tự động** | `data/processed/cleaning_audit_log.json` |
| **3 bảng sạch đầu ra** | `trips_clean.parquet` (63,6 MB) · `zone_hour_panel.parquet` (14,2 MB) · `driver_cohort.parquet` (0,78 MB) |
| **2 bảng ngoài tích hợp** | `data/external/ext_holidays_events_hcmc.csv` · `data/external/ext_hcmc_flood_zones.csv` |

> [!NOTE]
> **Nguyên tắc làm sạch bảo toàn thông tin (Zero Arbitrary Deletion):** Trong tổng số **3.599.958** dòng gốc, pipeline **CHỈ loại bỏ đúng 4.000 dòng trùng lặp tuyệt đối** ở `trip_requests.csv`. Toàn bộ các lỗi định dạng, lỗi đơn vị, cước đảo dấu, thiếu giờ đăng xuất, sai ngày gia nhập và khuyết giá trị đều được **sửa chữa tất định hoặc gán `NULL` kèm cờ kiểm toán (`is_*_fixed` / `is_*_imputed`)** để đội phân tích có thể chạy kiểm tra độ nhạy bất cứ lúc nào.

---

## 1. Đánh giá chất lượng dữ liệu Trước vs. Sau làm sạch theo 5 chiều chuẩn

| Chiều chất lượng dữ liệu | Chỉ tiêu đo lường cụ thể | Trước làm sạch *(Dữ liệu thô `/data/raw/`)* | Sau làm sạch *(Dữ liệu chuẩn `/data/processed/`)* | Mức độ cải thiện & Ghi chú kiểm toán |
|---|---|---:|---:|---|
| **1. Đầy đủ (Completeness)** | • `trip_requests.surge_multiplier` bị NULL<br>• `driver_shifts.logout_ts` bị NULL<br>• `weather_hourly.rain_mm` bị NULL<br>• `events.expected_attendance` bị NULL<br>• Ô `(zone × ngày × giờ)` bị khuyết trên lưới thời gian | 6.183 dòng (0,30%)<br>1.445 dòng (0,10%)<br>938 dòng (1,07%)<br>6 sự kiện (3,80%)<br>114.642 ô không có bản ghi | **0 dòng** *(đã nội suy & gắn cờ)*<br>**0 dòng** *(tái tạo từ `login + oh`)*<br>**0 dòng** *(nội suy chuỗi giờ)*<br>**0 sự kiện** *(trung vị nhóm)*<br>**0 ô khuyết** *(lưới đủ 526.320 ô)* | Đạt **100% đầy đủ** trên các trường bắt buộc. Giữ nguyên `NULL` hợp lệ theo nghiệp vụ ở `driver_id`/`pickup_eta_min` cho trạng thái `'Không có tài xế'` và `trip_rating` khi khách không đánh giá. |
| **2. Trùng lặp (Uniqueness)** | • Bản ghi trùng lặp `request_id` trong `trip_requests`<br>• Trùng khóa chính `(shift_date, driver_id)` trong `driver_shifts`<br>• Trùng khóa chính ở `zones`, `drivers`, `weather_hourly`, `events` | **4.000 dòng** trùng tuyệt đối<br>0 dòng<br>0 dòng | **0 dòng**<br>**0 dòng**<br>**0 dòng** | Loại chính xác 4.000 bản ghi trùng lặp (100% giống nhau mọi cột); bảo toàn đúng `2.051.473` `request_id` duy nhất. |
| **3. Hợp lệ (Validity)** | • `trip_requests.est_fare < 0` (cước phí âm)<br>• `trip_requests.actual_pickup_min > 90` (mã lỗi `999.0` phút)<br>• `trip_requests.pickup_eta_min` ngoài `(0; 60]` phút<br>• `driver_shifts.online_hours > 24` (lỗi đơn vị phút)<br>• `trip_requests.request_ts` sai định dạng chuẩn ISO / mất giây | 1.203 dòng *(1.198 sau khử trùng)*<br>3.432 dòng *(3.429 sau khử trùng)*<br>0 dòng *(sạch trong `[1,0; 48,4]`)*<br>2.899 dòng (`90–780` phút)<br>411.179 dòng *(410.413 sau khử trùng)* | **0 dòng** *(sửa đảo dấu `abs`)*<br>**0 dòng** *(gán `NULL` + cờ lỗi)*<br>**0 dòng**<br>**0 dòng** *(chia 60 về `[1,5; 13,0]`h)*<br>**0 dòng** *(100% `datetime64` ISO)* | Toàn bộ miền giá trị số và định dạng thời gian tuân thủ 100% ràng buộc vật lý – nghiệp vụ đã chốt ở BG1 v1.1. |
| **4. Nhất quán (Consistency)** | • Khóa ngoại `trip_requests.pickup_zone → zones.zone_id` lỗi<br>• Khóa ngoại `trip_requests → weather_hourly` lỗi<br>• Tài xế có `join_date > first_shift_date` (kèm 7 mã năm 2026)<br>• Ca làm việc có `logout_ts ≤ login_ts`<br>• Đối khớp tổng yêu cầu `SUM(panel.total_requests)` vs `len(trips_clean)` | **8.172 dòng** *(8.152 sau khử trùng)*<br>**8.172 dòng** *(dây chuyền từ zone)*<br>**60 tài xế** (1.278 ca)<br>0 dòng *(khi có `logout_ts`)*<br>Chưa tổng hợp | **0 dòng** *(100% khớp `Z01–Z30`)*<br>**0 dòng** *(100% nối được mưa)*<br>**0 tài xế** *(dùng `effective_join_date`)*<br>**0 dòng** *(100% `logout > login`)*<br>**Khớp 100%** (`2.051.473 = 2.051.473`) | Toàn bộ 9 quan hệ khóa ngoại đạt tỷ lệ nối **100,00%** (0 bản ghi mồ côi). |
| **5. Kịp thời & Phủ thời gian (Timeliness)** | • Phạm vi `trip_requests`, `driver_shifts`, `weather_hourly`<br>• Xử lý ca xuyên đêm sang sáng `2026-01-01` (140 ca)<br>• Dữ liệu `drivers.join_date` vượt sang tương lai `01/2026` | 01/01/2024 – 31/12/2025<br>Chưa cắt biên giờ theo lưới<br>**7 tài xế** (`max = 2026-01-28`) | Đủ trọn vẹn **731 ngày / 17.544 giờ**<br>Cắt biên giao phút chính xác đến `2025-12-31 23:59:59`<br>**0 tài xế** có `effective_join_date > 2025-12-31` | Sẵn sàng chia tập huấn luyện (`01/2024–09/2025`) và tập kiểm tra độc lập (`Q4/2025`) không rò rỉ tương lai. |

---

## 2. Bảng đối soát số dòng Trước – Loại/Sửa – Sau làm sạch (Khớp 100%)

| Bảng dữ liệu nguồn | Số dòng trước làm sạch | Số dòng bị loại | Số dòng sau làm sạch | Tổng số dòng bị sửa giá trị / chuẩn hóa *(không bị xóa)* |
|---|---:|---:|---:|---|
| `zones.csv` | 30 | 0 | **30** | 0 dòng lỗi (bảng danh mục chuẩn) |
| `drivers.csv` | 8.400 | 0 | **8.400** | 60 tài xế chuẩn hóa `effective_join_date` (gồm 7 mã `join_date` ở 01/2026) |
| `driver_shifts.csv` | 1.448.177 | 0 | **1.448.177** | 2.899 dòng sửa đơn vị `online_hours` + 1.445 dòng tái tạo `logout_ts` *(5 dòng giao nhau)* |
| `trip_requests.csv` | 2.055.473 | **4.000** *(trùng lặp)* | **2.051.473** | 410.413 dòng `request_ts` + 8.152 `pickup_zone` + 1.198 `est_fare` + 6.167 `surge` + 3.429 `actual_pickup` |
| `weather_hourly.csv` | 87.720 | 0 | **87.720** | 938 dòng nội suy `rain_mm` |
| `events.csv` | 158 | 0 | **158** | 6 sự kiện điền trung vị `expected_attendance` |
| **TỔNG CỘNG (6 bảng)** | **3.599.958** | **4.000** | **3.595.958** | **Kiểm tra cân bằng: `3.599.958 - 4.000 = 3.595.958` (Khớp tuyệt đối)** |

> *Ghi chú chênh lệch nhỏ giữa số đếm lỗi trước vs. sau khử trùng ở `trip_requests`:* Do quy tắc **R01** loại 4.000 dòng trùng lặp trước khi chạy các quy tắc sửa cột, số dòng sửa ở bước sau giảm nhẹ đúng bằng số dòng lỗi nằm trong 4.000 bản ghi trùng (VD: `8.172 → 8.152` dòng `pickup_zone`, `1.203 → 1.198` dòng `est_fare` âm, `6.183 → 6.167` dòng `surge` null, `3.432 → 3.429` dòng `actual_pickup = 999.0`, `411.179 → 410.413` dòng `request_ts` mất giây).

---

## 3. Bảng quy tắc làm sạch chi tiết (11 Quy tắc tất định)

| Mã QT | Bảng | Cột | Lỗi phát hiện | Ví dụ thực tế | Cách xử lý chuẩn hóa | Số dòng ảnh hưởng |
|---|---|---|---|---|---|---:|
| **R01** | `trip_requests` | `request_id` | Trùng lặp yêu cầu tuyệt đối (giống nhau 100% mọi cột) | `RQ00000547` xuất hiện 2 lần giống hệt nhau | Loại bỏ bản ghi trùng lặp theo `request_id`, giữ bản ghi đầu tiên (`keep='first'`). | **4.000** *(loại)* |
| **R02** | `trip_requests` | `request_ts` | Hỗn hợp 2 định dạng thời gian & mất phần giây | `RQ00000001`: `01/01/2024 00:02` vs `RQ00000002`: `2024-01-01 00:02:35` | Parse tách tường minh 2 format (`%d/%m/%Y %H:%M` và `%Y-%m-%d %H:%M:%S`) về `datetime64` chuẩn ISO-8601 (không đảo ngày/tháng); gắn cờ `is_ts_missing_seconds = 1`. | **410.413** |
| **R03** | `trip_requests` | `pickup_zone` | Mã khu vực viết thường, thiếu số `0` đệm (`z1`–`z30`) | `z1`, `z5`, `z13` làm đứt khóa ngoại sang `zones` & `weather` | Chuẩn hóa bằng regex: viết hoa + zero-pad 2 chữ số (`z1 → Z01`, `z13 → Z13`); gắn cờ `is_pickup_zone_fixed = 1`. | **8.152** |
| **R04** | `trip_requests` | `est_fare` | Cước phí ước tính mang giá trị âm (`< 0`) | `-430.000` VNĐ; đối chứng thực nghiệm `median(abs(est_fare)/km)` khớp `99%` nhóm dương ở cả 3 dịch vụ | Xác nhận lỗi đảo dấu hệ thống → lấy trị tuyệt đối `abs(est_fare)`; gắn cờ `is_est_fare_sign_fixed = 1`. | **1.198** |
| **R05** | `trip_requests` | `surge_multiplier` | Thiếu hệ số giá động (`NULL`) ngẫu nhiên (MCAR) | Bản ghi có `est_fare` & `pickup_zone` đầy đủ nhưng `surge_multiplier = NaN` | Nội suy theo trung vị cùng `(pickup_zone, giờ quan sát thực tế)` để phản ánh đúng mức surge đang kích hoạt tại điểm đó; dự phòng trung vị `(zone, giờ, mưa)` → `1,0`; làm tròn `0,1` & gắn cờ `is_surge_imputed = 1`. | **6.167** |
| **R06** | `trip_requests` | `pickup_eta_min` & `actual_pickup_min` | `actual_pickup_min` mang mã lỗi `999.0` phút (100% dòng `> 60` phút đều là `999.0`); `pickup_eta_min` sạch trong `[1,0; 48,4]` | Chuyến hoàn thành ghi `actual_pickup_min = 999.0` kéo Mean lên `6,65` phút | Gán `NULL` cho mọi giá trị `actual_pickup_min > 90` hoặc `≤ 0` và gắn cờ `is_actual_pickup_invalid = 1`; giữ nguyên `NULL` hợp lệ của `pickup_eta_min` cho trạng thái `'Không có tài xế'`. | **3.429** *(0 ở ETA)* |
| **R07** | `weather_hourly` | `rain_mm` | Thiếu đo lường lượng mưa theo giờ (`NULL`) | `obs_time` bị khuyết `rain_mm = NaN` (1,07% chuỗi) | Nội suy tuyến tính theo thời gian trong từng `weather_area` (giới hạn 3 giờ liền kề), dự phòng trung vị các vùng cùng giờ → `0,0`; gắn cờ `is_rain_imputed = 1`. | **938** |
| **R08** | `events` | `expected_attendance` | Thiếu quy mô khán giả dự kiến (`NULL`) | 6 sự kiện có `expected_attendance = NaN` | Điền trung vị theo `(event_type, venue)`, dự phòng trung vị theo `event_type`; gắn cờ `is_attendance_imputed = 1`. | **6** |
| **R09** | `driver_shifts` | `online_hours` | Lưu sai đơn vị **phút** thay vì **giờ** (`> 24`, miền `90–780`) | `D00001` ngày `2025-10-05` (`15:51–23:50`) ghi `online_hours = 479.4` | Chia `60` cho toàn bộ dòng `online_hours > 24` (đã xác minh toán học khớp `logout - login`); gắn cờ `is_online_hours_unit_fixed = 1`. | **2.899** |
| **R10** | `driver_shifts` | `logout_ts` | Thiếu thời điểm đăng xuất (`NULL`) | Ca có `login_ts` & `online_hours` hợp lệ nhưng `logout_ts = NaN` | **Chạy sau R09** để bảo toàn 5 ca giao lỗi; tái tạo tất định `logout_ts = login_ts + online_hours` (làm tròn giây nguyên); KHÔNG xóa ca; gắn cờ `is_logout_imputed = 1`. | **1.445** |
| **R11** | `drivers` | `join_date` | Ngày gia nhập muộn hơn ca đầu tiên (gồm 7 tài xế ghi tháng `01/2026`) | `D03003`: `join_date = 2025-04-24` nhưng ca đầu `2025-03-13`; `D03430`: `2026-01-24` | **KHÔNG xóa tài xế**; bảo toàn `raw_join_date`, tạo `effective_join_date = min(raw_join_date, first_shift_date)` và gắn cờ `has_join_date_anomaly = 1` để kiểm tra độ nhạy ở Q6. | **60** *(1.278 ca liên quan)* |

---

## 4. Đặc tả 3 bảng dữ liệu chuẩn hóa `.parquet` tại `/data/processed/`

Tất cả 3 bảng được nén bằng `pyarrow` (Snappy), giảm dung lượng hơn **4,3 lần** so với CSV thô (tổng chỉ **78,55 MB** thay vì 340,6 MB) và nạp vào RAM trong chưa đầy 1 giây:

| STT | Tên tệp (`/data/processed/`) | Quy mô & Dung lượng | Phục vụ câu hỏi | Nội dung & Các cột dẫn xuất cốt lõi |
|---|---|---|---|---|
| **1** | `trips_clean.parquet` | **2.051.473 dòng × 48 cột** *(63,58 MB)* | **Q1, Q3, Q4** | Toàn bộ yêu cầu đặt xe đã làm sạch & khử trùng, gắn đầy đủ thông tin khu vực (`zone_type`, `weather_area`, `is_flood_prone_zone`, `flood_severity`), thời tiết (`rain_mm`, `temp_c`, `is_rain`, `rain_level`), sự kiện (`is_event`, `is_event_dispersal`, `event_attendance`), lịch Lễ/Tết (`is_tet`, `is_holiday`, `holiday_name`), `bucket_3h` (`B0–B7`), `day_of_week`, `season` (`Mùa mưa`/`Mùa khô`) và 6 cờ kiểm toán chất lượng. |
| **2** | `zone_hour_panel.parquet` | **526.320 dòng × 51 cột** *(14,19 MB)* | **Q1, Q2, Q5, Q7, Q8** | Lưới đầy đủ `30 khu vực × 731 ngày × 24 giờ` (giữ nguyên **114.642 ô có 0 yêu cầu** để không làm sai lệch WAPE ở Q2). Tích hợp đồng bộ: `total_requests`, `completed_trips`, `rider_cancels`, `driver_cancels`, `no_driver_requests`, `est_demand_100pct`, các tỷ lệ `FR/RCR/DCR/NDR` (trả `NULL` khi mẫu số = 0), **Cung giờ-tài xế hiệu dụng `effective_driver_hours` ($S_{z,h}$)** & `active_drivers_count` tính theo giao phút chính xác từ `driver_shifts`, `demand_supply_ratio` (`DSR`), thời tiết, ngập lụt, sự kiện và lịch Tết/Lễ. |
| **3** | `driver_cohort.parquet` | **8.400 dòng × 43 cột** *(0,78 MB)* | **Q3, Q6** | Bảng cấp từng tài xế gồm `join_month`, `home_zone_type`, `is_new_driver_2024_2025` (**5.400 tài xế mới 2024–2025** & 3.000 tài xế cũ 2019–2023), `is_never_activated` (**11 tài xế** chưa từng chạy), chỉ số 2 tuần đầu riêng cho tài xế mới (`shifts_w1_2`, `online_hours_w1_2`, `geph_w1_2`, `incentive_w1_2`, `incentive_share_w1_2` — tránh ngược nhân quả & tránh lẫn tài xế cũ), `last_shift_date`, `tenure_days`, `days_since_last_shift`, cờ kiểm duyệt phải (`survival_event_30d`) và biến rời bỏ chuẩn BG1: **`is_churned` (30 ngày = 34,78% trên 8.103 tài xế đủ điều kiện)** kèm sẵn biến kiểm tra độ nhạy **45 ngày (34,03%)**, **60 ngày (33,23%)** và **`is_resurrected_30d` (chỉ 86 tài xế = 1,03% quay lại sau nghỉ ≥ 30 ngày — khẳng định ngưỡng 30 ngày rất sát thực tiễn vận hành!)**. |
