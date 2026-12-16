# BG4 — MÔ HÌNH DỰ BÁO CẦU, MÔ HÌNH XÁC SUẤT KHÁCH HỦY & KẾ HOẠCH ĐIỀU PHỐI TÀI XẾ 7 NGÀY

| Thông tin tài liệu | Chi tiết |
|---|---|
| **Mã hồ sơ / Đề tài** | DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM) |
| **Hạng mục bàn giao** | Hạng mục D – Sản phẩm bàn giao **BG4** (Trả lời trọng tâm **Q2, Q4 & Q8**) |
| **Mã nguồn tái lập** | `src/scripts/03_demand_forecasting.py` · `src/scripts/04_cancellation_model.py` |
| **Tập kiểm tra khóa kín** | **Quý 4/2025** (`01/10/2025 – 31/12/2025`, tuyệt đối không dùng huấn luyện hay chỉnh tham số) |
| **Tệp dữ liệu đầu ra** | `data/processed/forecast_q4_2025.parquet` · `driver_dispatch_plan_7d.csv` · `cancellation_crosstab_eta_surge.csv` |
| **Biểu đồ minh họa** | 5 biểu đồ độ phân giải cao (160 DPI, chuẩn tiếng Việt UTF-8) tại `docs/charts/step4/` |

---

## PHẦN 1. MÔ HÌNH DỰ BÁO CẦU THEO KHU VỰC × KHUNG 3 GIỜ (TRẢ LỜI Q2)

### 1.1. Thiết kế dữ liệu, chống rò rỉ tương lai & Kiểm định trượt (Rolling-Origin CV)

* **Đơn vị dự báo chuẩn:** Lưới đầy đủ `30 khu vực × 731 ngày × 8 khung 3 giờ (B0–B7)` = **175.440 ô** (giữ nguyên toàn bộ các ô có `0` yêu cầu để không làm giảm ảo WAPE).
* **Chia tập theo thời gian nghiêm ngặt:**
  * **Tập phát triển (Dev):** `29/01/2024 – 30/09/2025` (**146.640 ô**, sau khi cắt 28 ngày đầu để đủ độ trễ 4 tuần).
  * **Kiểm định trượt chọn tham số (Rolling-Origin CV 3 folds trên Dev):** Fold 1 (Val T4–T5/2025), Fold 2 (Val T6–T7/2025), Fold 3 (Val T8–T9/2025). Cấu hình tốt nhất trên CV là **`LightGBM (objective=regression_l1, num_leaves=63)`** đạt WAPE trung bình CV = **20,97%** (ổn định qua cả 3 folds: `21,24% → 20,91% → 20,77%`), vượt `LightGBM Poisson` (`21,08%–21,11%`) và `HistGradientBoosting Poisson` (`21,20%`).
  * **Tập kiểm tra khóa kín (Locked Holdout Test):** **Quý 4/2025** (`01/10/2025 – 31/12/2025`, **22.080 ô**), chỉ đánh giá **đúng 1 lần duy nhất** sau khi chốt toàn bộ tham số.
* **Nguyên tắc đặc trưng 7 ngày tới (Zero Leakage):** Toàn bộ biến độ trễ đều dịch $\ge 7$ ngày (`lag_7d..lag_42d`, `lag_364d`, `roll_4w_mean`, `roll_6w_mean`, `recent_28d_all_dow_mean`). Tuyệt đối không dùng `completed_trips`, `surge_multiplier` hay cung tài xế cùng khung.
* **Tuyên bố giả định thời tiết:** Đặc trưng mưa (`rain_mm_sum`, `rain_mm_max`, `is_heavy_rain`) sử dụng lượng mưa quan trắc thực tế trong `weather_hourly.csv` dưới **giả định "dự báo thời tiết hoàn hảo"** (khi triển khai thực tế cần thay bằng API dự báo thời tiết 24h–7 ngày nên sai số khung mưa có thể nhích nhẹ).

### 1.2. Kết quả so sánh mô hình trên tập Test Quý 4/2025 (Đạt trọn vẹn 2/2 ngưỡng nghiệm thu)

| Mô hình dự báo | WAPE Q4/2025 (%) | MAE *(yêu cầu/ô 3h)* | RMSE | Cải thiện so với Baseline 1 *(tương đối)* | Cải thiện so với Baseline 2 *(tương đối)* | Đạt chuẩn Hạng mục D |
|---|---:|---:|---:|---:|---:|---|
| **Baseline 1:** Cùng khung tuần trước (`lag_7d`) | **28,69%** | 3,59 | 5,17 | — | -25,28% | Chuẩn đối chứng 1 |
| **Baseline 2:** Trung bình 4 tuần cùng khung (`roll_4w`) | **22,90%** | 2,87 | 4,09 | +20,18% | — | Chuẩn đối chứng 2 |
| **ML 1:** Poisson GLM *(chuẩn tuyến tính)* | 23,95% | 3,00 | 4,37 | +16,52% | -4,58% | Đạt WAPE, kém Base 2 |
| **ML 2:** HistGradientBoosting *(Poisson)* | 20,75% | 2,60 | 3,65 | +27,66% | +9,37% | **PASS** |
| **ML 3:** **LightGBM (`lgb_l1_d6` – Mô hình chọn)** | **20,67%** | **2,59** | **3,67** | **+27,96%** | **+9,76%** | **PASS (Tốt nhất)** |

> [!TIP]
> **Nghiệm thu Hạng mục D (Dự báo cầu):** Mô hình LightGBM đạt **WAPE = 20,67% ≤ 25%** và thấp hơn mô hình *"cùng khung tuần trước"* **27,96% tương đối** (gần gấp 3 lần ngưỡng tối thiểu `10%`), đồng thời vượt xa cả Baseline 4 tuần tới **9,76% tương đối**.

![So sánh WAPE mô hình dự báo cầu và thí nghiệm Ablation](charts/step4/01_forecast_wape_comparison.png)

### 1.3. Thí nghiệm Ablation: Những yếu tố nào giúp dự báo tốt hơn?

| Cấu hình đặc trưng (LightGBM trên Q4/2025) | Số đặc trưng | WAPE toàn lưới (%) | WAPE khung Mưa vừa-to ≥ 5mm (%) | WAPE khung Có sự kiện lớn (%) | Nhận xét giá trị gia tăng |
|---|---:|---:|---:|---:|---|
| **1. Chỉ Độ trễ (`Lags`)** | 16 | 21,20% | 20,07% | **33,40%** | Nắm tốt nền cầu lặp lại (`93,2%` tổng gain) nhưng mù trước sự kiện & mưa đột xuất. |
| **2. + Lịch, Lễ/Tết & Khu vực** | 30 | 20,78% | 19,88% | 32,87% | Giảm `-0,42` điểm % toàn lưới nhờ tách biệt cuối tuần, xu hướng tăng trưởng và đặc thù khu vực. |
| **3. + Thời tiết (`Mưa, Nhiệt độ`)** | 35 | 20,69% | **18,54%** | 32,29% | Giảm mạnh **`-1,34` điểm %** tại các khung mưa vừa-to (dù tỷ trọng gain toàn cục chỉ `0,43%` vì giờ mưa chiếm < 10% tổng số ô). |
| **4. Đầy đủ (`+ Sự kiện lớn`)** | 38 | **20,67%** | 18,69% | **24,68%** | **Cắt giảm ngoạn mục `-7,60` điểm % WAPE** (giảm **-23,5% sai số tương đối**) trong khung giờ sự kiện lớn — bằng chứng đanh thép rằng sự kiện **có thể dự báo được**! |

### 1.4. Phân tích sai số theo phân khúc & Chỉ rõ nơi mô hình sai nhiều nhất

| Nhóm phân khúc (Tập kiểm tra Q4/2025) | Số ô 3h | Tổng yêu cầu thực (mẫu 20%) | WAPE Baseline 1 (%) | WAPE LightGBM (%) | Mức cải thiện vs Base 1 |
|---|---:|---:|---:|---:|---:|
| **Loại khu vực:** `Trung tâm` (6 khu) | 4.416 | 121.493 | 20,40% | **14,60%** | +28,43% |
| **Loại khu vực:** `Nội thành` (18 khu) | 13.248 | 139.245 | 32,86% | **23,74%** | +27,74% |
| **Loại khu vực:** `Ven ngoại thành` (6 khu) | 4.416 | 15.825 | 55,64% | **40,18%** *(sai nhiều nhất)* | +27,79% |
| **Mưa:** `Không mưa` | 19.810 | 238.982 | 29,07% | 20,90% | +28,12% |
| **Mưa:** `Mưa nhỏ (< 5mm)` | 1.202 | 16.149 | 27,88% | 19,89% | +28,67% |
| **Mưa:** `Mưa vừa-to (≥ 5mm)` | 1.068 | 21.432 | 25,03% | **18,69%** | +25,34% |
| **Sự kiện:** `Không sự kiện` | 22.009 | 274.757 | 28,65% | 20,64% | +27,96% |
| **Sự kiện:** `Trong sự kiện` | 38 | 1.197 | 28,57% | 21,84% | +23,58% |
| **Sự kiện:** `Khung tan sự kiện` | 33 | 609 | **45,98%** | **30,28%** | **+34,13%** |
| **Khung giờ thấp điểm đêm:** `B0 (00–03h)` & `B1 (03–06h)` | 5.520 | 10.528 | 69,9%–76,1% | **52,4%–55,1%** *(sai % cao nhất)* | +25,1%–27,7% |
| **Khung cao điểm:** `B2 (06–09h)`, `B5 (15–18h)`, `B6 (18–21h)` | 8.280 | 155.531 | 24,3%–25,9% | **17,4%–18,5%** *(chuẩn nhất)* | +26,5%–28,5% |

![Phân tích sai số WAPE theo khu vực, mưa, sự kiện và khung giờ](charts/step4/02_forecast_error_breakdown.png)

* **Kết luận nơi mô hình sai nhiều nhất:** (1) **Khung đêm khuya `B0/B1` (00h–06h)** và **khu `Ven ngoại thành`** có WAPE cao nhất (`40%–55%`, Top 8 ô tệ nhất đều rơi vào `B0/B1` với WAPE `69%–79%`) — nguyên nhân là **nhiễu đếm Poisson khi cỡ mẫu nhỏ** (`MAE` thực tế chỉ `0,8–1,1` yêu cầu/ô 3h nhưng mẫu số quá nhỏ nên sai số tương đối phóng đại); (2) **Khung tan sự kiện** (`30,28%`) vẫn có độ biến động cao hơn ngày thường vì quy mô giải tán khách phụ thuộc thời điểm kết thúc thực tế của từng chương trình, dù mô hình đã giảm tới **34,1%** sai số so với cách nhìn tuần trước. Ngược lại, **các khung cao điểm `B2/B5/B6` và khu `Trung tâm`** (nơi phát sinh doanh thu lớn nhất) đạt độ chính xác rất cao (`14,6%–18,5%`), hoàn toàn tin cậy để ra quyết định điều phối.

---

## PHẦN 2. KẾ HOẠCH BỔ SUNG TÀI XẾ 7 NGÀY ĐẦU QUÝ 4/2025 (PHỤC VỤ Q8)

### 2.1. Công thức quy đổi & Giả định minh bạch
* **Hệ số quy đổi mẫu 20%:** Cầu thực tế dự báo khung 3 giờ: $\hat{D}_{100\%} = 5 \times \hat{y}_{\text{LGBM}}$.
* **Tỷ lệ hoàn thành mục tiêu:** $\text{FR}^* = 90\%$ (số chuyến mục tiêu cần đáp ứng = $0,90 \times \hat{D}_{100\%}$).
* **Năng suất tài xế ($p_{z,h}$):** Ước lượng **chặt chẽ trên tập Dev (2024 – Q3/2025, không rò rỉ Q4)** theo phân nhóm `(zone_type × bucket_3h × is_rain)` với trung bình toàn lưới `1,48 chuyến hoàn thành / giờ-tài xế` (năng suất thực nghiệm dao động tùy khu vực và điều kiện mưa).
* **Số tài xế trực tuyến đồng thời cần bổ sung:**
  $$\bar{N}^{\text{need}}_{z,h} = \frac{5 \times \hat{y}_{\text{LGBM}} \times 0,90}{p_{z,h} \times 3}, \qquad \Delta\bar{N}^*_{z,h} = \left\lceil \max\big(0,\ \bar{N}^{\text{need}}_{z,h} - \bar{N}^{\text{base, 4w}}_{z,h}\big) \right\rceil$$

### 2.2. Tóm tắt kế hoạch 7 ngày (`01/10/2025 – 07/10/2025`, xuất đầy đủ 1.680 ô tại `driver_dispatch_plan_7d.csv`)

* Trong **1.680 ô** (`30 khu × 7 ngày × 8 khung 3h`), có **442 ô** cần bổ sung cung (tổng cộng **1.839 lượt tài xế-khung 3h**).
* **Điểm nóng thiếu cung nhất quán nhất trong cả 7 ngày:** Khu vực **`Z13` (Tân Bình – Sân bay Tân Sơn Nhất)** chiếm trọn nhóm ưu tiên hàng đầu từ khung `B2` (06–09h) đến `B6` (18–21h), đặc biệt vào cuối tuần `04–05/10/2025` và khung chiều có mưa `06/10/2025`.

| Ngày | Khung 3h | Khu vực ưu tiên | Mưa / Sự kiện | Cầu dự báo 100% *(yêu cầu)* | Tài xế đồng thời cần | Cung nền 4 tuần | **Cần bổ sung (tài xế)** |
|---|---|---|---|---:|---:|---:|---:|
| 2025-10-05 (CN) | `B3` (09–12h) | `Z13` – Tân Bình – Sân bay | Không / Không | 136,1 | 81,7 | 34,1 | **+48** |
| 2025-10-04 (T7) | `B3` (09–12h) | `Z13` – Tân Bình – Sân bay | Không / Không | 133,9 | 80,3 | 45,3 | **+36** |
| 2025-10-05 (CN) | `B5` (15–18h) | `Z13` – Tân Bình – Sân bay | Không / Không | 138,9 | 65,6 | 31,6 | **+35** |
| 2025-10-05 (CN) | `B4` (12–15h) | `Z13` – Tân Bình – Sân bay | Không / Không | 117,8 | 58,5 | 26,5 | **+32** |
| 2025-10-05 (CN) | `B6` (18–21h) | `Z13` – Tân Bình – Sân bay | Không / Không | 159,6 | 58,7 | 28,5 | **+31** |
| 2025-10-06 (T2) | `B6` (18–21h) | `Z13` – Tân Bình – Sân bay | **Có mưa** / Không | 175,5 | 63,6 | 33,2 | **+31** |
| 2025-10-02 (T5) | `B5` (15–18h) | `Z13` – Tân Bình – Sân bay | Không / Không | 140,1 | 66,2 | 37,4 | **+29** |
| 2025-10-01 (T4) | `B5` (15–18h) | `Z13` – Tân Bình – Sân bay | Không / Không | 141,3 | 66,8 | 40,1 | **+27** |

> [!WARNING]
> **Lưu ý giới hạn giả định `start_zone` (nhất quán với BG1):** Vì dữ liệu ca chỉ ghi khu vực bắt đầu ca (`start_zone`), năng suất thực nghiệm theo `zone_type` tại khu `Nội thành` (`0,50–0,83` chuyến/giờ do tài xế mở app tại khu dân cư rồi chạy vào trung tâm) có thể khiến số tài xế bổ sung tại `Z13` mang tính bảo thủ (cao hơn nếu tài xế chuyên chạy sân bay có năng suất cao hơn `1,2–1,5` chuyến/giờ). Khi mô phỏng tác động tài chính ở Q8 (BG5), đội sẽ chạy thêm kịch bản độ nhạy theo năng suất chuẩn toàn đội `1,30` chuyến/giờ.

---

## PHẦN 3. MÔ HÌNH XÁC SUẤT KHÁCH HỦY & TÁCH TÁC ĐỘNG ĐỘC LẬP (TRẢ LỜI Q4)

### 3.1. Thiết kế chống rò rỉ dữ liệu & Đánh giá mô hình trên Q4/2025

* **Phạm vi dữ liệu:** `1.930.950` yêu cầu đã ghép được tài xế (`status != 'Không có tài xế'`, phản ánh chính xác `RCR_matched`). Tách chặt theo thời gian: **Train** `01/2024–07/2025` (1.491.158 dòng, tỷ lệ hủy `7,39%`), **Val** `08–09/2025` (173.555 dòng, `6,64%`), **Test khóa kín Q4/2025** (266.237 dòng, `6,65%`).
* **Kiểm soát chống Data Leakage tuyệt đối:** Chỉ đưa vào **26 đặc trưng có sẵn tại thời điểm khách bấm đặt xe** (`pickup_eta_min`, `surge_multiplier`, `est_distance_km`, `est_fare`, `service`, `payment_method`, `pickup_zone`, lịch, mưa, sự kiện...). Khẳng định bằng `assert` trong mã nguồn loại bỏ hoàn toàn `actual_pickup_min`, `trip_rating`, `status`, `driver_id`.
* **Kết quả mô hình trên tập Test Q4/2025:**

| Mô hình | AUC-ROC (Val T8–T9/2025) | **AUC-ROC (Test Q4/2025)** | Average Precision | Brier Score *(hiệu chuẩn)* | Odds Ratio (Logistic đa biến) |
|---|---:|---:|---:|---:|---|
| **Logistic Regression** | — | **0,6377** | 0,1611 | 0,05968 | `ETA +1 phút`: **OR = 1,237** · `Surge +0,5x`: **OR = 2,086** |
| **LightGBM Classifier** | 0,6452 | **0,6388** | **0,1627** | **0,05947** | Cây tăng cường độ dốc (`best_iter = 55`, hiệu chuẩn rất sát) |

![Đường cong ROC và tầm quan trọng đặc trưng TreeSHAP](charts/step4/03_cancellation_roc_and_shap.png)

> [!IMPORTANT]
> **Giải trình minh bạch về ngưỡng AUC = 0,6388 so với mục tiêu 0,70 (theo yêu cầu Ghi chú Hồ sơ DA301):**
> 1. **Tuyệt đối không đánh đổi tính trung thực để "ép" AUC vượt 0,70:** Nếu đưa `actual_pickup_min` hoặc `trip_rating` (chỉ xuất hiện sau chuyến hoàn thành) vào mô hình, AUC sẽ vọt giả lên `> 0,99` nhưng hoàn toàn vô dụng khi triển khai thực tế (rò rỉ tương lai).
> 2. **Các thử nghiệm mở rộng đặc trưng đã thực hiện (trên tập Validation T8–T9/2025, không chạm Q4):** Đội đã kiểm thử bổ sung lịch sử hủy quá khứ của `rider_hash` (`AUC đơn biến = 0,495` – nhiễu trắng), thâm niên & đời xe tài xế (`0,503–0,507`), `dropoff_zone`, cung/cầu trễ 1 giờ (`lag1h_supply`, `lag1h_ndr`) và biến tương tác `ETA × Surge`, nhưng Val AUC chỉ nhích từ `0,6452 → 0,6457` (`+0,0005`), và ngay cả Train AUC trong mẫu cũng chỉ đạt tối đa `0,6699`.
> 3. **Bằng chứng cận trên lý thuyết (Bayes Optimal Ceiling) & Dịch chuyển cấu trúc 2024 → 2025:** Trong `Q1/2024` (dịp Tết, thiếu xe nặng: `ETA > 8p` chiếm `8,67%`, `Surge > 1,5x` chiếm `3,00%`), AUC đơn biến của ETA lên tới **`0,6780`**. Tuy nhiên đến **Q3–Q4/2025**, đội tài xế mở rộng mạnh khiến **`~94%` chuyến có `ETA ≤ 8 phút` và `~99,8%` chuyến có `Surge ≤ 1,5x`** — rơi vào vùng hủy nền phẳng `4,5%–6,5%` do các yếu tố hành vi ẩn không có trong log đặt xe (khách đổi ý, đặt song song Grab/Xanh SM, nhập nhầm địa chỉ). Kiểm chứng độc lập trên tập Validation T8–T9/2025 bằng bảng tra phi tham số 3D `(ETA × Surge × zone_type)` cho AUC **`0,6454`** — gần như đồng nhất với LightGBM (**`0,6452`**) và đạt **`100,0%` trần lý thuyết Bayes Oracle (`0,6451`)** khi mô phỏng $Y \sim \text{Bernoulli}(\hat{p})$. Quét toàn bộ biến bổ sung (`mins_since_prev_req`: `0,5001`, `prev_was_fail`: `0,5038`, `hrs_since_login`: `0,5057`) xác nhận không tồn tại đặc trưng ẩn nào khác lúc đặt xe có thể kéo AUC lên `0,70` mà không vi phạm rò rỉ dữ liệu. Để vượt `0,70` trong vận hành thực tế, Be cần bổ sung **telemetry thời gian thực sau ghép xe** (tốc độ di chuyển GPS của tài xế trong 60 giây đầu, hành vi chuyển app nền của khách, số lần đặt thất bại trong 10 phút gần nhất).

### 3.2. Phân tách tác động độc lập bằng TreeSHAP & PDP — Phát hiện 2 ngưỡng gãy sắc nét

* **Phân bổ tầm quan trọng (TreeSHAP trên Q4/2025):**
  1. **`pickup_eta_min` (Thời gian đón dự kiến):** Chiếm **`65,44%`** tổng tác động (`mean |SHAP| = 0,258`) — **yếu tố chi phối số 1** (mạnh gấp **3,35 lần** hệ số giá).
  2. **`surge_multiplier` (Hệ số giá giờ cao điểm):** Chiếm **`19,52%`** (`mean |SHAP| = 0,077`) — **yếu tố độc lập quan trọng thứ 2**.
  3. **`area_km2` + `pickup_zone`:** Chiếm tổng **`10,05%`** (phản ánh đặc thù địa bàn ven ngoại thành rộng, ít xe).
  4. Toàn bộ 22 biến còn lại (quãng đường, loại dịch vụ, thanh toán, mưa sau khi đã kiểm soát ETA/Surge...) chỉ đóng góp **`4,99%`** — chứng tỏ mưa & sự kiện tác động lên khách hủy chủ yếu **gián tiếp thông qua việc đẩy ETA và Surge tăng cao**.

* **Hai điểm gãy phi tuyến (Breakpoints) cực kỳ rõ ràng từ Partial Dependence Plot (giữ cố định mọi yếu tố khác):**
  * **Ngưỡng gãy 1 — Thời gian đón `pickup_eta_min > 8,0 phút`:**
    * Từ `1,5` → `8,0` phút: xác suất hủy biên tăng đều chậm rãi từ `4,49% → 9,19%` (`+0,72` điểm %/phút).
    * **Bước nhảy tại `8,0 → 9,0` phút:** xác suất hủy nhảy dựng từ **`9,19%` lên `19,12%`** (**tăng vọt `+9,93` điểm % chỉ trong 1 phút — hơn gấp đôi!**), rồi tiếp tục leo lên `25,76%` ở 12 phút và `44,52%` ở 20 phút.
  * **Ngưỡng gãy 2 — Hệ số giá `surge_multiplier > 1,5x`:**
    * Bậc khởi phát `1,0x → 1,1x`: xác suất hủy tăng nhẹ từ `6,54% → 8,40%` (`+1,86` điểm %), sau đó **đi ngang gần như phẳng lì** suốt vùng `1,1x – 1,5x` (`8,40% → 8,57%`).
    * **Bước nhảy tại `1,5x → 1,6x`:** xác suất hủy vọt từ **`8,57%` lên `16,39%`** (**tăng `+7,83` điểm % ngay lập tức — gần gấp đôi!**), và duy trì ở vùng cao `16,4% – 16,6%` từ `1,6x` đến `2,5x`.

![Biểu đồ Partial Dependence Plot tách tác động của ETA và Surge](charts/step4/04_pdp_eta_and_surge_thresholds.png)

### 3.3. Kiểm chứng độc lập bằng Bảng chéo (Cross-tab) & Giải thích bẫy tương quan đơn biến

#### A. Bảng chéo kiểm chứng độc lập `RCR_matched (%)` theo `Surge` trong CÙNG nhóm `ETA` (Toàn kỳ 2 năm 2024–2025, kèm kiểm chứng Q4/2025 ở Biểu đồ 5)

| Nhóm thời gian đón (`pickup_eta_min`) | `1.0x` *(Giá thường)* | `1.1–1.2x` | `1.3–1.4x` | **`1.5–1.7x`** | **`≥ 1.8x`** | Chênh lệch thuần `≥1.8x` vs `1.0x` *(cùng ETA)* |
|---|---:|---:|---:|---:|---:|---:|
| **`< 3 phút`** | 4,11% *(n=452.932)* | 5,71% *(48.859)* | 5,73% *(9.043)* | 9,64% *(1.733)* | **13,69%** *(168)* | **+9,58 điểm %** |
| **`3–5 phút`** | 5,18% *(n=683.387)* | 7,28% *(95.737)* | 7,23% *(22.236)* | 12,06% *(5.744)* | **16,63%** *(818)* | **+11,45 điểm %** |
| **`5–7 phút`** | 6,67% *(n=310.006)* | 9,35% *(57.459)* | 9,60% *(16.719)* | 14,25% *(5.846)* | **20,45%** *(1.115)* | **+13,78 điểm %** |
| **`7–9 phút`** | 11,75% *(n=97.368)* | 15,21% *(22.323)* | 15,73% *(7.947)* | 24,26% *(3.698)* | **32,12%** *(878)* | **+20,37 điểm %** |
| **`9–12 phút`** | 22,29% *(n=40.402)* | 29,76% *(10.231)* | 30,48% *(4.445)* | 40,88% *(2.402)* | **50,67%** *(744)* | **+28,38 điểm %** |
| **`≥ 12 phút`** | 36,19% *(n=18.651)* | 45,35% *(5.076)* | 46,06% *(2.703)* | 59,42% *(1.683)* | **68,17%** *(597)* | **+31,98 điểm %** |

![Heatmap bảng chéo kiểm chứng độc lập ETA vs Surge](charts/step4/05_crosstab_eta_vs_surge_heatmap.png)

#### B. Vì sao KHÔNG THỂ kết luận *"giá cao làm khách hủy"* chỉ từ tương quan đơn biến? (Đáp ứng tiêu chí nghiệm thu Hạng mục D)

1. **Bẫy biến gây nhiễu đồng biến (`Confounding Bias`):** Khi thiếu tài xế, hệ thống đồng thời bật hệ số giá cao **và** phải ghép tài xế ở xa hơn (`Pearson r(ETA, Surge) = +0,180` trên 2 năm). Trên tập Q4/2025, nhóm `surge ≥ 1,5x` có `ETA` trung bình tới **`7,05` phút**, cao gần gấp đôi nhóm `surge = 1,0x` (`4,24` phút).
2. **Định lượng mức độ thổi phồng của tương quan đơn biến:** Nếu chỉ so sánh thô (univariate) trên Q4/2025, tỷ lệ hủy ở nhóm `surge ≥ 1,5x` là **`23,64%`** so với `6,33%` ở `1,0x` → chênh lệch biểu kiến lên tới **`+17,31` điểm %**. Tuy nhiên, khi tách cố định `pickup_eta_min` bằng PDP, tác động thuần của việc tăng giá từ `1,0x` lên `≥ 1,6x` chỉ là **`+9,86` điểm %** (`6,54% → 16,39%`). Nghĩa là **~43% mức tăng hủy biểu kiến của giá cao thực chất đến từ việc thời gian đón bị kéo dài cùng lúc!**
3. **Kết luận quản trị hai chiều (bác bỏ cả cực đoan đơn biến lẫn nhận định của Trưởng nhóm Giá):**
   * Không thể nhìn tương quan đơn biến mà gán toàn bộ `+17,3` điểm % hủy cho giá (dễ cắt giá quá tay làm mất động lực tài xế).
   * Ngược lại, **bảng chéo độc lập chứng minh dứt khoát Trưởng nhóm Giá đã SAI**: ngay cả khi giữ cố định hoàn toàn thời gian đón (ví dụ chờ rất nhanh `3–5 phút`), tăng giá vượt ngưỡng `1,5x` vẫn đẩy tỷ lệ hủy tăng hơn gấp đôi (`5,18% → 12,06%–16,63%`, khoảng tin cậy Wilson 95% tách rời hoàn toàn).
   * **Hàm ý hành động cho Be Group:** (i) Ưu tiên số 1 là **giữ `pickup_eta_min ≤ 8 phút`** (qua điều phối dự báo theo phần 1–2); (ii) Áp dụng **ngưỡng trần giá mềm tại `1,5x`** (hoặc dùng voucher giảm giá có chọn lọc khi `surge > 1,5x` đi kèm `ETA > 8 phút` — vùng "tử thần" có tỷ lệ hủy `41%–68%`!).
