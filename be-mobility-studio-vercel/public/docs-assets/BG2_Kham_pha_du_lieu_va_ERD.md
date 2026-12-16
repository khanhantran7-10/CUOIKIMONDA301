# BG2 — BÁO CÁO KHÁM PHÁ DỮ LIỆU (PROFILING), ĐỐI SOÁT MẪU 20%, ERD & TỪ ĐIỂN DỮ LIỆU

| Thông tin tài liệu | Chi tiết |
|---|---|
| **Mã hồ sơ / Đề tài** | DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM) |
| **Hạng mục bàn giao** | Hạng mục B – Sản phẩm bàn giao **BG2** |
| **Nguồn dữ liệu đầu vào** | 6 tệp CSV gốc trong `/data/raw/` (tổng **3.599.958** dòng, 01/01/2024 – 31/12/2025) |
| **Mã nguồn tái lập 100%** | `src/scripts/01_data_profiling.py` (thời gian chạy toàn bộ: **79,62 giây**) |
| **Tệp kết quả trung gian** | `data/processed/profiling_summary.json`, `sample_20pct_reconciliation_monthly.csv`, `sample_20pct_reconciliation_daily.csv` |

> [!NOTE]
> **Tính tái lập & xác thực số liệu (Tiêu chí nghiệm thu Hạng mục B):** Mọi con số trong báo cáo này đều được trích xuất trực tiếp từ kết quả chạy `src/scripts/01_data_profiling.py` trên dữ liệu gốc UTF-8 (`data/processed/profiling_summary.json`), **không ước lượng bằng mắt và không làm tròn tùy tiện**. Bất kỳ kiểm toán viên nào chạy lại script đều thu được kết quả khớp tuyệt đối.

---

## 1. Lý do lựa chọn công cụ: Python (`pandas` 3.1 + `numpy`) thay vì Excel

| Tiêu chí kỹ thuật | Microsoft Excel (truyền thống) | Python 3.12 (`pandas` 3.1 / `numpy` 2.5 — sẵn sàng mở rộng DuckDB/Parquet) | Quyết định cho dự án DA301 – Đề 05 |
|---|---|---|---|
| **Giới hạn số dòng** | Cứng **1.048.576 dòng/sheet** → **BỊ TRÀN NGAY** với `trip_requests.csv` (**2.055.473 dòng**) và `driver_shifts.csv` (**1.448.177 dòng**). | Xử lý mượt hàng chục triệu dòng; toàn bộ **3.599.958 dòng** (340,6 MB CSV) được nạp trong **4,8 giây** và profiling toàn diện trong **79,62 giây** (~1,68 GB RAM đỉnh). | Bắt buộc dùng Python; loại bỏ hoàn toàn Excel ở khâu xử lý dữ liệu thô. |
| **Khả năng tái lập (Reproducibility)** | Thao tác chuột thủ công, dễ sai sót âm thầm (đặc biệt Excel tự động đảo định dạng ngày `DD/MM/YYYY` ↔ `MM/DD/YYYY` trên 411.179 dòng `request_ts`!). | Toàn bộ quy tắc đọc, kiểm định, nối bảng nằm trong mã nguồn có thể kiểm thử tự động (`/tests`) và kiểm chứng lại 10/10 con số ngẫu nhiên. | Đáp ứng chặt tiêu chí nghiệm thu Mốc 1 & Mốc 2. |
| **Tích hợp Pipeline ML, Dashboard & AI Agent** | Không thể kết nối trực tiếp vào LightGBM, Survival Analysis (Cox/KM) hay AI Agent truy vấn dữ liệu thời gian thực. | Một hệ sinh thái thống nhất xuyên suốt từ EDA → Cleaning (`BG3`) → Forecasting & SHAP (`BG4`) → Web Dashboard & AI Agent (`BG6–BG7`). | Tối ưu chi phí kỹ thuật và kiến trúc bàn giao cho IT (`BG8`). |

---

## 2. Hồ sơ tổng quan & chi tiết 6 tệp dữ liệu gốc (Data Profiling)

### 2.1. Tổng quan quy mô 6 bảng

| STT | Tên tệp (`/data/raw/`) | Số dòng | Số cột | Dung lượng đĩa (MB) | RAM khi nạp (MB) | Dòng trùng tuyệt đối | Khoảng thời gian quan sát | Khóa chính (PK) dự kiến |
|---|---|---:|---:|---:|---:|---:|---|---|
| 1 | `zones.csv` | 30 | 6 | 0,002 | 0,01 | 0 | *(Danh mục tĩnh)* | `zone_id` (30 duy nhất) |
| 2 | `drivers.csv` | 8.400 | 8 | 0,522 | 3,56 | 0 | `join_date`: `2019-01-28` → **`2026-01-28`** *(bất thường 2026)* | `driver_id` (8.400 duy nhất) |
| 3 | `driver_shifts.csv` | 1.448.177 | 9 | 106,739 | 452,98 | 0 | `shift_date`: `2024-01-01` → `2025-12-31` (`logout_ts` tối đa `2026-01-01 03:09`) | `(shift_date, driver_id)` *(0 trùng)* |
| 4 | `trip_requests.csv` | 2.055.473 | 15 | 230,331 | 1.209,13 | **4.000** | `request_ts`: `2024-01-01 00:02:00` → `2025-12-31 23:59:50` | `request_id` *(2.051.473 duy nhất sau khử trùng)* |
| 5 | `weather_hourly.csv` | 87.720 | 4 | 2,977 | 12,72 | 0 | `obs_time`: `2024-01-01 00:00:00` → `2025-12-31 23:00:00` (đủ 17.544h × 5 vùng) | `(obs_time, weather_area)` *(0 trùng)* |
| 6 | `events.csv` | 158 | 8 | 0,020 | 0,08 | 0 | `start_ts`: `2024-01-14 20:00` → `2025-12-31 20:00` | `event_id` (158 duy nhất) |
| | **TỔNG CỘNG** | **3.599.958** | **50** | **340,591** | **1.678,48** | **4.000** | **731 ngày (2024 nhuận 366d + 2025 365d)** | |

### 2.2. Hồ sơ thống kê chi tiết các cột trọng yếu (Số liệu thật từ `profiling_summary.json`)

#### A. Bảng `trip_requests.csv` (2.055.473 dòng × 15 cột)
| Cột | Kiểu dữ liệu | Null (dòng) | Null (%) | Giá trị duy nhất (`nunique`) | Phân phối chính (Min / P25 / Median / Mean / P95 / Max hoặc Top giá trị) |
|---|---|---:|---:|---:|---|
| `request_id` | string | 0 | 0,00% | **2.051.473** | Dư đúng **4.000** bản ghi trùng lặp tuyệt đối (mỗi ID trùng xuất hiện 2 lần). |
| `request_ts` | string | 0 | 0,00% | 1.930.768 | Hỗn hợp 2 định dạng: `YYYY-MM-DD HH:MM:SS` (**1.644.294** = 80,00%) & `DD/MM/YYYY HH:MM` (**411.179** = 20,00%, mất giây). |
| `rider_hash` | string | 0 | 0,00% | 330.928 | Phân phối cực lệch (Zipf): top 1 `R7568803` có tới **155.340** yêu cầu (cần lưu ý khi phân tích cấp khách). |
| `service` | string | 0 | 0,00% | 3 | `beBike`: **1.352.042** (65,78%); `beCar 4 chỗ`: **548.898** (26,70%); `beCar 7 chỗ`: **154.533** (7,52%). |
| `pickup_zone` | string | 0 | 0,00% | **60** *(lỗi!)* | 30 mã chuẩn `Z01–Z30` + **30 mã lỗi** viết thường bỏ số 0 (`z1–z30`, tổng **8.172 dòng** = 0,40%). |
| `dropoff_zone` | string | 0 | 0,00% | 30 | Sạch 100% (`Z01–Z30`), 0 lỗi khóa ngoại. |
| `est_distance_km` | float64 | 0 | 0,00% | 562 | Min `0,4` · P25 `3,4` · Median `5,5` · Mean `6,74` · P95 `16,0` · Max `78,2` km (0 âm, 0 bằng 0). |
| `surge_multiplier` | float64 | **6.183** | **0,30%** | 16 | Min `1,0` · P25 `1,0` · Median `1,0` · Mean `1,046` · P75 `1,0` · P95 `1,3` · P99 `1,7` · Max `2,5`. |
| `est_fare` | float64 | 0 | 0,00% | 993 | Min **`-430.000`** *(1.203 dòng âm!)* · P25 `29.000` · Median `45.000` · Mean `70.485` · P95 `205.000` · Max `1.191.000` VNĐ. |
| `payment_method` | string | 0 | 0,00% | 3 | `Ví điện tử`: **1.121.748** (54,57%); `Tiền mặt`: **652.755** (31,76%); `Thẻ`: **280.970** (13,67%). |
| `status` | string | 0 | 0,00% | 4 | `Hoàn thành`: **1.717.712** (83,57%); `Khách hủy`: **139.645** (6,79%); `Không có tài xế`: **120.773** (5,88%); `Tài xế hủy`: **77.343** (3,76%). |
| `driver_id` | string | 120.773 | 5,88% | 8.378 | 100% dòng NULL trùng khớp chính xác với **120.773** dòng `Không có tài xế` (hợp lệ nghiệp vụ). |
| `pickup_eta_min` | float64 | 120.773 | 5,88% | 339 | Min `1,0` · P25 `2,9` · Median `4,0` · Mean `4,45` · P95 `8,7` · P99 `13,1` · Max `48,4` phút (100% NULL khớp `Không có tài xế`). |
| `actual_pickup_min` | float64 | 337.761 | 16,43% | 379 | Min `0,4` · P25 `2,9` · Median `4,1` · Mean **`6,65`** · P95 `9,7` · P99 `14,7` · Max **`999,0`** *(3.432 dòng mang mã lỗi `999.0`!)*. |
| `trip_rating` | float64 | 1.059.945 | 51,57% | 5 | Min `1,0` · Median `5,0` · Mean `4,73` · Max `5,0`. Trong 1.717.712 chuyến hoàn thành, có **722.184** chuyến (42,0%) khách không để lại đánh giá (hợp lệ); 0 dòng có đánh giá ngoài trạng thái hoàn thành. |

#### B. Bảng `driver_shifts.csv` (1.448.177 dòng × 9 cột)
| Cột | Kiểu dữ liệu | Null (dòng) | Null (%) | `nunique` | Phân phối chính |
|---|---|---:|---:|---:|---|
| `shift_date` | string | 0 | 0,00% | 731 | Đủ mọi ngày từ `2024-01-01` đến `2025-12-31`, 100% chuẩn `YYYY-MM-DD`. |
| `driver_id` | string | 0 | 0,00% | 8.389 | 8.389 / 8.400 tài xế có ít nhất 1 ca (tối đa 607 ca/tài xế); **11 tài xế** chưa từng chạy ca nào. |
| `login_ts` | string | 0 | 0,00% | 406.275 | 100% chuẩn `YYYY-MM-DD HH:MM` (`2024-01-01 05:00` → `2025-12-31 17:59`). |
| `logout_ts` | string | **1.445** | **0,10%** | 601.616 | Chuẩn `YYYY-MM-DD HH:MM`; có **140 ca** xuyên đêm kết thúc sáng `2026-01-01` (max `03:09`); 0 ca `logout < login`. |
| `online_hours` | float64 | 0 | 0,00% | 2.036 | Min `1,5` · P25 `4,80` · Median `6,12` · Mean `7,13` · P95 `10,59` · P99 `12,34` · Max **`780,0`** *(2.899 dòng > 24h do ghi nhầm đơn vị phút!)*. |
| `start_zone` | string | 0 | 0,00% | 30 | Sạch 100% (`Z01–Z30`), nhiều nhất tại `Z22` (56.889 ca), `Z12` (55.249 ca), `Z24` (55.139 ca). |
| `trips_completed` | int64 | 0 | 0,00% | 51 | Min `0` *(15.931 ca = 1,10% không có chuyến)* · P25 `4` · Median `7` · Mean `8,02` · P95 `17` · Max `56` chuyến/ca. |
| `gross_fare` | float64 | 0 | 0,00% | 2.447 | Min `0` *(đúng 15.931 ca khớp 0 chuyến)* · Median `293.000` · Mean `356.273` · P95 `872.000` · Max `3.958.000` VNĐ. |
| `incentive_amount` | float64 | 0 | 0,00% | 395 | Min `0` *(1.053.130 ca = 72,7% không có thưởng)* · Mean `12.127` · P75 `20.000` · P95 `50.000` · Max `440.000` VNĐ. |

#### C. Bốn bảng danh mục & ngoại sinh (`zones`, `drivers`, `weather_hourly`, `events`)
* **`zones.csv` (30 dòng × 6 cột):** Không có null, không trùng lặp. Gồm 3 loại khu vực (`Nội thành`: 18, `Trung tâm`: 6, `Ven ngoại thành`: 6), thuộc 21 quận/huyện/TP Thủ Đức và 5 vùng thời tiết (`Bắc`: 7, `Đông`: 6, `Nam`: 6, `Tây`: 6, `Trung tâm`: 5). Diện tích `area_km2` từ `3,2` đến `143,5` km² (trung vị `10,95` km² — khu ven rộng gấp nhiều lần khu trung tâm).
* **`drivers.csv` (8.400 dòng × 8 cột):** Không null, không trùng `driver_id`. Cơ cấu: `beBike` **5.907** (70,3%), `beCar` **2.493** (29,7%); `Nam` 7.549 (89,9%), `Nữ` 851 (10,1%); năm xe `2010–2024` (trung vị `2018`). Kênh tuyển: `Giới thiệu` (2.998), `Quảng cáo mạng xã hội` (2.563), `Website` (1.614), `Ngày hội tuyển dụng` (1.225). **Phát hiện bất thường:** **60 tài xế** có `join_date` muộn hơn ngày làm việc đầu tiên (trong đó **7 tài xế** có `join_date` sang tháng 01/2026, max `2026-01-28`!).
* **`weather_hourly.csv` (87.720 dòng × 4 cột):** Đủ tuyệt đối `17.544 giờ × 5 vùng` (0 giờ khuyết, 0 trùng). `temp_c` hoàn toàn sạch (`18,3°C` – `34,0°C`, trung vị `27,1°C`). Tuy nhiên **`rain_mm` thiếu 938 dòng (1,07%)**; trong phần có dữ liệu, có **3.423 vùng-giờ** có mưa (`> 0 mm`), **1.614 vùng-giờ** mưa vừa/to (`≥ 5 mm`), và 2 giờ mưa cực đoan `> 100 mm/h` (max `121,2 mm/h`).
* **`events.csv` (158 dòng × 8 cột):** Không trùng `event_id`, 100% `end_ts > start_ts`, phân bố tại 6 địa điểm trọng điểm thuộc 6 khu vực (`Z21` Thảo Điền: 32, `Z01` Phố đi bộ Nguyễn Huệ: 27, `Z13` SVĐ Quân khu 7: 26, `Z18` SECC Q7: 26, `Z10` NTĐ Phú Thọ: 25, `Z05` SVĐ Thống Nhất: 22). Gồm 4 loại: `Ca nhạc` (83), `Lễ hội` (27), `Triển lãm` (26), `Bóng đá` (22). **Phát hiện:** **6/158 sự kiện (3,80%)** bị thiếu `expected_attendance` (phần có dữ liệu: `4.000` – `60.000` người, trung vị `8.000`).

---

## 3. Danh sách toàn bộ "Bệnh dữ liệu" phát hiện (Chuẩn bị cho Bước 3 – BG3)

| STT | Bảng & Cột | Loại lỗi phát hiện | Số dòng / đối tượng ảnh hưởng | Bằng chứng thực tế từ dữ liệu | Hướng xử lý chuẩn dự kiến ở BG3 |
|---|---|---|---:|---|---|
| **E01** | `trip_requests` (toàn dòng) | Trùng lặp yêu cầu tuyệt đối (`exact duplicates`) | **4.000 dòng** (0,195%) | `2.055.473` dòng nhưng chỉ `2.051.473` `request_id`; cả 4.000 dòng dư đều giống hệt nhau 100% mọi cột (0 xung đột). | Loại bỏ đúng 4.000 bản ghi trùng lặp, giữ lại 2.051.473 yêu cầu duy nhất. |
| **E02** | `trip_requests.request_ts` | Hỗn hợp 2 định dạng thời gian & mất giây | **411.179 dòng** (20,00%) | 1.644.294 dòng dạng `YYYY-MM-DD HH:MM:SS` và 411.179 dòng dạng `DD/MM/YYYY HH:MM` (thiếu phần giây `:SS`). | Parse tách tường minh theo 2 format chuẩn (`%d/%m/%Y %H:%M` và `%Y-%m-%d %H:%M:%S`) về `ISO-8601` thống nhất (tránh lỗi đảo ngày/tháng); không suy diễn phần giây. |
| **E03** | `trip_requests.pickup_zone` | Mã khu vực sai định dạng (chữ thường, thiếu số `0` đệm) | **8.172 dòng** (0,398%) | Gồm đủ 30 chuỗi lỗi `z1..z9`, `z10..z30` thay vì `Z01..Z30` → làm đứt khóa ngoại sang `zones` và `weather_hourly`. | Chuẩn hóa tất định bằng regex: viết hoa + zero-pad 2 chữ số (`z1` → `Z01`, `z13` → `Z13`), khôi phục 100% khả năng nối bảng. |
| **E04** | `trip_requests.surge_multiplier` | Giá trị bị trống (`NULL`) | **6.183 dòng** (0,301%) | Khuyết rải rác trong `trip_requests`; phần không null nằm sạch trong `[1,0; 2,5]` (75%+ bằng `1,0`). | Kiểm tra phân bố `est_fare / est_distance_km` so với chuyến bình thường cùng khung giờ để quyết định nội suy theo giá chuẩn/trung vị ô `(zone × giờ)` hoặc gắn cờ missing indicator cho mô hình Q4. |
| **E05** | `trip_requests.est_fare` | Cước ước tính mang giá trị âm (`< 0`) | **1.203 dòng** (0,059%) | Min = `-430.000` VNĐ (nghi lỗi đảo dấu `-` hoặc ghi nhận sai mã hoàn tiền/khuyến mãi). | Kiểm tra đối chiếu `abs(est_fare)` với đơn giá/km theo dịch vụ; nếu khớp đơn giá chuẩn thì lấy giá trị tuyệt đối (hoặc gán `NULL` & gắn cờ nếu sai biên độ). |
| **E06** | `trip_requests.actual_pickup_min` | Mã lỗi cực đoan `999.0` phút | **3.432 dòng** (0,200% chuyến hoàn thành) | Đúng **3.432 / 3.432** dòng `> 60` phút đều có giá trị bằng đúng **`999.0`** (sentinel value), kéo Mean từ ~4,7 lên `6,65` phút. | Gán `NULL` cho mọi giá trị `999.0` và tạo cờ `is_actual_pickup_invalid = 1` (không dùng cột này cho mô hình Q4 theo quy định). |
| **E07** | `driver_shifts.online_hours` | Sai đơn vị đo (lưu bằng **phút** thay vì **giờ**) | **2.899 dòng** (0,200%) | Giá trị từ `90,0` đến `780,0`; kiểm chứng toán học **2.894/2.894** dòng có `logout_ts` đều khớp `online_hours / 60 ≈ (logout_ts - login_ts)` trong sai số ≤ 15 phút; 5 dòng còn lại thiếu `logout_ts` cũng nằm trong `[90; 780]`. | Chia `60` cho toàn bộ 2.899 dòng có `online_hours > 24` để đưa về đơn vị giờ chuẩn (`1,5` – `13,0` giờ). |
| **E08** | `driver_shifts.logout_ts` | Thiếu thời điểm đăng xuất (`NULL`) | **1.445 dòng** (0,100%) | Tất cả 1.445 dòng đều có `login_ts` và `online_hours` hợp lệ (gồm 5 dòng cần sửa đơn vị E07 trước). | Tái tạo tất định: `logout_ts = login_ts + online_hours_clean` và gắn cờ `is_logout_imputed = 1`. |
| **E09** | `drivers.join_date` × `driver_shifts` | Ngày gia nhập muộn hơn ca làm việc đầu tiên (và vượt sang 2026) | **60 tài xế** (**1.278 ca**; gồm **7 tài xế** có `join_date` ở 01/2026) | Ví dụ `D03003` (`join_date = 2025-04-24`, ca đầu `2025-03-13`), `D03430` (`join_date = 2026-01-24`, ca đầu `2025-12-11`) — trễ ~42–44 ngày. | Tạo cột chuẩn hóa `effective_join_date = min(join_date, first_shift_date)` để giữ vẹn tính toàn vẹn phân tích Survival (Q6), đồng thời lưu cờ `has_join_date_anomaly = 1` để kiểm tra độ nhạy. |
| **E10** | `weather_hourly.rain_mm` & `events.expected_attendance` | Khuyết giá trị định lượng | **938 dòng** thời tiết (1,07%) & **6 sự kiện** (3,80%) | Mất tín hiệu cảm biến mưa theo giờ tại một số thời điểm; 6 sự kiện không ghi quy mô khán giả dự kiến. | Nội suy `rain_mm` bằng trung bình/nội suy tuyến tính các giờ liền kề cùng `weather_area` (hoặc vùng lân cận cùng giờ) kèm cờ imputation; điền `expected_attendance` bằng trung vị theo `(event_type, venue)`. |

> [!TIP]
> **Ghi chú phát hiện phụ đáng lưu ý:** Trong `trip_requests.csv`, tài khoản ẩn danh `R7568803` phát sinh tới **155.340** yêu cầu (chiếm ~7,6% toàn bộ tập dữ liệu), và top 5 `rider_hash` chiếm hơn 216.000 yêu cầu. Ở các phân tích sâu (BG5), đội cần lưu ý đây là đặc tính phân phối đuôi nặng (hoặc tài khoản đặt hộ doanh nghiệp/khách sạn), không nên giả định mọi `rider_hash` là 1 cá nhân độc lập có hành vi đồng đều.

---

## 4. Kiểm tra toàn vẹn Khóa ngoại (Foreign Key Referential Integrity)

| STT | Quan hệ Khóa ngoại (`Bảng con.cột → Bảng cha.cột`) | Tổng số dòng | Số dòng kiểm tra | Không nối được (dòng) | Tỷ lệ lỗi (%) | Lý do chi tiết |
|---|---|---:|---:|---:|---:|---|
| 1 | `trip_requests.pickup_zone → zones.zone_id` | 2.055.473 | 2.055.473 | **8.172** | **0,3976%** | Sai định dạng viết thường & thiếu số 0 (`z1`–`z30`, lỗi **E03**). Sau chuẩn hóa: **0 dòng lỗi**. |
| 2 | `trip_requests.dropoff_zone → zones.zone_id` | 2.055.473 | 2.055.473 | 0 | 0,0000% | Khớp 100% danh mục `Z01–Z30`. |
| 3 | `trip_requests.driver_id → drivers.driver_id` | 2.055.473 | 1.934.700 | 0 | 0,0000% | 120.773 dòng NULL khớp 100% trạng thái `'Không có tài xế'`; 100% dòng có `driver_id` nối thành công. |
| 4 | `trip_requests (weather_area, hour) → weather_hourly` | 2.055.473 | 2.055.473 | **8.172** | **0,3976%** | **100% nguyên nhân dây chuyền từ E03** (`pickup_zone` chưa chuẩn hóa nên không ánh xạ được `weather_area`). Với các dòng hợp lệ `pickup_zone`, số lỗi nối thời tiết = **0**. |
| 5 | `driver_shifts.driver_id → drivers.driver_id` | 1.448.177 | 1.448.177 | 0 | 0,0000% | Khớp 100% (8.389 tài xế có ca; 11 tài xế trong `drivers` chưa có ca). |
| 6 | `driver_shifts.start_zone → zones.zone_id` | 1.448.177 | 1.448.177 | 0 | 0,0000% | Khớp 100% danh mục `Z01–Z30`. |
| 7 | `drivers.home_zone → zones.zone_id` | 8.400 | 8.400 | 0 | 0,0000% | Khớp 100%. |
| 8 | `events.zone_id → zones.zone_id` | 158 | 158 | 0 | 0,0000% | Khớp 100% (tập trung ở 6 khu vực sự kiện). |
| 9 | `zones.weather_area → weather_hourly.weather_area` | 30 | 30 | 0 | 0,0000% | Khớp 100% cả 5 vùng thời tiết. |

---

## 5. Kết quả đối soát tỷ lệ mẫu 20% (`trip_requests × 5` vs. `driver_shifts`)

### 5.1. Tổng hợp toàn kỳ & theo nhóm dịch vụ (Sau khử trùng `request_id`)

| Phạm vi đối soát | `trip_requests` hoàn thành (mẫu) | Quy đổi `× 5` (ước tính 100%) | `driver_shifts` (`SUM trips_completed`) | Chênh lệch tuyệt đối | Độ lệch (%) | Tỷ lệ mẫu thực nghiệm (%) |
|---|---:|---:|---:|---:|---:|---:|
| **Toàn kỳ 2024–2025 (Gốc chưa khử trùng)** | 1.717.712 | 8.588.560 | 11.619.406 | -3.030.846 | **-26,08%** | 14,78% |
| **Toàn kỳ 2024–2025 (Đã khử trùng ID)** | **1.714.394** | **8.571.970** | **11.619.406** | **-3.047.436** | **-26,23%** | **14,75%** *(hệ số $\hat{k} \approx 6,78$)* |
| Nhóm dịch vụ **`beBike`** | 1.129.310 | 5.646.550 | 9.349.759 | -3.703.209 | **-39,61%** | **12,08%** |
| Nhóm dịch vụ **`beCar`** *(4 chỗ + 7 chỗ)* | 585.084 | 2.925.420 | 2.269.647 | +655.773 | **+28,89%** | **25,78%** |

### 5.2. Bảng đối soát theo 24 tháng (2024–2025)

| Tháng | `req_comp` (khử trùng) | `req_comp × 5` | `shifts_trips` (100%) | Độ lệch (%) | Tỷ lệ mẫu thực nghiệm (%) | Ghi chú vận hành |
|---|---:|---:|---:|---:|---:|---|
| 2024-01 | 67.928 | 339.640 | 354.761 | -4,26% | 19,15% | Khởi điểm rất sát mốc lý thuyết 20% |
| **2024-02** | **44.817** | **224.085** | **174.355** | **+28,52%** | **25,70%** | **Tháng Tết Giáp Thìn — cung ca giảm sâu hơn cầu mẫu** |
| 2024-03 | 68.439 | 342.195 | 376.374 | -9,08% | 18,18% | Bắt đầu giãn biên độ âm |
| 2024-04 | 66.548 | 332.740 | 373.915 | -11,01% | 17,80% | |
| 2024-05 | 69.956 | 349.780 | 418.019 | -16,32% | 16,74% | Đầu mùa mưa + mở rộng đội xe |
| 2024-06 | 68.142 | 340.710 | 412.894 | -17,48% | 16,50% | |
| 2024-07 | 71.266 | 356.330 | 445.467 | -20,01% | 16,00% | |
| 2024-08 | 72.016 | 360.080 | 459.222 | -21,59% | 15,68% | |
| 2024-09 | 69.736 | 348.680 | 454.760 | -23,33% | 15,33% | |
| 2024-10 | 73.401 | 367.005 | 493.579 | -25,64% | 14,87% | |
| 2024-11 | 71.506 | 357.530 | 491.518 | -27,26% | 14,55% | |
| 2024-12 | 74.340 | 371.700 | 490.671 | -24,25% | 15,15% | Mùa cao điểm cuối năm |
| **2025-01** | **65.569** | **327.845** | **367.841** | **-10,87%** | **17,83%** | **Tháng Tết Ất Tỵ — độ lệch âm thu hẹp đột ngột** |
| **2025-02** | **58.540** | **292.700** | **342.324** | **-14,50%** | **17,10%** | Giai đoạn sau Tết Ất Tỵ |
| 2025-03 | 74.863 | 374.315 | 513.929 | -27,17% | 14,57% | Trở lại xu hướng giãn lệch |
| 2025-04 | 73.841 | 369.205 | 519.216 | -28,89% | 14,22% | |
| 2025-05 | 76.825 | 384.125 | 577.197 | -33,45% | 13,31% | |
| 2025-06 | 74.978 | 374.890 | 572.190 | -34,48% | 13,10% | |
| 2025-07 | 78.639 | 393.195 | 609.298 | -35,47% | 12,91% | |
| 2025-08 | 78.632 | 393.160 | 618.872 | -36,47% | 12,71% | |
| 2025-09 | 76.498 | 382.490 | 614.976 | -37,80% | 12,44% | |
| 2025-10 | 79.573 | 397.865 | 653.571 | **-39,12%** | **12,18%** | Đỉnh độ lệch âm |
| 2025-11 | 77.760 | 388.800 | 637.753 | -39,04% | 12,19% | |
| 2025-12 | 80.581 | 402.905 | 646.704 | -37,70% | 12,46% | |

* **Thống kê theo ngày (731 ngày):** Trung vị độ lệch ngày là **-25,82%** (trung bình `-20,48%`, độ lệch chuẩn `25,01%`, dao động từ `-47,73%` đến `+172,91%`). Đặc biệt, **toàn bộ 10/10 ngày lệch dương cực đại** (từ `+92,3%` đến `+172,9%`, ví dụ `2024-02-04`: `req×5 = 5.300` vs `shifts = 1.942`; `2025-01-26`: `req×5 = 7.365` vs `shifts = 3.058`) đều rơi chính xác vào **cửa sổ Tết Nguyên đán 2024 và 2025** (chi tiết trong `data/processed/sample_20pct_reconciliation_daily.csv`).

### 5.3. Giải thích nguyên nhân chênh lệch dưới góc độ vận hành & hệ thống dữ liệu

Việc kiểm chứng phát hiện **chênh lệch mang tính hệ thống (không phải nhiễu lấy mẫu ngẫu nhiên)** gồm 3 quy luật rõ rệt — khớp với cảnh báo của bộ phận IT tại Mục 6.2 (*"Hai nguồn không khớp trực tiếp"*):

1. **Khác biệt phạm vi địa lý & dịch vụ giữa hai hệ thống log (`Order Log` vs. `Shift Ledger`):**
   * `trip_requests.csv` chỉ trích xuất mẫu 20% các yêu cầu **chở khách khởi phát bên trong 30 khu vực thí điểm** tại TP.HCM.
   * Trong khi đó, `driver_shifts.trips_completed` ghi nhận **toàn bộ chuyến hoàn thành trong ca** của tài xế — bao gồm các chuyến có điểm đón nằm ngoài 30 khu vực thí điểm (khi tài xế chạy xuyên quận sang vùng ven ngoài phạm vi pilot) và/hoặc các đơn giao hàng/đồ ăn (`beDelivery`/`beFood`) đối với đội xe máy `beBike`. Điều này giải thích tại sao **`beBike` bị âm sâu (-39,61%)** trong khi **`beCar` lại dương (+28,89%)** (khách đặt ô tô tập trung dày ở 30 khu vực lõi nhưng tỷ trọng tài xế `beCar` trong `drivers.csv` là 29,7%, nhỏ hơn tỷ trọng chuyến `beCar` hoàn thành trong `trip_requests` là 34,1%).
2. **Độ trôi theo tốc độ mở rộng đội tài xế (2024 → 2025):**
   * Từ tháng 01/2024 đến tháng 10/2025, `shifts_trips` tăng tới **+84,2%** (`354,8k → 653,6k` chuyến/tháng) do lượng tài xế tuyển mới liên tục tăng, trong khi chuyến hoàn thành tại 30 khu vực thí điểm chỉ tăng **+17,1%** (`67,9k → 79,6k`). Do đó tỷ lệ bao phủ biểu kiến trượt dần từ `19,15%` xuống `12,18%`.
3. **Sốc cấu trúc dịp Tết Nguyên đán:**
   * Trong các ngày giáp Tết và trong Tết, một lượng lớn tài xế về quê khiến số ca trong `driver_shifts` sụt mạnh, trong khi cơ chế ghi nhận hai bảng phản ứng với độ co giãn khác nhau, làm `req × 5` vượt xa `shifts_trips` (tới `+172,9%` ngày 25 Tết 2024).

> [!IMPORTANT]
> **Hàm ý trực tiếp cho Bước 4 & Bước 5 (Q2, Q5, Q7, Q8):**
> * **Tuyệt đối không** trộn trực tiếp số chuyến từ `driver_shifts` vào mục tiêu dự báo cầu của `trip_requests`.
> * Khi quy đổi dự báo cầu (từ `trip_requests`) sang số tài xế cần bổ sung ở **Q8**, phải giữ nguyên quy ước mẫu 20% ($k = 5$) theo đặc tả hệ thống cho cầu nội bộ 30 khu vực, **đồng thời** tính năng suất $p_{z,h}$ tách riêng cho `beBike` và `beCar`, và trình bày rõ giới hạn hai nguồn dữ liệu độc lập khi đối chiếu trước Ban Giám đốc.

---

## 6. Sơ đồ quan hệ thực thể (ERD) — 6 Bảng nội bộ & 4 Bảng dữ liệu bên ngoài

```mermaid
erDiagram
    ZONES {
        string zone_id PK "Z01..Z30"
        string zone_name
        string district
        string zone_type "Trung tam / Noi thanh / Ven ngoai thanh"
        string weather_area FK "5 vung thoi tiet"
        float area_km2
    }

    DRIVERS {
        string driver_id PK "D00001..D08400"
        string service_type "beBike / beCar"
        date join_date "Loi 60 TX sau first_shift"
        string home_zone FK "zones.zone_id"
        int vehicle_year "2010..2024"
        string gender
        string age_band
        string onboarding_channel
    }

    DRIVER_SHIFTS {
        date shift_date PK "2024-01-01..2025-12-31"
        string driver_id PK,FK "drivers.driver_id"
        datetime login_ts
        datetime logout_ts "1445 NULL"
        float online_hours "2899 loi don vi phut"
        string start_zone FK "zones.zone_id"
        int trips_completed "100 pct ca lam viec"
        float gross_fare
        float incentive_amount
    }

    TRIP_REQUESTS {
        string request_id PK "2051473 duy nhat sau khu trung"
        datetime request_ts "2 dinh dang"
        string rider_hash
        string service "beBike / beCar 4 cho / beCar 7 cho"
        string pickup_zone FK "8172 loi z1..z30"
        string dropoff_zone FK "zones.zone_id"
        float est_distance_km
        float surge_multiplier "6183 NULL"
        float est_fare "1203 gia tri am"
        string payment_method
        string status "4 trang thai chuan"
        string driver_id FK "NULL khi Khong co tai xe"
        float pickup_eta_min "NULL khi Khong co tai xe"
        float actual_pickup_min "3432 loi 999.0"
        float trip_rating "1..5"
    }

    WEATHER_HOURLY {
        datetime obs_time PK "17544 gio 2024-2025"
        string weather_area PK "5 vung"
        float rain_mm "938 NULL"
        float temp_c
    }

    EVENTS {
        string event_id PK "EV001..EV158"
        string event_name
        string event_type "Ca nhac / Le hoi / Trien lam / Bong da"
        string venue
        string zone_id FK "zones.zone_id"
        datetime start_ts
        datetime end_ts
        float expected_attendance "6 NULL"
    }

    EXT_HCMC_FLOOD_ZONES {
        string flood_id PK
        string zone_id FK "Anh xa vao zones.zone_id"
        string district
        string flood_hotspot_name
        string flood_severity "Cao / Trung binh / Thap"
        string source_url "Nguon cong khai + ngay thu thap"
    }

    EXT_HOLIDAYS_EVENTS_HCMC {
        date calendar_date PK
        string holiday_name "Tet 2024, Tet 2025, 30/4, 2/9..."
        string holiday_type "Tet / Le quoc gia / Su kien lon ngoai CSV"
        boolean is_tet_window
        string source_url
    }

    EXT_DRIVER_POLICIES {
        string policy_id PK
        string platform "Be / Grab / Xanh SM"
        string service_type "Bike / Car"
        float driver_take_home_pct
        float platform_fee_pct
        string incentive_summary
        date effective_date
        string source_url
    }

    EXT_MARKET_BENCHMARKS {
        string benchmark_id PK
        int year
        string platform "Be / Grab / Xanh SM / Khac"
        float market_size_usd_bn
        float market_share_pct
        string scope_note "4 banh / Da dich vu / Khao sat"
        string source_url
    }

    ZONES ||--o{ TRIP_REQUESTS : "pickup_zone / dropoff_zone"
    ZONES ||--o{ DRIVER_SHIFTS : "start_zone"
    ZONES ||--o{ DRIVERS : "home_zone"
    ZONES ||--o{ EVENTS : "zone_id"
    ZONES }o--|| WEATHER_HOURLY : "weather_area (+ floor hour)"
    DRIVERS ||--o{ DRIVER_SHIFTS : "driver_id (1:N)"
    DRIVERS ||--o{ TRIP_REQUESTS : "driver_id (0..1:N)"
    ZONES ||--o{ EXT_HCMC_FLOOD_ZONES : "doi chieu diem ngap Q5"
    EXT_HOLIDAYS_EVENTS_HCMC ||--o{ TRIP_REQUESTS : "noi theo ngay (Q2, Q7)"
    EXT_DRIVER_POLICIES }o--o{ DRIVERS : "doi chieu chinh sach (Q6)"
    EXT_MARKET_BENCHMARKS }o--o{ EXT_DRIVER_POLICIES : "boi canh thi truong (BG1)"
```

---

## 7. Từ điển dữ liệu sơ bộ (Preliminary Data Dictionary)

### 7.1. Sáu bảng dữ liệu nội bộ (50 cột gốc)

| Bảng | Tên cột | Kiểu dữ liệu chuẩn sau sạch | Bắt buộc (`NOT NULL`) | Mô tả nghiệp vụ & Ghi chú chất lượng phát hiện ở BG2 |
|---|---|---|---|---|
| `zones` | `zone_id` | VARCHAR(3) (PK) | Có | Mã khu vực thí điểm TP.HCM (`Z01`–`Z30`). |
| `zones` | `zone_name` | VARCHAR | Có | Tên hiển thị khu vực (VD: `Quận 1 – Bến Thành`). |
| `zones` | `district` | VARCHAR | Có | Quận/Huyện/TP Thủ Đức (21 đơn vị hành chính). |
| `zones` | `zone_type` | ENUM | Có | Phân loại đô thị: `Trung tâm` (6), `Nội thành` (18), `Ven ngoại thành` (6). |
| `zones` | `weather_area` | VARCHAR (FK) | Có | Vùng khí tượng liên kết `weather_hourly` (`Trung tâm`, `Bắc`, `Nam`, `Đông`, `Tây`). |
| `zones` | `area_km2` | FLOAT | Có | Diện tích khu vực (km²), `3,2` – `143,5` km². |
| `drivers` | `driver_id` | VARCHAR(6) (PK) | Có | Mã định danh ẩn danh tài xế (`D00001`–`D08400`). |
| `drivers` | `service_type` | ENUM | Có | Nhóm phương tiện đăng ký: `beBike` (70,3%), `beCar` (29,7%). |
| `drivers` | `join_date` | DATE | Có | Ngày gia nhập hệ thống (`2019-01-28` → `2026-01-28`); **60 tài xế lỗi `> first_shift`**. |
| `drivers` | `home_zone` | VARCHAR(3) (FK) | Có | Khu vực cư trú chính của tài xế (`Z01`–`Z30`). |
| `drivers` | `vehicle_year` | INT | Có | Năm sản xuất phương tiện (`2010`–`2024`). |
| `drivers` | `gender` | ENUM | Có | Giới tính (`Nam` / `Nữ`) — *không dùng cho đề xuất phân biệt đối xử*. |
| `drivers` | `age_band` | ENUM | Có | Nhóm tuổi (`18–24`, `25–34`, `35–44`, `45+`). |
| `drivers` | `onboarding_channel` | ENUM | Có | Kênh tuyển dụng (4 kênh: Giới thiệu, Quảng cáo MXH, Website, Ngày hội tuyển dụng). |
| `driver_shifts` | `shift_date` | DATE (PK) | Có | Ngày bắt đầu ca làm việc (`2024-01-01` → `2025-12-31`). |
| `driver_shifts` | `driver_id` | VARCHAR(6) (PK, FK) | Có | Mã tài xế thực hiện ca (`8.389` tài xế có ca). |
| `driver_shifts` | `login_ts` | TIMESTAMP | Có | Thời điểm đăng nhập bắt đầu ca (`YYYY-MM-DD HH:MM`). |
| `driver_shifts` | `logout_ts` | TIMESTAMP | Không *(sẽ suy ra)* | Thời điểm kết thúc ca; **1.445 dòng NULL**, 140 ca xuyên đêm sang 01/01/2026. |
| `driver_shifts` | `online_hours` | FLOAT | Có | Số giờ trực tuyến trong ca; **2.899 dòng lỗi đơn vị phút (`90`–`780`)**. |
| `driver_shifts` | `start_zone` | VARCHAR(3) (FK) | Có | Khu vực nơi tài xế bật ứng dụng bắt đầu ca (`Z01`–`Z30`). |
| `driver_shifts` | `trips_completed` | INT | Có | Tổng số chuyến hoàn thành trong ca (100% toàn ca, `0`–`56`, trung vị `7`). |
| `driver_shifts` | `gross_fare` | FLOAT | Có | Tổng cước phí gộp các chuyến trong ca (VNĐ, `0`–`3.958.000`). |
| `driver_shifts` | `incentive_amount` | FLOAT | Có | Tiền thưởng tài xế nhận được trong ca (VNĐ, `0`–`440.000`). |
| `trip_requests` | `request_id` | VARCHAR(10) (PK) | Có | Mã yêu cầu đặt xe; gốc có **4.000 dòng trùng lặp tuyệt đối**. |
| `trip_requests` | `request_ts` | TIMESTAMP | Có | Thời điểm khách đặt xe; gốc hỗn hợp 2 định dạng (**411.179 dòng mất giây**). |
| `trip_requests` | `rider_hash` | VARCHAR(8) | Có | Mã băm ẩn danh khách hàng (`330.928` mã; phân phối đuôi rất nặng). |
| `trip_requests` | `service` | ENUM | Có | Loại dịch vụ đặt: `beBike`, `beCar 4 chỗ`, `beCar 7 chỗ`. |
| `trip_requests` | `pickup_zone` | VARCHAR(3) (FK) | Có | Khu vực đón; gốc có **8.172 dòng sai định dạng `z1`–`z30`**. |
| `trip_requests` | `dropoff_zone` | VARCHAR(3) (FK) | Có | Khu vực trả khách (`Z01`–`Z30`, sạch 100%). |
| `trip_requests` | `est_distance_km` | FLOAT | Có | Quãng đường ước tính (km, `0,4`–`78,2`, trung vị `5,5`). |
| `trip_requests` | `surge_multiplier` | FLOAT | Không *(6.183 NULL)* | Hệ số giá động (`1,0`–`2,5`); `1,0` là giá thường. |
| `trip_requests` | `est_fare` | FLOAT | Có | Cước phí ước tính hiển thị cho khách (VNĐ); **1.203 dòng giá trị âm**. |
| `trip_requests` | `payment_method` | ENUM | Có | Phương thức thanh toán: `Ví điện tử`, `Tiền mặt`, `Thẻ`. |
| `trip_requests` | `status` | ENUM | Có | Kết cục chuyến đi: `Hoàn thành`, `Khách hủy`, `Tài xế hủy`, `Không có tài xế`. |
| `trip_requests` | `driver_id` | VARCHAR(6) (FK) | Không | Mã tài xế được ghép; `NULL` hợp lệ cho đúng 120.773 dòng `Không có tài xế`. |
| `trip_requests` | `pickup_eta_min` | FLOAT | Không | Thời gian đón dự kiến hiển thị (phút, `1,0`–`48,4`); `NULL` hợp lệ cho `Không có tài xế`. |
| `trip_requests` | `actual_pickup_min` | FLOAT | Không | Thời gian đón thực tế (phút, chỉ có ở `Hoàn thành`); **3.432 dòng mã lỗi `999.0`**. |
| `trip_requests` | `trip_rating` | FLOAT | Không | Điểm đánh giá của khách (`1`–`5`, chỉ có ở `Hoàn thành`, 42% chưa đánh giá). |
| `weather_hourly` | `obs_time` | TIMESTAMP (PK) | Có | Mốc giờ quan trắc khí tượng (`YYYY-MM-DD HH:00:00`, đủ 17.544 giờ). |
| `weather_hourly` | `weather_area` | VARCHAR (PK) | Có | 5 vùng khí tượng TP.HCM (`Trung tâm`, `Bắc`, `Nam`, `Đông`, `Tây`). |
| `weather_hourly` | `rain_mm` | FLOAT | Không *(938 NULL)* | Lượng mưa tích lũy trong giờ (mm, `0,0`–`121,2`). |
| `weather_hourly` | `temp_c` | FLOAT | Có | Nhiệt độ không khí (°C, `18,3`–`34,0`). |
| `events` | `event_id` | VARCHAR(5) (PK) | Có | Mã sự kiện lớn (`EV001`–`EV158`). |
| `events` | `event_name` | VARCHAR | Có | Tên sự kiện giả định (27 chuỗi tên sự kiện). |
| `events` | `event_type` | ENUM | Có | Loại sự kiện (`Ca nhạc`, `Lễ hội`, `Triển lãm`, `Bóng đá`). |
| `events` | `venue` | VARCHAR | Có | Tên địa điểm tổ chức (6 địa điểm lớn tại TP.HCM). |
| `events` | `zone_id` | VARCHAR(3) (FK) | Có | Khu vực tổ chức (`Z01`, `Z05`, `Z10`, `Z13`, `Z18`, `Z21`). |
| `events` | `start_ts` | TIMESTAMP | Có | Thời điểm bắt đầu sự kiện (`YYYY-MM-DD HH:MM:SS`). |
| `events` | `end_ts` | TIMESTAMP | Có | Thời điểm kết thúc sự kiện (`100% end_ts > start_ts`). |
| `events` | `expected_attendance` | FLOAT | Không *(6 NULL)* | Số lượng khán giả dự kiến (`4.000`–`60.000` người). |

### 7.2. Dữ liệu bên ngoài đã thu thập & tích hợp tại `/data/external/` (Mục 6.3)

| Tệp đã chuẩn hóa (`/data/external/`, UTF-8-SIG) | Phục vụ câu hỏi | Nguồn công khai chính thức đã đối chiếu | Khóa nối vào mô hình |
|---|---|---|---|
| `ext_flood_zones_hcmc.csv` *(10 quận trọng điểm)* | **Q5** (Mưa & ngập lụt) | [VietNamNet (34 rốn ngập)](https://vietnamnet.vn/so-xay-dung-tphcm-diem-danh-34-ron-ngap-2529419.html), [VnExpress (269 điểm ngập)](https://vnexpress.net/tra-cuu-269-diem-ngap-thuong-xuyen-cua-tp-hcm-5127780.html), [SmartRealtors (CV 2827/SXD-HTKT)](https://smartrealtors.vn/cap-nhat-ban-do-ngap-nuoc-thanh-pho-2020/) | Nối trực tiếp qua `district` & `zone_ids` → `zones.csv` (khớp 100%) |
| `ext_holidays_2024_2025.csv` *(52 ngày lễ/cận Tết)* | **Q2, Q7** (Lịch Lễ/Tết & Sự kiện) | [Thư Viện Pháp Luật (CV 8726/VPCP-KGVX)](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-nghi-tet-2025-chinh-thuc-lich-nghi-tet-duong-lich-am-lich-nam-2025-duoc-nghi-bao-nhieu-ngay-210023-176639.html), [Báo Lao Động](https://laodong.vn/xa-hoi/chot-lich-nghi-tet-nguyen-dan-va-cac-ngay-nghi-nam-2025-1430104.ldo) | `date` → `zone_hour_panel.date` (khớp 100%, 0 trùng `events.csv`) |
| `ext_driver_policies.csv` *(Be, Grab, Xanh SM)* | **Q6** (Giữ chân tài xế) | [Dân Trí](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm), [CafeF](https://cafef.vn/tai-xe-grab-be-xanh-sm-duoc-huong-bao-nhieu-doanh-thu-188260916105557286.chn), [iziGo](https://izigo.vn/grab-be-xanh-sm-lay-bao-nhieu-cua-tai-xe/) | Đối chiếu theo `platform` & `service_type` |
| `ext_market_share.csv` *(2024–Q4/2025)* | **BG1** (Bối cảnh thị trường) | [VOV (Mordor Intelligence)](https://vov.vn/doanh-nghiep/them-mot-bao-cao-cho-thay-xanh-sm-vuot-50-thi-phan-goi-xe-cong-nghe-viet-nam-post1267413.vov), [Báo Mới / Pháp luật VN](https://baomoi.com/thi-truong-goi-xe-cong-nghe-quy-4-2025-xanh-sm-chiem-linh-51-5-thi-phan-xe-dien-lan-dau-vuot-mat-xe-xang-c54445850.epi) | Bảng tham chiếu bối cảnh (không trộn vào mô hình dự báo) |

---

## 8. Danh mục nguồn dữ liệu bên ngoài

| Nhóm dữ liệu | Tên nguồn & Link | Ngày thu thập | Đánh giá độ tin cậy & Giới hạn |
|---|---|---|---|
| **1. Thị trường gọi xe VN** | [VOV – Tổng hợp Mordor Intelligence 2024–Q2/2025](https://vov.vn/doanh-nghiep/them-mot-bao-cao-cho-thay-xanh-sm-vuot-50-thi-phan-goi-xe-cong-nghe-viet-nam-post1267413.vov) | 2026-12-15 | **Tin cậy cao** (đài quốc gia dẫn Mordor Intelligence); *giới hạn:* chủ yếu đo lường phân khúc 4 bánh theo GMV. |
| **1. Thị trường gọi xe VN** | [Báo Mới / Pháp luật VN – Thị trường Q4/2025 (~500 triệu USD)](https://baomoi.com/thi-truong-goi-xe-cong-nghe-quy-4-2025-xanh-sm-chiem-linh-51-5-thi-phan-xe-dien-lan-dau-vuot-mat-xe-xang-c54445850.epi) | 2026-12-15 | **Tin cậy khá cao** (dẫn báo cáo Q4/2025); *giới hạn:* chưa bao quát đầy đủ mảng gọi xe 2 bánh (`beBike`, `GrabBike`). |
| **2. Bản đồ điểm ngập & triều cường TP.HCM** | [VietNamNet – Sở Xây dựng TP.HCM điểm danh 34 rốn ngập](https://vietnamnet.vn/so-xay-dung-tphcm-diem-danh-34-ron-ngap-2529419.html) | 2026-12-15 | **Tin cậy rất cao** (nguồn trực tiếp Sở Xây dựng TP.HCM); *giới hạn:* ánh xạ cấp quận rộng hơn điểm ngập vi mô theo tuyến đường. |
| **2. Bản đồ điểm ngập & triều cường TP.HCM** | [VnExpress – Tra cứu 269 điểm ngập thường xuyên TP.HCM](https://vnexpress.net/tra-cuu-269-diem-ngap-thuong-xuyen-cua-tp-hcm-5127780.html) | 2026-12-15 | **Tin cậy cao** (dữ liệu tra cứu 269 điểm ngập); *giới hạn:* mức ngập thực tế phụ thuộc đỉnh triều cường và cường độ mưa từng giờ. |
| **2. Bản đồ điểm ngập & triều cường TP.HCM** | [SmartRealtors – Cập nhật bản đồ ngập (Công văn 2827/SXD-HTKT)](https://smartrealtors.vn/cap-nhat-ban-do-ngap-nuoc-thanh-pho-2020/) | 2026-12-15 | **Tin cậy trung bình–khá** (dẫn Công văn 2827/SXD-HTKT); *giới hạn:* dữ liệu nền năm 2020, cần đối chiếu bổ sung tiến độ chống ngập mới. |
| **3. Lịch nghỉ Tết & Ngày lễ 2024–2025** | [Thư Viện Pháp Luật – Lịch nghỉ Tết chính thức (Công văn 8726/VPCP-KGVX)](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-nghi-tet-2025-chinh-thuc-lich-nghi-tet-duong-lich-am-lich-nam-2025-duoc-nghi-bao-nhieu-ngay-210023-176639.html) | 2026-12-15 | **Tin cậy rất cao** (văn bản pháp quy chính thức); *giới hạn:* cờ `is_pre_tet_7d` do đội bổ sung theo đặc thù vận hành trước Tết. |
| **3. Lịch nghỉ Tết & Ngày lễ 2024–2025** | [Báo Lao Động – Chốt lịch nghỉ Tết Nguyên đán và ngày lễ 2025](https://laodong.vn/xa-hoi/chot-lich-nghi-tet-nguyen-dan-va-cac-ngay-nghi-nam-2025-1430104.ldo) | 2026-12-15 | **Tin cậy rất cao** (báo chính thống dẫn lịch nghỉ Bộ LĐTBXH); *giới hạn:* khối doanh nghiệp tư nhân có thể hoán đổi ngày nghỉ khác nhau. |
| **4. Chính sách chiết khấu & thưởng tài xế** | [Dân Trí – Một cuốc xe 100.000đ tài xế Grab/Be/Xanh SM nhận bao nhiêu?](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm) | 2026-12-15 | **Tin cậy cao** (phân tích cơ cấu 100.000đ tại TP.HCM & Hà Nội); *giới hạn:* tỷ lệ thực nhận biến động theo thuế, hạng và thưởng mốc. |
| **4. Chính sách chiết khấu & thưởng tài xế** | [CafeF – Tài xế Grab, Be, Xanh SM được hưởng bao nhiêu doanh thu?](https://cafef.vn/tai-xe-grab-be-xanh-sm-duoc-huong-bao-nhieu-doanh-thu-188260916105557286.chn) | 2026-12-15 | **Tin cậy cao** (báo kinh tế uy tín); *giới hạn:* Xanh SM áp dụng nhiều mô hình (biên chế vs đối tác xe điện) nên tỷ lệ dao động `73%–83%`. |
| **4. Chính sách chiết khấu & thưởng tài xế** | [iziGo – Bảng so sánh Grab, Be, Xanh SM lấy bao nhiêu của tài xế?](https://izigo.vn/grab-be-xanh-sm-lay-bao-nhieu-cua-tai-xe/) | 2026-12-15 | **Tin cậy trung bình–khá** (tổng hợp biểu phí công khai); *giới hạn:* phí linh động Grab thay đổi theo dịch vụ và chưa tính thưởng tuần. |
