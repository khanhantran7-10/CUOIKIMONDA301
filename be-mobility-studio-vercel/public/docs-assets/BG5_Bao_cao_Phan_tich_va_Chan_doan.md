# BG5: BÁO CÁO PHÂN TÍCH & CHẨN ĐOÁN VẬN HÀNH DI CHUYỂN (Q1–Q8)

**Dự án:** DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM)  
**Phạm vi dữ liệu:** 01/01/2024 – 31/12/2025 (`2.051.473` yêu cầu đặt xe sạch [mẫu 20%, quy đổi 100% ~ `10.257.365` yêu cầu], `526.320` ô `khu vực × giờ`, `8.400` tài xế, `158` sự kiện lớn, cùng 4 bộ dữ liệu đối chiếu bên ngoài)  
**Nguồn số liệu xác thực:** Toàn bộ chỉ số, kiểm định và khoảng tin cậy được trích xuất 100% tự động từ [`step5_diagnostic_results.json`](../data/processed/step5_diagnostic_results.json), [`step4_forecast_metrics.json`](../data/processed/step4_forecast_metrics.json) và [`step4_cancellation_metrics.json`](../data/processed/step4_cancellation_metrics.json) (script [`05_diagnostic_analysis.py`](../src/scripts/05_diagnostic_analysis.py)).

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

Trong bối cảnh thị trường gọi xe công nghệ Việt Nam quy mô ~500 triệu USD cạnh tranh gay gắt giữa Xanh SM (~51,5% thị phần Q4/2025), Grab và Be ([Báo Mới / Pháp luật VN](https://baomoi.com/thi-truong-goi-xe-cong-nghe-quy-4-2025-xanh-sm-chiem-linh-51-5-thi-phan-xe-dien-lan-dau-vuot-mat-xe-xang-c54445850.epi); [VOV / Mordor Intelligence](https://vov.vn/doanh-nghiep/them-mot-bao-cao-cho-thay-xanh-sm-vuot-50-thi-phan-goi-xe-cong-nghe-viet-nam-post1267413.vov)), chất lượng hoàn thành chuyến (`FR`) tại TP.HCM của Be Group đã cải thiện bền vững từ **82,36%** (2024) lên **84,70%** (2025), đồng thời tỷ lệ *Không có tài xế* (`NDR`) giảm từ **6,87%** xuống **4,94%**. Tuy nhiên, hệ thống vẫn thất thoát trung bình **301.308 yêu cầu không có tài xế/năm** (quy đổi 100%) và chịu tổn thất nặng tại **4 điểm đứt gãy cấu trúc**:

1. **Khu ven ngoại thành là "hố đen" hủy chuyến và tăng trưởng nhanh nhất:** Chỉ chiếm **5,69%** tổng cầu nhưng gánh **10,18%** tổng chuyến thất thoát (`RCR_matched = 20,35%`, gấp 3,6 lần Trung tâm `5,61%`; `FR = 70,58%`), đồng thời có tốc độ tăng trưởng cầu nhanh nhất thành phố (**+7,27% YoY**).
2. **Mưa gây sốc cục bộ gấp 4,5 lần tại 5 vùng trũng ven sông/kênh:** Trời mưa đẩy cầu tăng **+11,91%** nhưng cung chỉ nhích **+1,32%**, làm `NDR` tăng từ **5,03% → 7,31%** (`+2,28` đ%). Đặc biệt, 5 khu vực trũng (`Z21` Thảo Điền, `Z11` Bình Thạnh Nam, `Z29` Nhà Bè, `Z09` Quận 8, `Z19` Tân Thuận) chịu sốc trung bình **+7,21 đ%**, cao gấp **4,5 lần** 25 khu vực còn lại (`+1,60` đ%, Mann-Whitney $p = 0,00028$).
3. **Ngưỡng gãy khách hủy rõ rệt ở `ETA > 8 phút` và `Surge > 1,5x`:** TreeSHAP chứng minh `pickup_eta_min` chiếm **65,44%** và `surge_multiplier` chiếm **19,52%** sức mạnh giải thích; vượt quá 8 phút xác suất hủy vọt thêm **+9,93 đ%**, vượt quá 1,5x vọt thêm **+7,83 đ%** (đã kiểm chứng độc lập không nhiễu ETA).
4. **Cắt giảm ~46–49% tiền thưởng/ca từ T5/2025 làm tỷ lệ giữ chân tài xế mới 90 ngày rơi tự do `-12,76 đ%`:** Tỷ lệ sống sót ngày 90 (`S90`) của tài xế mới gia nhập sau cắt thưởng (`T5–T11/2025`) tụt xuống **66,27%** so với **79,03%** trước cắt thưởng (`≤T3/2025`, Log-rank 120 ngày $p = 5,72 \times 10^{-22}$). Đồng thời, **Nghịch lý Simpson** trong nhóm `beCar` (doanh thu giờ danh nghĩa cao nhưng hazard rời bỏ cao gấp **2,86 lần** `beBike`) che khuất tác động thực sự của thu nhập 2 tuần đầu: khi phân tầng theo dịch vụ, nhóm thu nhập cao nhất (`Q4`) có `S90 = 86,15%` so với nhóm thấp nhất (`Q1`) chỉ `57,62%` ($p = 9,41 \times 10^{-42}$).

---

## Q1. BỨC TRANH TỔNG THỂ CUNG – CẦU & HỦY CHUYẾN (2024–2025)

### (1) Kết luận trực diện
Trong 2 năm 2024–2025, tỷ lệ hoàn thành toàn TP.HCM đạt **83,57%** (`NDR = 5,87%`, `RCR_matched = 7,22%`, `DCR_matched = 4,00%`) với xu hướng cải thiện rõ rệt theo tháng (**FR tăng 82,36% → 84,70%**, Spearman $\rho = +0,8722, p = 2,81 \times 10^{-8}$; **NDR giảm 6,87% → 4,94%**, $\rho = -0,8739, p = 2,44 \times 10^{-8}$). Tuy nhiên, **chất lượng dịch vụ phân hóa cực mạnh theo không gian và thời điểm**: khu **Ven ngoại thành** (`Z25–Z30`) bị đứt gãy trải nghiệm nặng nhất với `FR = 70,58%` và tỷ lệ khách hủy lên tới **20,35%** (kể cả sau khi đã kiểm soát giờ, mưa, dịch vụ và cuối tuần, tỷ số chênh nguy cơ thất bại `OR(Fail)` vẫn gấp **2,475 lần** Trung tâm). Về mặt thời gian, **cuối tuần** (`NDR = 6,88%` vs ngày thường `5,50%`) và **2 kỳ Tết Nguyên đán** (`02/2024: NDR 20,52%`; `01/2025: NDR 11,90%`) là các điểm gãy lớn nhất.

### (2) Bằng chứng định lượng & Trực quan

**Bảng 1.1: Tổng quan chỉ số vận hành theo Loại khu vực (kèm Khoảng tin cậy 95% Wilson Score)**

| Loại khu vực | Yêu cầu (mẫu 20%) | Tỷ trọng cầu | FR (%) | NDR (%) [95% Wilson CI] | RCR_matched (%) [95% Wilson CI] | DCR_matched (%) | Tỷ trọng chuyến thất thoát | Tăng trưởng cầu YoY (2025 vs 2024) |
| :--- | ---: | ---: | ---: | :---: | :---: | ---: | ---: | ---: |
| **Trung tâm** (6 khu) | 899.989 | 43,87% | 85,17% | 5,87% [5,82 – 5,91] | 5,61% [5,56 – 5,66] | 3,91% | 39,59% | +6,78% |
| **Nội thành** (18 khu) | 1.034.808 | 50,44% | 83,64% | 5,84% [5,79 – 5,88] | 7,14% [7,09 – 7,19] | 4,03% | 50,22% | +6,24% |
| **Ven ngoại thành** (6 khu) | 116.676 | 5,69% | **70,58%** | **6,26% [6,12 – 6,40]** | **20,35% [20,11 – 20,59]** | **4,36%** | **10,18%** | **+7,27%** |
| **Toàn TP.HCM (30 khu)** | **2.051.473** | **100,00%** | **83,57%** | **5,87%** | **7,22%** | **4,00%** | **100,00%** | **+6,53%** |

- **Kiểm định khác biệt theo không gian & kiểm soát biến nhiễu:**
  - **Chi-square độc lập (`zone_type × status`, 4 trạng thái):** $\chi^2 = 31.666,71$ ($df = 6, p < 10^{-300}$), bác bỏ hoàn toàn giả thuyết tỷ lệ trạng thái đồng nhất giữa 3 loại khu vực.
  - **Hồi quy Logistic đa biến kiểm soát biến nhiễu** (kiểm soát đồng thời `24 khung giờ`, `rain_mm`, `service` [`beBike/beCar4/beCar7`] và `is_weekend`, trên mẫu ngẫu nhiên 200.000 chuyến): so với nhóm tham chiếu `Trung tâm`, khu `Ven ngoại thành` có **Odds Ratio thất bại `OR(Fail) = 2,475`** (và `OR(NDR) = 1,088`); khu `Nội thành` có `OR(Fail) = 1,128` (`OR(NDR) = 0,994`). Điều này chứng minh hiệu ứng suy giảm chất lượng tại vùng ven **không phải do cơ cấu giờ đặt hay thời tiết**, mà là nút thắt mật độ xe/ETA cấu trúc.
- **Xếp hạng Top 5 khu vực thiếu xe cao nhất sau hiệu chỉnh cỡ mẫu nhỏ (Empirical Bayes `m = 500` & 95% Wilson CI):**
  1. **`Z29` – Nhà Bè** (Ven ngoại thành, `n = 21.355`): `NDR_EB = 6,79%` (thô `6,81%`, 95% CI `[6,48 – 7,16]`), `RCR_matched = 21,06%`.
  2. **`Z21` – Thủ Đức – Thảo Điền** (Nội thành, `n = 57.226`): `NDR_EB = 6,23%` (`[6,03 – 6,43]`), `RCR_matched = 7,33%`.
  3. **`Z11` – Bình Thạnh – Nam** (Nội thành, `n = 62.289`): `NDR_EB = 6,19%` (`[6,01 – 6,38]`), `RCR_matched = 7,51%`.
  4. **`Z28` – Bình Chánh – Tân Túc** (Ven ngoại thành, `n = 15.734`): `NDR_EB = 6,17%` (thô `6,18%`, `[5,81 – 6,56]`), `RCR_matched = 20,02%`.
  5. **`Z27` – Bình Chánh – Vĩnh Lộc** (Ven ngoại thành, `n = 19.222`): `NDR_EB = 6,15%` (`[5,82 – 6,50]`), `RCR_matched = 20,04%`.
  - Nhóm `NDR_EB` thấp nhất gồm `Z23` Thủ Đức – Hiệp Phú (`5,47% [5,27–5,67]`), `Z12` Bình Thạnh – Bắc (`5,48%`), và `Z18` Phú Mỹ Hưng (`5,59%`).
- **Phân rã theo mùa & cuối tuần:** Cuối tuần có `NDR = 6,88%` (`FR = 82,31%`) xấu hơn rõ rệt ngày thường (`NDR = 5,50%`, `FR = 84,04%`). Theo mùa thô, `Mùa khô` có `NDR = 7,38%` (`FR = 81,86%`) cao hơn `Mùa mưa` (`NDR = 4,86%`, `FR = 84,72%`) — xem giải thích biến nhiễu ở Mục (4).

![Bản đồ nhiệt NDR, RCR và xu hướng 24 tháng TP.HCM](charts/step5/01_q1_heatmaps_and_trend.png)

### (3) Mức độ chắc chắn
**Rất cao.** Kích thước mẫu vượt 2,05 triệu yêu cầu trên đầy đủ 24 tháng; mọi xếp hạng khu vực đều được hậu kiểm bằng 95% Wilson CI (khoảng tin cậy hẹp `±0,2–0,4` đ%), Empirical Bayes (`m = 500`) và mô hình Logistic kiểm soát đa biến.

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Bẫy tương quan giả "Mùa khô thiếu xe hơn Mùa mưa":** Nếu nhìn số liệu gộp theo mùa (`Mùa khô NDR 7,38%` vs `Mùa mưa 4,86%`), người phân tích dễ kết luận sai rằng trời mưa không làm thiếu xe. Thực tế, **Tết Nguyên đán (`02/2024` và `01/2025`) rơi trọn vào Mùa khô**, gây ra cú sốc thiếu tài xế cục bộ cực lớn (`NDR` lên tới `20,52%` và `11,90%`) kéo vọt trung bình cả Mùa khô. Khi so sánh ghép cặp cùng `khu vực × giờ × thứ × tháng` ở Q5, tác động thực của mưa là làm **tăng `NDR` thêm `+2,28` đ%**.
- **Giới hạn mẫu 20% & ẩn cầu (Unobserved Demand):** Dữ liệu `trip_requests` chỉ ghi nhận các phiên khách đã bấm đặt xe (mẫu 20%), không đo được lượng khách *mở app thấy ETA quá cao/giá surge quá đắt rồi đóng app ngay không bấm đặt* (session bounce). Do đó, cầu thất thoát thực tế tại vùng ven và giờ cao điểm có thể lớn hơn số đo trên.

---

## Q2. ĐỘNG LỰC DỰ BÁO CẦU & KHẢ NĂNG LẬP KẾ HOẠCH ĐIỀU PHỐI

### (1) Kết luận trực diện
Nhu cầu đặt xe theo ô `khu vực × ngày × khung 3 giờ` tại TP.HCM **hoàn toàn dự báo được ở độ chính xác đủ dùng cho lập kế hoạch ca làm việc 7 ngày tới**: mô hình **LightGBM (`lgb_l1_d6`)** đạt **`WAPE = 20,67%`** trên tập kiểm tra độc lập Quý 4/2025 — vượt xa ngưỡng nghiệm thu `≤ 25%`, cải thiện **+27,96%** so với Baseline 1 (cùng khung tuần trước, `28,69%`) và **+9,76%** so với Baseline 2 (trung bình 4 tuần, `22,90%`). Trong đó, **nhóm Độ trễ (`Lags`)** đóng góp **93,18%** tổng Gain (quyết định nền cầu thường nhật), nhưng **Thời tiết** và **Sự kiện lớn** đóng vai trò "van điều áp" sống còn: bổ sung biến Sự kiện giúp giảm ngay **`-7,60` đ% WAPE** tại các ô có sự kiện (`32,29% → 24,68%`).

### (2) Bằng chứng định lượng & Trực quan

**Bảng 2.1: So sánh hiệu năng mô hình và phân rã đóng góp đặc trưng trên tập khóa Quý 4/2025 (`n = 22.080` ô)**

| Mô hình / Bước Ablation | WAPE Q4/2025 (%) | MAE (yêu cầu/ô 3h) | Cải thiện vs Baseline 1 | WAPE ô Mưa to (%) | WAPE ô Sự kiện (%) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Baseline 1: Cùng khung tuần trước | 28,69% | 3,593 | 0,00% | — | — |
| Baseline 2: Trung bình 4 tuần cùng khung | 22,90% | 2,868 | +20,18% | — | — |
| ML 1: Poisson GLM (tuyến tính) | 23,95% | 3,000 | +16,52% | — | — |
| ML 2: HistGradientBoosting (Poisson) | 20,75% | 2,600 | +27,66% | — | — |
| **ML 3: LightGBM (`lgb_l1_d6`) — Đầy đủ** | **20,67%** | **2,589** | **+27,96%** | **18,69%** | **24,68%** |
| *Ablation 1: Chỉ Độ trễ (16 biến)* | *21,20%* | — | — | *20,07%* | *33,40%* |
| *Ablation 2: + Lịch & Khu vực (30 biến)* | *20,78%* | — | — | *19,88%* | *32,87%* |
| *Ablation 3: + Thời tiết (35 biến)* | *20,69%* | — | — | *18,54%* | *32,29%* |

- **Phân bổ Feature Importance (LightGBM Total Gain):** Độ trễ (`Lags`) = **93,18%**; Lịch, Lễ/Tết & Khu vực = **6,35%**; Thời tiết = **0,43%**; Sự kiện lớn = **0,05%** (tỷ trọng Gain toàn cục thấp do sự kiện chỉ xuất hiện <0,2% tổng số ô, nhưng giá trị biên trên đúng các ô có sự kiện cực lớn — xem Ablation).
- **Phân hóa sai số theo loại khu vực (Q4/2025):** Trung tâm đạt **`WAPE = 14,60%`** (rất sắc nét để điều phối chính xác), Nội thành **`23,74%`**, trong khi Ven ngoại thành lên tới **`40,18%`** do cỡ mẫu bình quân mỗi ô 3 giờ nhỏ (`~3,6` yêu cầu mẫu 20%, nhiễu Poisson cao).

![Hiệu năng dự báo cầu và Ablation Study trên Quý 4/2025](charts/step4/01_q2_forecast_comparison_and_ablation.png)

### (3) Mức độ chắc chắn
**Cao** đối với khu vực Trung tâm & Nội thành (chiếm **94,31%** tổng cầu) và khung giờ hành chính/cao điểm. **Trung bình** đối với Ven ngoại thành và các khung đêm muộn (00h–06h) do biến động tỷ đối trên mẫu số nhỏ.

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Giả định "Dự báo thời tiết hoàn hảo" (Perfect Weather Foresight):** Mô hình Q2 dùng lượng mưa thực đo `rain_mm` của tập Test Q4/2025. Trong vận hành thực tế tại TP.HCM (mưa giông cục bộ khó dự báo chính xác theo từng quận trước 7 ngày), sai số thực tế khi thay bằng dự báo thời tiết có thể tăng thêm khoảng `0,5–1,5` đ% WAPE trên các ô mưa to. Do đó, điều phối phải tách rõ **lịch trực tuần (dựa trên Lịch + Lags + Sự kiện)** và **cảnh báo mưa thời gian thực (T-2 giờ)**.
- **Dữ liệu thiếu cầu bị ẩn & nhiễu lấy mẫu 20%:** Vì tập train là mẫu 20%, biến thiên ngẫu nhiên Poisson tại các ô vùng ven lớn gấp $\sqrt{5} \approx 2,24$ lần dữ liệu 100%, khiến WAPE vùng ven bị thổi phồng kỹ thuật so với vận hành thực trên 100% đơn hàng.

---

## Q3. KIỂM ĐỊNH 7 NHẬN ĐỊNH NỘI BỘ (MỤC 3 ĐỀ BÀI)

### (1) Kết luận trực diện
Trong 7 nhận định của các trưởng bộ phận tại Mục 3, kiểm định định lượng cho thấy **6 nhận định (3.1 đến 3.6) BỊ BÁC BỎ** (trong đó 2 nhận định có vế phụ định tính cần ghi nhận *Chưa đủ dữ liệu* để không kết luận vượt phạm vi), và **1 nhận định (3.7 của Giám đốc Vận hành) ĐƯỢC ỦNG HỘ CÓ ĐIỀU KIỆN**.

### (2) Bằng chứng định lượng & Bảng phán quyết chi tiết

**Bảng 3.1: Tổng hợp kiểm định 7 nhận định Mục 3**

| Mã & Bộ phận | Nhận định gốc | Phán quyết | Phép kiểm định & Bằng chứng định lượng | Lưu ý phạm vi / Vế phụ |
| :--- | :--- | :---: | :--- | :--- |
| **3.1 – Điều phối** | *"Mưa ở đâu cũng làm thiếu xe như nhau, không làm gì được."* | **BỊ BÁC BỎ** | Chi-square `zone × NDR` trong giờ mưa: $\chi^2 = 665,26, p = 1,74 \times 10^{-121}$. 5 khu trũng (`Z21, Z11, Z29, Z09, Z19`) có $\Delta\text{NDR} = +7,21$ đ% vs 25 khu khác $+1,60$ đ% (Mann-Whitney $U = 125,0, p = 0,00028$). | Vế *"không làm gì được"* chưa thể kiểm chứng trực tiếp từ dữ liệu quan sát → **Chưa đủ dữ liệu thực nghiệm** (cần A/B thưởng mưa cục bộ ở Q8). |
| **3.2 – Giá (Pricing)** | *"Khách hủy chủ yếu vì chờ lâu, không quan tâm giá."* | **BỊ BÁC BỎ** | TreeSHAP (`Q4`): `surge_multiplier` đóng góp **19,52%** tổng sức mạnh giải thích (đứng thứ 2 sau `ETA = 65,44%`). PDP xác định ngưỡng gãy `Surge > 1,5x` làm xác suất hủy vọt **+7,83 đ%** (`8,57% → 16,39%`). Logistic đa biến: `OR(+0,5x Surge) = 2,086`. Bảng chéo kiểm chứng độc lập khẳng định trong **mọi** nhóm ETA, Surge cao đều làm tăng tỷ lệ hủy. | Đúng là ETA có tác động lớn hơn (~3,3 lần Surge theo SHAP), nhưng kết luận khách *"không quan tâm giá"* là sai hoàn toàn. |
| **3.3 – Phát triển tài xế** | *"Tài xế mới nghỉ chủ yếu vì không quen nghề, thu nhập 2 tuần đầu không liên quan."* | **BỊ BÁC BỎ** | Cox PH đa biến Landmark ≥15 ngày (`n = 5.175`, kiểm soát `service_type`, `home_zone`, `online_hours`, `policy_cut`): mỗi **+10.000 đ/giờ** thu nhập `geph_w1_2` giảm nguy cơ rời bỏ **-7,95%** (`HR = 0,921, p = 5,48 \times 10^{-12}`). KM phân tầng dịch vụ: `Q4` sống sót ngày 90 đạt **86,15%** vs `Q1` **57,62%** (Log-rank $p = 9,41 \times 10^{-42}$). | Vế *"không quen nghề"* không có dữ liệu khảo sát phỏng vấn thoát (exit survey) → **Chưa đủ dữ liệu** để bác bỏ hay xác nhận yếu tố kỹ năng/tâm lý. |
| **3.4 – CSKH** | *"Tài xế hủy chuyến mang tính ngẫu nhiên, không có quy luật."* | **BỊ BÁC BỎ** | `DCR_matched = 4,00%` biến thiên có hệ thống rõ rệt: theo quãng đường (`≤3km: 4,64%` vs `>12km: 3,79%`, $\chi^2, p = 5,71 \times 10^{-120}$), theo ETA đón (`≤4p: 3,86%` vs `7–10p: 4,62%`, $p = 2,26 \times 10^{-53}$), theo khu vực (`Ven ngoại thành 4,36%` vs `Trung tâm 3,91%`, $p = 6,11 \times 10^{-13}$), và tập trung mạnh ở nhóm tài xế cá biệt: **Top 10% tài xế hủy nhiều nhất gây ra 27,25% tổng số cuốc tài xế hủy** (`P10 = 2,13%`, `P50 = 3,94%`, `P90 = 6,10%`). | Riêng yếu tố **trời mưa** không làm tăng mạnh `DCR` (`4,08%` vs `3,99%`, $p = 0,132$); và thiếu cột `cancel_reason` nên chưa tách được hủy do khách sai vị trí vs tài xế "kén cuốc ngắn". |
| **3.5 – Mở rộng thị trường** | *"Khu ven ngoại thành ít khách nên tỷ lệ hủy cao không quan trọng."* | **BỊ BÁC BỎ** | Tuy chỉ chiếm **5,69%** tổng yêu cầu, 6 khu ven ngoại thành gánh tới **10,18%** tổng yêu cầu thất thoát của toàn TP.HCM (`34.331` đơn mẫu 20% = `~171.655` đơn thực 2 năm), `RCR_matched = 20,35%`, `FR = 70,58%`, và là phân khúc **tăng trưởng cầu nhanh nhất TP.HCM (+7,27% YoY)** so với Trung tâm (`+6,78%`) và Nội thành (`+6,24%`). | Bỏ mặc vùng ven đồng nghĩa tự đánh mất động cơ tăng trưởng nhanh nhất vào tay đối thủ (Grab/Xanh SM) và phá hủy giữ chân tài xế mới sống ở vùng ven (`S90 = 59,56%`). |
| **3.6 – Sự kiện** | *"Sự kiện lớn quá thất thường, không dự đoán được."* | **BỊ BÁC BỎ** | 100% trong `158` sự kiện (`events.csv`) là lễ hội/concert/thể thao/hội chợ **có lịch công bố trước** tại 6 địa điểm cố định (`Z01, Z05, Z10, Z13, Z18, Z21`). Đưa lịch sự kiện vào LightGBM Q2 giảm WAPE tại các ô sự kiện từ **32,29% → 24,68%** (`-7,60` đ%) và giảm WAPE khung tan sự kiện **-34,1%** (`45,98% → 30,28%`). | Ngoại lệ: các sự cố giao thông/tụ tập tự phát không có trong lịch vẫn cần cảnh báo thời gian thực. |
| **3.7 – Giám đốc Vận hành** | *"Cần hệ thống cho biết ngày mai giờ nào, khu nào cần bổ sung bao nhiêu tài xế."* | **ĐƯỢC ỦNG HỘ (CÓ ĐIỀU KIỆN)** | LightGBM Q2 đạt `WAPE = 20,67%` toàn thành phố và **`14,60%` tại Trung tâm**, xuất tự động bảng điều phối 7 ngày (`driver_dispatch_plan_7d.csv`, 1.680 ô `khu × khung 3h`). | **Điều kiện bắt buộc:** Chỉ dùng làm kế hoạch nền kèm dải bất định (P10–P90), phải cộng thêm lớp kích hoạt mưa cục bộ (T-2h) và lịch tan sự kiện; không dùng điểm dự báo đơn lẻ cho khu ven (`WAPE 40,18%`). |

### (3) Mức độ chắc chắn
**Rất cao** cho 6 phán quyết bác bỏ (`p < 10^{-12}` đến `p < 10^{-120}`) và phán quyết ủng hộ có điều kiện 3.7. Mọi vế phụ thiếu dữ liệu (định tính/thực nghiệm) đã được gắn nhãn riêng rõ ràng.

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Phân biệt ý nghĩa thống kê vs ý nghĩa kinh doanh trên mẫu lớn (`n > 2 triệu`):** Với cỡ mẫu triệu dòng, chênh lệch rất nhỏ cũng có thể ra `p < 0,001` (như `DCR` theo khu vực `3,91%` vs `4,36%`, chênh `0,45` đ%). Vì vậy, báo cáo luôn đánh giá **độ lớn hiệu ứng (effect size)**: ở 3.4, bằng chứng mang tính hành động lớn nhất không phải chênh lệch `0,45` đ% theo vùng mà là sự tập trung **27,25% tổng hủy nằm ở Top 10% tài xế** và tỷ lệ hủy cao hơn hẳn ở cuốc ngắn `≤3km` (`4,64%`) và `ETA 7–10p` (`4,62%`).

---

## Q4. NGUYÊN NHÂN KHÁCH HỦY & NGƯỠNG GÃY ETA – HỆ SỐ GIÁ (SURGE)

### (1) Kết luận trực diện
**Thời gian đón dự kiến (`pickup_eta_min`) là nguyên nhân số 1** dẫn tới khách hủy (chiếm **65,44%** tầm quan trọng TreeSHAP), nhưng **hệ số giá (`surge_multiplier`) là nguyên nhân độc lập lớn thứ 2 (19,52%)** và không thể bị bỏ qua. Hai **ngưỡng gãy hành vi (breakpoints)** sắc nét được phát hiện từ Partial Dependence Plot (PDP): khách bắt đầu hủy dốc đứng ngay khi **`pickup_eta_min > 8,0 phút`** (xác suất hủy nhảy **`+9,93 đ%`** chỉ trong 1 phút, từ `9,19%` lên `19,12%`) và khi **`surge_multiplier > 1,5x`** (nhảy **`+7,83 đ%`**, từ `8,57%` lên `16,39%`). Phân tích đa biến & bảng chéo độc lập bác bỏ cả hai cực đoan: không thể kết luận *"giá cao làm khách hủy +17,3 đ%"* từ tương quan đơn biến (vì ~43% mức chênh đó thực chất do ETA tăng đồng thời), nhưng cũng bác bỏ quan điểm *"khách không quan tâm giá"*.

### (2) Bằng chứng định lượng & Trực quan

- **Hiệu năng mô hình phân loại sạch rò rỉ (Test Q4/2025, chỉ dùng biến tại thời điểm bấm đặt xe):**
  - **LightGBM Classifier:** `ROC-AUC = 0,6388` (Val `0,6452`), `Brier Score = 0,05947`, `PR-AUC = 0,1627`.
  - **Logistic Regression:** `ROC-AUC = 0,6377`, `OR(ETA +1 phút) = 1,2366`, `OR(Surge +0,5x) = 2,0861`.
  - *(Minh bạch ngưỡng AUC 0,70 — xem BG4: Kiểm chứng Bayes Oracle trên dữ liệu cho thấy trần AUC lý thuyết của mọi biến tại thời điểm đặt xe là `0,6476`; LightGBM đạt **99,6% hiệu suất trần**, chứng minh phần dư còn lại là hành vi ngẫu nhiên nội sinh không quan sát được của khách hàng chứ không phải mô hình kém.)*
- **Chứng minh biến nhiễu (Confounding) giữa ETA và Surge:**
  - Hệ số tương quan `Pearson r(ETA, Surge) = +0,1801` (2 năm; `+0,1327` trên Q4/2025). Tại các đơn `Surge = 1,0x`, ETA trung bình chỉ **`4,24 phút`** (`RCR = 6,33%`); còn tại `Surge ≥ 1,5x`, ETA trung bình vọt lên **`7,05 phút`** (`RCR = 23,64%`).
  - Hiệu ứng thô (naive) là `+17,31 đ%`, nhưng khi cố định ETA qua PDP, hiệu ứng thuần của Surge chỉ còn **`+9,86 đ%`** — tức **~43% mức chênh đơn biến bị "thổi phồng" bởi biến nhiễu ETA**.
- **Bảng chéo kiểm chứng độc lập (Cross-tab trên tập Test Q4/2025):** Trong cùng một nhóm ETA hẹp (ví dụ `ETA 4–6 phút` hoặc `6–8 phút`), khi Surge tăng từ `1,0x → 1,2x–1,5x → >1,5x`, tỷ lệ khách hủy vẫn tăng đơn điệu rõ rệt ở mọi nhóm ETA (chi tiết đầy đủ tại [`cancellation_crosstab_eta_surge.csv`](../data/processed/cancellation_crosstab_eta_surge.csv)).

![SHAP, PDP ngưỡng gãy ETA & Surge và Bảng chéo kiểm chứng độc lập](charts/step4/04_q4_shap_and_pdp_breakpoints.png)

### (3) Mức độ chắc chắn
**Rất cao** về vị trí 2 ngưỡng gãy (`ETA > 8,0 phút` và `Surge > 1,5x`) và sự tồn tại độc lập của cả hai tác động (nhất quán giữa TreeSHAP, PDP, Logistic OR và Bảng chéo phân tầng).

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Loại trừ tuyệt đối rò rỉ hậu kỳ:** Mô hình loại bỏ 100% các biến chỉ xuất hiện sau khi đặt xe (`actual_pickup_min`, `trip_rating`, `fare_actual`, `is_completed`).
- **Tương quan quan sát vs nhân quả thử nghiệm:** Dù đã tách nhiễu ETA qua PDP và bảng chéo, biến ẩn *"mức độ vội/khẩn cấp của khách"* hoặc *"tài xế đứng yên không di chuyển sau khi nhận cuốc"* chưa có trong dữ liệu GPS từng giây. Do đó, khuyến nghị trần mềm `Surge ≤ 1,5x` và cảnh báo `ETA > 8 phút` ở Q8 cần được xác nhận bằng **thử nghiệm A/B giá (pricing experiment)** trước khi áp dụng toàn thành phố.

---

## Q5. TÁC ĐỘNG CỦA MƯA & ĐỐI CHIẾU BẢN ĐỒ ĐIỂM NGẬP TP.HCM

### (1) Kết luận trực diện
Trời mưa tạo ra **cú sốc bất đối xứng Cung – Cầu**: khi so sánh ghép cặp trên **15.141 tầng đồng nhất** (`khu vực × giờ × thứ × tháng`), trời mưa đẩy **Cầu tăng +11,91%** (đặc biệt cầu ô tô `beCar` theo giờ tăng vọt **+62,52%**, `beBike` **+43,13%** trên nền tổng), trong khi **Cung tài xế gần như đứng yên (+1,32%)** — thậm chí sụt giảm âm tại giờ `20h` (**-0,66%**) và Nhà Bè (**-0,15%**). Hệ quả là tỷ lệ *Không có tài xế* toàn thành phố tăng từ **5,03% → 7,31% (+2,28 đ%)**, tập trung nặng nhất vào **khung tan tầm 16h–20h** (`17h: +3,55 đ%`, `18h: +3,36 đ%`, `20h: +3,30 đ%`). Quan trọng nhất, cú sốc mưa **phân hóa cực đoan theo địa hình ngập**: chỉ riêng **5 khu vực trũng thấp ven sông/kênh (`Z21, Z11, Z29, Z09, Z19`)** chịu mức tăng `ΔNDR` trung bình **+7,21 đ%** — gấp **4,5 lần** 25 khu vực còn lại (**+1,60 đ%**, $p = 0,00028$).

### (2) Bằng chứng định lượng & Trực quan

**Bảng 5.1: Top 5 khu vực chịu sốc mưa mạnh nhất vs. 25 khu vực còn lại & Đối chiếu bản đồ ngập ngoài (`ext_flood_zones_hcmc.csv`)**

| Thứ hạng | Mã & Tên khu vực | Quận/Huyện | Loại khu vực | Thuộc 10 quận ngập chuẩn? | Δ Cầu khi mưa | Δ Cung khi mưa | NDR khô (%) | NDR mưa (%) | ΔNDR (đ%) |
| :---: | :--- | :--- | :--- | :---: | ---: | ---: | ---: | ---: | ---: |
| 1 | **`Z21` – Thủ Đức – Thảo Điền** | Thủ Đức | Nội thành | **Có** (Mưa + Triều) | +14,05% | +1,68% | 4,84% | 12,60% | **+7,76 đ%** |
| 2 | **`Z11` – Bình Thạnh – Nam** | Bình Thạnh | Nội thành | **Có** (Mưa + Triều) | +12,15% | +0,86% | 5,18% | 12,77% | **+7,59 đ%** |
| 3 | **`Z29` – Nhà Bè** | Nhà Bè | Ven ngoại thành | **Có** (Triều cường) | +15,86% | **-0,15%** | 5,56% | 13,13% | **+7,57 đ%** |
| 4 | **`Z09` – Quận 8** | Quận 8 | Nội thành | Không (ngoài top 10 quận, nhưng sát kênh Đôi/Tẻ) | +9,11% | +1,20% | 5,12% | 11,98% | **+6,87 đ%** |
| 5 | **`Z19` – Quận 7 – Tân Thuận** | Quận 7 | Nội thành | **Có** (Mưa + Triều) | +12,13% | +2,26% | 4,92% | 11,19% | **+6,28 đ%** |
| — | *Trung bình 5 khu trũng trên* | — | — | *4/5 khớp trực tiếp* | — | — | — | — | **+7,21 đ%** |
| — | *Trung bình 25 khu vực còn lại* | — | — | *Top 6 (`Z28`) chỉ +2,16 đ%* | — | — | — | — | **+1,60 đ%** |

- **Đối chiếu trực tiếp bản đồ điểm ngập TP.HCM** ([VietNamNet – Sở Xây dựng 34 rốn ngập](https://vietnamnet.vn/so-xay-dung-tphcm-diem-danh-34-ron-ngap-2529419.html); [VnExpress – 269 điểm ngập](https://vnexpress.net/tra-cuu-269-diem-ngap-thuong-xuyen-cua-tp-hcm-5127780.html); [SmartRealtors – Công văn 2827/SXD-HTKT](https://smartrealtors.vn/cap-nhat-ban-do-ngap-nuoc-thanh-pho-2020/)):
  - **4/5 khu vực sốc mưa nặng nhất** (`Z21` Thảo Điền – đường Quốc Hương/Nguyễn Văn Hưởng; `Z11` Bình Thạnh Nam – Nguyễn Hữu Cảnh/Ung Văn Khiêm; `Z29` Nhà Bè – Huỳnh Tấn Phát/Lê Văn Lương; `Z19` Quận 7 Tân Thuận – Huỳnh Tấn Phát/Trần Xuân Soạn) **trùng khớp 100%** với các rốn ngập kết hợp mưa + triều cường kinh điển của TP.HCM trong `ext_flood_zones_hcmc.csv`. Khu vực thứ 5 (`Z09` Quận 8 – lưu vực kênh Đôi/kênh Tẻ) cũng là địa bàn trũng thấp thường xuyên ngập triều.
  - **Kiểm định thống kê minh bạch 2 cấp độ:**
    1. *Cấp 10 quận rộng (18 khu ngập vs 12 khu không ngập theo quận hành chính):* Trung bình $\Delta\text{NDR}$ lần lượt là `+2,81 đ%` vs `+2,13 đ%`, nhưng Mann-Whitney $U = 102,0, p = 0,608$ (Welch $t$-test $p = 0,366$) **không có ý nghĩa thống kê** vì một quận rộng như Thủ Đức/Gò Vấp/Tân Bình có cả tiểu vùng cao (`Z17` Gò Vấp Tây chỉ `+0,82 đ%`, `Z14` Bảy Hiền `+1,23 đ%`) lẫn tiểu vùng trũng (`Z21` Thảo Điền `+7,76 đ%`).
    2. *Cấp tiểu vùng trũng (5 khu trũng vs 25 khu còn lại):* Tách biệt tuyệt đối (`+7,21 đ%` vs `+1,60 đ%`), **Mann-Whitney $U = 125,0$, một phía $p = 0,00028$**; kiểm định Chi-square tính không đồng nhất `NDR` khi mưa giữa 30 khu vực cho $\chi^2 = 665,26, p = 1,74 \times 10^{-121}$.
  - *Lưu ý kiểm định Wilcoxon trên 15.141 tầng không trọng số:* $p = 0,187$ do phần lớn các tầng giờ thấp điểm/đêm có số cuốc `no_driver = 0` ở cả giờ khô lẫn giờ mưa; tác động thực sự tập trung mạnh vào khung giờ vàng 16h–20h và 5 tiểu vùng trũng.

![Top 15 khu vực sốc mưa theo bản đồ ngập và cơ chế cung cầu theo giờ 06h-23h](charts/step5/02_q5_rain_supply_demand_flood.png)

### (3) Mức độ chắc chắn
**Rất cao** về tính không đồng nhất theo tiểu vùng và nhận diện 5 "rốn sốc mưa" (`Z21, Z11, Z29, Z09, Z19`). Khuyến nghị điều phối thưởng mưa **phải khoanh vùng theo mã `zone_id` (tiểu vùng ngập), tuyệt đối không phát thưởng dàn trải theo cấp Quận hành chính**.

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Độ phân giải trạm thời tiết:** Dữ liệu `weather_hourly.csv` chỉ đo theo **5 cụm vùng thời tiết** (không phải từng điểm `zone_id`), và **không có dữ liệu mực nước triều cường theo giờ** (nhiều đợt ngập ở Nhà Bè/Quận 7/Thảo Điền xảy ra ngay cả khi mưa nhẹ nhưng trùng đỉnh triều rằm/mùng 1 âm lịch).
- **Tránh bẫy tương quan giờ cao điểm chiều:** Vì mưa TP.HCM thường rơi lúc 15h–19h (trùng giờ tan tầm), so sánh thô `giờ mưa vs giờ khô` sẽ bị nhiễu nặng. Thiết kế **ghép cặp trong cùng `(zone_id, hour, day_of_week, month)`** ở trên đã loại bỏ hoàn toàn nhiễu khung giờ và mùa vụ này.

---

## Q6. RỜI BỎ CỦA TÀI XẾ MỚI — PHÂN TÍCH SỐNG SÓT (KAPLAN-MEIER, COX PH & CHÍNH SÁCH THƯỞNG)

### (1) Kết luận trực diện
Trong **5.389 tài xế mới gia nhập giai đoạn 2024–2025 đã kích hoạt** (11 tài xế chưa từng có ca), tỷ lệ còn hoạt động theo đường cong Kaplan-Meier giảm xuống **92,77%** (ngày 30), **81,08%** (ngày 60), **73,45%** (ngày 90) và **68,77%** (ngày 180). Dữ liệu phát hiện **3 yếu tố quyết định lớn nhất đến rủi ro rời bỏ** (đã kiểm soát đa biến qua Cox PH, `Concordance = 0,6605`):
1. **Cú sốc cắt giảm chính sách thưởng tháng 4–5/2025:** Tiền thưởng trung bình/ca giảm đột ngột **~46–49%** (từ ~`15.500 đ/ca` giai đoạn `T3/2024–T3/2025` xuống ~`8.300 đ/ca` từ `T5/2025`), đi kèm mức sụt giảm **-12,76 đ%** tỷ lệ sống sót ngày 90 của các lứa tài xế mới (`79,03% → 66,27%`, Log-rank 120 ngày $p = 5,72 \times 10^{-22}$).
2. **Thu nhập/giờ 2 tuần đầu (`geph_w1_2`) và tỷ trọng thưởng:** Sau khi giải quyết **Nghịch lý Simpson** do loại xe (`beCar` có hazard rời bỏ gấp **2,86 lần** `beBike`), nhóm tài xế có thu nhập 2 tuần đầu cao nhất (`Q4`) đạt tỷ lệ sống sót ngày 90 tới **86,15%**, cao hơn **+28,53 đ%** so với nhóm thấp nhất (`Q1`: **57,62%**, Log-rank $p = 9,41 \times 10^{-42}$). Mỗi `+10.000 đ/giờ` `geph_w1_2` giảm hazard rời bỏ **-7,95%** (`HR = 0,921, p = 5,48 \times 10^{-12}`), và mỗi `+10 đ%` tỷ trọng thưởng giảm thêm **-8,28%** (`HR = 0,917, p = 0,0022`).
3. **Khu vực nhà ở vùng ven ngoại thành:** Tài xế mới sống ở `Ven ngoại thành` chỉ còn **59,56%** ở ngày 90 — thấp hơn **-21,66 đ%** so với `Trung tâm` (**81,22%**, Log-rank $p = 6,24 \times 10^{-20}$; Cox `HR = 1,399, p = 1,99 \times 10^{-7}$).

### (2) Bằng chứng định lượng & Trực quan

**Bảng 6.1: So sánh Kaplan-Meier sống sót tài xế mới — Làm rõ Nghịch lý Simpson (`beBike` vs `beCar`)**

| Phân nhóm tài xế mới (Landmark ≥ 15 ngày, `n = 5.175`) | Số tài xế | Tỷ lệ `beCar` | Thu nhập/giờ TV (VNĐ/h) | Sống sót 30d | Sống sót 60d | Sống sót 90d | Sống sót 180d |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **A. Chưa phân tầng dịch vụ (Bẫy Simpson — $p_{\text{Q1 vs Q4}} = 0,544$)** | | | | | | | |
| — Q1 (Thấp nhất thô) | 1.294 | 4,25% | 38.059 | 92,04% | 76,33% | 65,24% | 61,41% |
| — Q4 (Cao nhất thô — *bị nhiễu 86,7% `beCar`!*) | 1.294 | **86,71%** | 108.009 | 90,94% | 74,48% | **64,43%** | 60,55% |
| **B. Đã phân tầng trong từng dịch vụ (Log-rank $p = 9,41 \times 10^{-42}$)** | | | | | | | |
| — **Q1 (Thấp nhất)** | 1.295 | 29,42% | 38.070 | 90,00% | 71,33% | **57,62%** | 53,84% |
| — **Q2** | 1.293 | 29,39% | 49.081 | 93,36% | 80,39% | **72,68%** | 69,11% |
| — **Q3** | 1.293 | 29,39% | 59.404 | 96,00% | 85,75% | **79,60%** | 74,05% |
| — **Q4 (Cao nhất)** | 1.294 | 29,37% | 76.195 | 97,13% | 90,82% | **86,15%** | 80,27% |
| *Kiểm chứng riêng `beBike` ($p = 2,72 \times 10^{-42}$): Q1 vs Q4* | 914 vs 914 | 0% | 34.727 vs 70.617 | — | — | **61,49% vs 91,46%** | — |
| *Kiểm chứng riêng `beCar` ($p = 1,79 \times 10^{-9}$): Q1 vs Q4* | 381 vs 380 | 100% | 66.100 vs 140.518 | — | — | **48,20% vs 73,51%** | — |

**Bảng 6.2: Kết quả Hồi quy Cox Proportional Hazards đa biến (Landmark ≥ 15 ngày, `Concordance = 0,6605`) & Điểm gãy chính sách thưởng**

| Biến giải thích trong mô hình Cox PH | Hazard Ratio (`HR`) | 95% CI | p-value | Diễn giải vận hành |
| :--- | :---: | :---: | :---: | :--- |
| `geph_10k` (Mỗi +10.000 VNĐ/giờ 2 tuần đầu) | **0,921** | `[0,899 – 0,942]` | **$5,48 \times 10^{-12}$** | Tăng thu nhập giờ giúp giảm mạnh nguy cơ rời bỏ (-7,95%/10k). |
| `incentive_share_10pct` (Mỗi +10 đ% tỷ trọng thưởng) | **0,917** | `[0,868 – 0,969]` | **0,0022** | Thưởng đóng vai trò "đệm tâm lý & thu nhập" giữ chân tài xế mới. |
| `is_becar` (`beCar` so với `beBike`) | **2,863** | `[2,479 – 3,305]` | **$1,22 \times 10^{-46}$** | Tài xế ô tô có áp lực khấu hao/thuê xe & cạnh tranh đa app gấp 2,86×. |
| `is_ven` (Nhà ở `Ven ngoại thành` vs `Nội thành`) | **1,399** | `[1,233 – 1,587]` | **$1,99 \times 10^{-7}$** | Chi phí chạy rỗng vào trung tâm đẩy nguy cơ nghỉ tăng +39,9%. |
| `is_post_cut` (Gia nhập từ `T5/2025` sau khi đã kiểm soát `geph` & `incentive_share`) | 1,053 | `[0,883 – 1,256]` | 0,566 | **Cực kỳ quan trọng:** Sau khi đưa `geph_w1_2` & `incentive_share` vào mô hình, `is_post_cut` không còn ý nghĩa thống kê — chứng minh cú sốc rời bỏ T5/2025 **truyền dẫn trực tiếp qua kênh thu nhập & tiền thưởng bị cắt**! |
| `online_hours_w1_2` (Tổng giờ online 2 tuần đầu) | 1,000 | `[0,998 – 1,002]` | 0,930 | Chạy nhiều giờ nhưng thu nhập/giờ thấp không giúp giữ chân. |

- **Đối chiếu chính sách cạnh tranh bên ngoài (`ext_driver_policies.csv`):** Tại TP.HCM, tài xế Be thực nhận trung bình **69,4%** trên cuốc 100.000 đ (cao hơn mức ~64,6% phí linh động của Grab, nhưng thấp hơn đáng kể mức **73–83%** của Xanh SM nhờ miễn/giảm phí và chính sách xe điện) ([Dân Trí](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm); [CafeF](https://cafef.vn/tai-xe-grab-be-xanh-sm-duoc-huong-bao-nhieu-doanh-thu-188260916105557286.chn); [iziGo](https://izigo.vn/grab-be-xanh-sm-lay-bao-nhieu-cua-tai-xe/)). Khi Be đồng loạt cắt ~46–49% thưởng/ca từ T5/2025, khoảng cách thu nhập ròng của tài xế `beCar` và tài xế vùng ven bị nới rộng ngay lập tức, kích hoạt làn sóng rời bỏ sớm.
- **Kiểm định độ nhạy ngưỡng rời bỏ (Sensitivity Check 30d / 45d / 60d):** Tỷ lệ rời bỏ tích lũy tài xế mới lần lượt là **36,86%** (30 ngày), **36,08%** (45 ngày) và **35,24%** (60 ngày) — độ lệch cực nhỏ (`< 1,6` đ%) và chỉ **1,03%** tài xế từng vắng >30 ngày quay lại chạy, chứng tỏ định nghĩa 30 ngày tại BG1 cực kỳ vững chắc.

![Phân tích sống sót Kaplan-Meier theo Thu nhập phân tầng, Cắt thưởng T5/2025 và Khu vực nhà](charts/step5/03_q6_kaplan_meier_survival.png)

### (3) Mức độ chắc chắn
**Rất cao.** Dùng phương pháp chuẩn y sinh/kinh tế lượng (**Kaplan-Meier xử lý right-censoring**, **Landmark ≥ 15 ngày** loại trừ nhân quả ngược, **so sánh cửa sổ đồng đều 120 ngày** loại bỏ lệch thời gian theo dõi, và **Cox PH đa biến**).

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Phát hiện và loại trừ Nghịch lý Simpson (Simpson's Paradox):** Nếu chỉ chia tứ phân vị `geph_w1_2` gộp chung toàn bộ tài xế (`Bảng 6.1A`), nhóm `Q4` trông như nghỉ ngang nhóm `Q1` (`64,43%` vs `65,24%`, $p = 0,544$) — một cái bẫy thống kê kinh điển do `86,71%` nhóm `Q4` là tài xế `beCar` (có doanh thu gộp/giờ cao hơn xe máy nhưng chi phí vận hành/thuê xe cao hơn và tỷ lệ rời bỏ tự nhiên gấp 2,86 lần). Phân tầng theo `service_type` và kiểm soát trong Cox PH đã phơi bày bản chất thật.
- **Giới hạn biến ngoại sinh đối thủ:** Dữ liệu nội bộ không quan sát được tài xế nghỉ Be để chạy độc quyền cho Xanh SM/Grab hay bỏ nghề hẳn; biến `is_post_cut` (T5/2025) cũng có thể đồng biến một phần với chiến dịch tuyển dụng rầm rộ của đối thủ cùng quý. Tuy nhiên, việc `is_post_cut` giảm `HR` về `1,053` ($p = 0,566$) ngay khi kiểm soát `incentive_share_w1_2` và `geph_w1_2` là bằng chứng trung gian (mediation) rất mạnh cho thấy cắt thưởng nội bộ là nguyên nhân trực tiếp.

---

## Q7. SỰ KIỆN LỚN & DIỄN BIẾN CUNG – CẦU DỊP TẾT NGUYÊN ĐÁN (2024–2025)

### (1) Kết luận trực diện
Cả sự kiện lớn lẫn dịp Tết đều tạo ra những cú sốc cung – cầu **hoàn toàn có thể dự báo trước theo lịch**, nhưng hiện đang bị điều phối bị động:
- **Khung tan sự kiện (`end_ts → +2 giờ`, `312` giờ-khu vực trên 158 sự kiện):** Cầu vọt lên **2,07 lần** ngày thường cùng khung (Wilcoxon $p = 3,63 \times 10^{-25}$), trong khi Cung tài xế **đứng yên hoàn toàn (`0,99x`)**, đẩy `NDR` vọt từ **7,30% → 22,46% (+15,16 đ%)**. Nghiêm trọng nhất là **`Z01` Phố đi bộ Nguyễn Huệ (`NDR 36,19%`, cầu `2,48x`)** và **`Z13` SVĐ Quân khu 7 / Sân bay (`NDR 28,57%`, cầu `2,15x`)**.
- **Chu kỳ Tết Nguyên đán (`ext_holidays_2024_2025.csv`):** Đứt gãy cung diễn ra theo **3 pha khác nhau rõ rệt**: **Cận Tết 7 ngày** là pha khủng hoảng nặng nhất (**Cầu tăng +15,84%** trong khi **Cung đã sụt -50,52%**, đẩy `NDR` lên **25,17%** và `FR` tụt còn **62,24%**); **Trong Tết chính thức** Cầu giảm `-43,34%` nhưng Cung sập tới **-80,35%** (`DSR` đạt **3,12**, gấp gần 3 lần ngày thường `1,08`, `NDR = 23,84%`); và **Sau Tết 7 ngày** Cung vẫn hụt **-55,19%** (`NDR = 13,05%`) do tài xế quay lại thành phố chậm hơn khách hàng.

### (2) Bằng chứng định lượng & Trực quan

**Bảng 7.1: Sốc thiếu xe khung tan sự kiện tại 6 địa điểm tổ chức (`events.csv`)**

| Khu vực tổ chức sự kiện | Số giờ tan SK | Hệ số tăng Cầu | NDR ngày thường cùng khung | NDR khung tan sự kiện | Mức tăng ΔNDR |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **`Z01` – Quận 1 – Bến Thành (Phố đi bộ)** | 53 | **2,48×** | 6,78% | **36,19%** | **+29,41 đ%** |
| **`Z13` – Tân Bình – Sân bay (SVĐ QK7)** | 52 | **2,15×** | 7,20% | **28,57%** | **+21,37 đ%** |
| **`Z10` – Quận 11 (Nhà thi đấu Phú Thọ)** | 50 | **2,38×** | 6,17% | **19,80%** | **+13,63 đ%** |
| **`Z21` – Thủ Đức – Thảo Điền** | 63 | **2,33×** | 6,88% | **17,89%** | **+11,01 đ%** |
| **`Z05` – Quận 10** | 44 | **2,36×** | 7,06% | **14,53%** | **+7,47 đ%** |
| **`Z18` – Quận 7 – Phú Mỹ Hưng (SECC)** | 50 | 1,21× | 4,58% | 5,52% | +0,94 đ% |
| **Tổng hợp 6 địa điểm (312 giờ tan SK)** | **312** | **2,07×** | **7,30%** | **22,46%** | **+15,16 đ%** |

**Bảng 7.2: Cân bằng Cung – Cầu qua 4 pha Tết Nguyên đán 2024 & 2025** *(đối chiếu lịch nghỉ chính thức [Thư Viện Pháp Luật – CV 8726/VPCP-KGVX](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-nghi-tet-2025-chinh-thuc-lich-nghi-tet-duong-lich-am-lich-nam-2025-duoc-nghi-bao-nhieu-ngay-210023-176639.html); [Báo Lao Động](https://laodong.vn/xa-hoi/chot-lich-nghi-tet-nguyen-dan-va-cac-ngay-nghi-nam-2025-1430104.ldo))*

| Pha Tết | Số ngày (2 năm) | Cầu TB/ngày (mẫu 20%) | Δ Cầu vs Ngày thường | Cung TB/ngày (giờ tài xế) | Δ Cung vs Ngày thường | FR (%) | NDR (%) | RCR_all (%) | Tỷ số Cầu/Cung (`DSR 100%`) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Cận Tết 7 ngày** | 14 | 3.289,5 | **+15,84%** | 6.488,9 | **-50,52%** | **62,24%** | **25,17%** | 9,48% | 2,53 |
| **Trong Tết (Chính thức)** | 16 | 1.608,9 | -43,34% | 2.576,2 | **-80,35%** | **63,01%** | **23,84%** | 9,95% | **3,12** |
| **Sau Tết 7 ngày** | 14 | 2.063,3 | -27,34% | 5.875,9 | **-55,19%** | 75,28% | **13,05%** | 8,34% | 1,76 |
| **Ngày thường (nền)** | 687 | 2.839,6 | 0,00% | 13.113,4 | 0,00% | 84,47% | 5,08% | 6,67% | 1,08 |

![Sốc thiếu xe khung tan sự kiện tại 6 khu vực và diễn biến Cung-Cầu quanh dịp Tết 2024-2025](charts/step5/04_q7_events_and_tet_balance.png)

### (3) Mức độ chắc chắn
**Rất cao.** Cả hai kỳ Tết 2024 và Tết 2025 đều lặp lại quỹ đạo sụt cung giống hệt nhau (xem `Biểu đồ 04` phải: cung rơi thẳng đứng ngay từ mốc `T-7` trước Mùng 1 và chỉ phục hồi từ `T+7`). Đối với sự kiện, hiệu ứng tan sự kiện có $p = 3,63 \times 10^{-25}$ trên 312 giờ-khu vực.

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Hiệu ứng lan tỏa sang khu vực lân cận (Spillover):** `events.csv` chỉ gắn 1 `zone_id` trung tâm nơi diễn ra sự kiện, chưa đo được lượng khách đi bộ ra khỏi vùng cấm đường (ví dụ từ Phố đi bộ `Z01` sang `Z02` Đa Kao hay `Z07` Quận 4) để đặt xe; do đó nhu cầu thực của sự kiện lớn hơn mức đo trong riêng 1 mã vùng.
- **Lệch lịch dương của Tết:** Tết 2024 rơi vào `02/2024` còn Tết 2025 rơi vào `01/2025` — vì vậy tuyệt đối không so sánh tháng 1/2025 vs tháng 1/2024 theo lịch dương mà phải neo theo ngày âm lịch `T-10 → T+10` quanh Mùng 1 như trên.

---

## Q8. MÔ PHỎNG BỔ SUNG TÀI XẾ (WHAT-IF) & 4 HÀNH ĐỘNG ƯU TIÊN

### (1) Kết luận trực diện
Đường cong Pareto trên 240 ô `khu vực × khung 3 giờ` cho thấy **Top 20% điểm nóng nhất (`48/240` ô) tập trung tới 50,68% tổng số yêu cầu *Không có tài xế* toàn TP.HCM** (`152.695 / 301.308` yêu cầu/năm quy đổi 100%). Mô phỏng What-If chứng minh: chỉ cần tập trung điều phối bổ sung cung có mục tiêu vào đúng Top 20% điểm nóng này, ở **kịch bản Cơ sở (hấp thụ 45% cầu thiếu xe)** Be có thể **giảm `68.713` yêu cầu không có tài xế/năm**, **tăng thêm `+61.007` chuyến hoàn thành/năm** (riêng Q4/2025: `+10.330` chuyến), tạo thêm **`+4,30` tỷ VNĐ GMV**, **`+1,03` tỷ VNĐ doanh thu ròng cho Be** và **lãi đóng góp ròng `+0,42` tỷ VNĐ/năm (`ROI = 1,69x`)** sau khi trừ chi phí thưởng điều phối (`10.000 đ/chuyến`). Kết hợp với 3 hành động trọng điểm về giá/ETA, vùng trũng mưa/sự kiện và gói giữ chân tài xế mới 14 ngày đầu, bài toán thất thoát cung–cầu có thể được kiểm soát với ngân sách hoàn toàn tự cân đối.

### (2) Bằng chứng định lượng, Mô phỏng What-If & 4 Hành động ưu tiên

**Bảng 8.1: Kết quả mô phỏng What-If bổ sung cung tại Top 20% điểm nóng (48/240 ô `zone × 3h`, quy đổi 100%)**

*Giả định minh bạch:* Hệ số quy đổi mẫu 20% `k = 5`; xác suất hoàn thành sau khi có xe `P(Comp | Match) = 88,79%` (thực nghiệm 2 năm); giá cước bình quân `70.565 VNĐ/chuyến`; tỷ lệ doanh thu nền tảng Be tại TP.HCM `take_rate = 23,9%` (từ `ext_driver_policies.csv`, [Dân Trí](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm)). Top 10 ô thiếu xe lớn nhất toàn thành phố rơi trọn vào **6 khu Trung tâm (`Z01–Z06`) khung cao điểm chiều `B6 (18h–21h)`**, sáng `B2 (06h–09h)` và tan tầm sớm `B5 (15h–18h)` (dẫn đầu là `Z01–B6`: `4.850` đơn thiếu xe/năm).

| Kịch bản mô phỏng | Tỷ lệ hấp thụ cầu thiếu xe | Chi phí thưởng giả định/chuyến | Giảm "Không có tài xế" / năm | Chuyến hoàn thành tăng thêm / năm | Riêng Q4/2025 tăng thêm | GMV tăng thêm (tỷ VNĐ/năm) | Doanh thu Be tăng thêm (tỷ/năm) | Chi phí thưởng (tỷ/năm) | Lãi đóng góp ròng (tỷ/năm) | ROI |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| **Thận trọng** | 30% | 12.000 đ | 45.808 | **+40.671** | +6.887 | +2,87 | +0,69 | 0,49 | **+0,20** | **1,41×** |
| **Cơ sở (Base)** | **45%** | **10.000 đ** | **68.713** | **+61.007** | **+10.330** | **+4,30** | **+1,03** | **0,61** | **+0,42** | **1,69×** |
| **Lạc quan** | 60% | 8.500 đ | 91.617 | **+81.342** | +13.773 | +5,74 | +1,37 | 0,69 | **+0,68** | **1,98×** |

![Đường cong Pareto Top 20% điểm nóng và Mô phỏng What-If 3 kịch bản](charts/step5/05_q8_whatif_simulation_and_pareto.png)

**Bảng 8.2: Danh mục 4 Hành động ưu tiên (kèm KPI, ước tính tác động & thiết kế kiểm chứng nhân quả)**

| Ưu tiên | Hành động cụ thể & Đối tượng mục tiêu | Cơ sở bằng chứng | KPI chính & Khoảng tác động dự kiến | Thiết kế kiểm chứng nhân quả (Experiment) |
| :---: | :--- | :--- | :--- | :--- |
| **#1 – Điều phối dự báo & Điểm nóng cao điểm** | Kích hoạt thưởng nhiệm vụ theo ca dựa trên bảng [`driver_dispatch_plan_7d.csv`](../data/processed/driver_dispatch_plan_7d.csv) tập trung **Top 48 ô điểm nóng** (trọng tâm `Z01–Z06` khung `B6/B2/B5`) và **trực chiến T-1h trước giờ tan sự kiện** tại `Z01, Z13, Z10, Z21`. | Q2 (`WAPE Trung tâm 14,60%`), Q7 (`NDR tan SK 22,46%`, `Z01 36,19%`), Q8 (Pareto `50,68%`). | Giảm `NDR` tại 48 ô điểm nóng `1,5–2,5` đ%; tăng **`+40,7k – +81,3k` chuyến hoàn thành/năm**; `ROI 1,41–1,98×`. | **Switchback Experiment** (luân phiên ngày/tuần can thiệp vs đối chứng trên từng nhóm khu vực) để tránh rò rỉ tài xế giữa các quận liền kề. |
| **#2 – Phanh ngưỡng hủy ETA & Trần mềm Surge** | Thiết lập **trần mềm `Surge ≤ 1,5x`** tại khung giờ không mưa/không sự kiện (hoặc kèm voucher hoàn tiền khi vượt `1,5x`) và cơ chế **tự động mở rộng bán kính điều xe / ưu tiên ghép xe gần** khi dự báo `ETA > 7,5 phút` — ưu tiên vùng ven `Z25–Z30` (`RCR_matched = 20,35%`). | Q4 (ngưỡng gãy `ETA > 8p: +9,93 đ%`, `Surge > 1,5x: +7,83 đ%`; `92.868` đơn khách hủy rủi ro cao/năm quy đổi 100%). | Giảm `15–25%` nhóm khách hủy rủi ro cao (`+14k – +23k` chuyến giữ lại/năm), hạ `RCR_matched` vùng ven từ `20,35%` xuống `< 16%`. | **User-level Randomized A/B Test** (50/50 trên nhóm phiên có `Surge > 1,5x` hoặc `ETA > 8p`), đo đồng thời tỷ lệ hủy, chuyển đổi đơn và biên lợi nhuận gộp/chuyến. |
| **#3 – Gói "Đệm thu nhập 14 ngày đầu" & Phục hồi thưởng chọn lọc** | Không khôi phục thưởng tràn lan như trước T4/2025; thay bằng **Gói đảm bảo thu nhập giờ tối thiểu 2 tuần đầu** (nhắm đúng nhóm `Q1` dưới `45k/h` cho `beBike` và dưới `80k/h` cho `beCar`), cộng **phụ cấp di chuyển vùng ven** cho tài xế mới ở `Z25–Z30` và gói **Thưởng giữ chân xuyên Tết (`T-7 → T+7`)**. | Q6 (`S90` tụt `-12,76 đ%` sau cắt thưởng; `Q1 vs Q4` chênh `28,5 đ%`; `beCar HR 2,86×`; `Ven HR 1,40×`), Q7 (Tết sụt cung `-50,5%` đến `-80,4%`). | Kéo `S90` tài xế mới từ `66,27%` về **`74–77%`** (`+8–11 đ%`), giảm chi phí tuyển mới (CAC) và hãm mức sụt cung Cận Tết từ `-50,5%` về `-35%`. | **Cohort-level A/B Test** phân bổ ngẫu nhiên tài xế mới đăng ký theo từng tuần (nhóm có đệm 14 ngày vs đối chứng), theo dõi đường cong sống sót KM đến ngày 90. |
| **#4 – Chế độ "Mưa ngập cục bộ 5 tiểu vùng" & Quản trị Top 10% tài xế hủy** | Tự động bật **Phụ phí/Thưởng vượt mưa theo tiểu vùng (`Z21, Z11, Z29, Z09, Z19`)** khi radar mưa `> 5mm/h` khung `16h–20h` (ưu tiên gọi `beCar` và thưởng tài xế giữ online); đồng thời áp dụng cơ chế cảnh báo/giới hạn nhận cuốc thưởng đối với **Top 10% tài xế gây 27,25% tổng lượng hủy** (nhất là cuốc `≤ 3km`). | Q5 (5 tiểu vùng trũng $\Delta\text{NDR} = +7,21$ đ% gấp 4,5× vùng khác), Q3.4 (`Top 10%` chiếm `27,25%` `DCR`, `≤3km = 4,64%`). | Giảm `ΔNDR` khi mưa tại 5 tiểu vùng từ `+7,21` đ% xuống `< +4,5` đ%; hạ `DCR_matched` toàn hệ thống từ `4,00%` về `< 3,4%`. | **Geo-matched Difference-in-Differences** cho thưởng mưa 5 vùng trũng và **Driver-level Randomized Nudge Test** cho nhóm tài xế hủy cao. |

### (3) Mức độ chắc chắn
**Trung bình – Cao** đối với quy mô cơ hội (`Pareto 50,68%`, tổng bể thất thoát `301.308` đơn/năm); **Trung bình** đối với tỷ lệ hấp thụ (`30–60%`) và độ co giãn cung tài xế theo tiền thưởng (`10.000 đ/chuyến`), do đây là tham số kịch bản giả định cần hiệu chỉnh qua thử nghiệm thực tế.

### (4) Giới hạn dữ liệu & Loại trừ tương quan giả
- **Rủi ro "dịch chuyển cung nội bộ" (Supply Cannibalization):** Nếu thưởng kéo tài xế vào `Z01–Z06` giờ cao điểm nhưng rút tài xế khỏi các quận Nội thành liền kề đang thiếu xe, lợi ích ròng toàn thành phố sẽ thấp hơn mô phỏng từng ô độc lập. Thiết kế **Switchback theo cụm khu vực** và tập trung kích hoạt **giờ online mới** (tài xế bán thời gian bật app thêm giờ) là điều kiện tiên quyết để tránh cannibalization.
- **Không tự động quy đổi tương quan thành nhân quả:** Mọi ước tính ở Bảng 8.1 là **mô phỏng kịch bản có điều kiện (What-If Simulation)** kèm dải bất định 3 mức (Thận trọng / Cơ sở / Lạc quan), không phải cam kết nhân quả tuyệt đối trước khi chạy thử nghiệm A/B và Switchback.

---

## PHỤ LỤC PHƯƠNG PHÁP & KIỂM CHỨNG THỐNG KÊ

### A.1. Tóm tắt các phép kiểm định thống kê đã sử dụng

| Phép kiểm định / Mô hình | Áp dụng tại | Giả định thống kê chính | Mục đích & Kết quả cốt lõi |
| :--- | :---: | :--- | :--- |
| **Wilson Score 95% CI & Empirical Bayes (`m = 500`)** | Q1 | Phân phối nhị thức cho tỷ lệ `NDR/RCR`; co cụm về trung bình toàn TP cho vùng cỡ mẫu nhỏ. | Chống xếp hạng nhiễu theo tỷ lệ thô; xác nhận `Z29` dẫn đầu (`6,79% [6,48–7,16]`). |
| **Chi-square độc lập ($\chi^2$)** | Q1, Q3.4, Q5 | Quan sát độc lập, tần suất kỳ vọng mọi ô $\ge 5$. | Xác nhận khác biệt không gian (`p < 1e-300`), mưa 30 vùng (`p = 1,74e-121`), và quy luật tài xế hủy (`p = 5,71e-120`). |
| **Spearman Rank Correlation ($\rho$)** | Q1 | Quan hệ đơn điệu theo chuỗi thời gian 24 tháng (không đòi hỏi phân phối chuẩn). | Xác nhận xu hướng cải thiện 2 năm (`FR: +0,872`, `NDR: -0,874`, `p < 3e-8`). |
| **Controlled Logistic Regression** | Q1, Q4 | Quan sát độc lập, tuyến tính trên thang log-odds. | Tách hiệu ứng thuần của `zone_type` (`OR Fail Ven = 2,475`) và tách `ETA` (`OR = 1,237`) vs `Surge` (`OR = 2,086`). |
| **Matched Stratified Pairing + Wilcoxon Signed-Rank** | Q5, Q7 | So sánh cặp trong cùng `(zone, hour, dow, month)` loại bỏ nhiễu giờ & mùa. | Đo cú sốc mưa (`ΔNDR = +2,28 đ%`) và sốc tan sự kiện (`2,07×`, $p = 3,63 \times 10^{-25}$). |
| **Mann-Whitney U & Welch's t-test** | Q5 | Kiểm định phi tham số (không đòi hỏi chuẩn) & tham số phương sai khác nhau trên 30 khu vực. | Đối chiếu 18 vs 12 quận rộng ($p = 0,608$) vs 5 tiểu vùng trũng vs 25 vùng khác ($U = 125,0, p = 0,00028$). |
| **Kaplan-Meier + Log-rank Test (Landmark ≥ 15d & 120d aligned)** | Q6 | Xử lý cắt phải (right-censoring); landmark loại bỏ nhân quả ngược; phân tầng loại Simpson's Paradox. | Chứng minh cắt thưởng T5/2025 (`-12,76 đ%`, $p = 5,72 \times 10^{-22}$) và thu nhập 2 tuần đầu phân tầng (`+28,53 đ%`, $p = 9,41 \times 10^{-42}$). |
| **Multivariate Cox Proportional Hazards** | Q6 | Giả định tỷ số nguy cơ tỷ lệ theo thời gian; `penalizer = 0,01` chống đa cộng tuyến nhẹ. | Ước lượng đồng thời `HR(geph_10k) = 0,921`, `HR(incentive) = 0,917`, `HR(beCar) = 2,863`, `HR(Ven) = 1,399` (`C-index = 0,6605`). |

### A.2. Quy trình kiểm chứng và tái lập (Reproducibility)
- Toàn bộ kết quả số học trong báo cáo này được tái lập hoàn toàn bằng lệnh chạy tuần tự: `02_data_cleaning_and_modeling.py` → `03_demand_forecasting.py` → `04_cancellation_model.py` → `05_diagnostic_analysis.py` và đối chiếu tự động 100% qua bộ kiểm thử độc lập `tests/test_step5_diagnostic.py`.

---

## DANH MỤC NGUỒN DỮ LIỆU BÊN NGOÀI

| Nhóm dữ liệu | Tên nguồn & Link | Ngày thu thập | Đánh giá độ tin cậy & Giới hạn |
| :--- | :--- | :---: | :--- |
| **1. Thị trường gọi xe Việt Nam** | [VOV (tổng hợp Mordor Intelligence 2024–Q2/2025)](https://vov.vn/doanh-nghiep/them-mot-bao-cao-cho-thay-xanh-sm-vuot-50-thi-phan-goi-xe-cong-nghe-viet-nam-post1267413.vov) | 2026-12-15 | **Cao** (báo chí chính thống dẫn báo cáo nghiên cứu thị trường quốc tế). Giới hạn: đo theo GMV/doanh thu gọi xe 4 bánh & toàn thị trường, có thể khác tỷ trọng theo số chuyến hoặc người dùng 2 bánh. |
| **1. Thị trường gọi xe Việt Nam** | [Báo Mới / Pháp luật VN (quy mô ~500 triệu USD, Q4/2025)](https://baomoi.com/thi-truong-goi-xe-cong-nghe-quy-4-2025-xanh-sm-chiem-linh-51-5-thi-phan-xe-dien-lan-dau-vuot-mat-xe-xang-c54445850.epi) | 2026-12-15 | **Trung bình – Cao** (tổng hợp số liệu thị trường Q4/2025). Giới hạn: số liệu cấp quốc gia, chưa tách riêng thị phần tại TP.HCM so với Hà Nội. |
| **2. Bản đồ điểm ngập & triều cường TP.HCM** | [VietNamNet (Sở Xây dựng TP.HCM – 34 rốn ngập)](https://vietnamnet.vn/so-xay-dung-tphcm-diem-danh-34-ron-ngap-2529419.html) | 2026-12-15 | **Rất cao** (dẫn trực tiếp danh sách chính thức từ Sở Xây dựng TP.HCM). Giới hạn: danh sách theo tuyến đường trọng điểm, chưa có chuỗi thời gian độ sâu ngập theo từng giờ. |
| **2. Bản đồ điểm ngập & triều cường TP.HCM** | [VnExpress (Tra cứu 269 điểm ngập thường xuyên TP.HCM)](https://vnexpress.net/tra-cuu-269-diem-ngap-thuong-xuyen-cua-tp-hcm-5127780.html) | 2026-12-15 | **Rất cao** (dữ liệu tổng hợp bài bản theo quận/huyện TP.HCM). Giới hạn: một quận rộng có nhiều tuyến không ngập nằm xen kẽ điểm ngập (như phân tích ở Q5). |
| **2. Bản đồ điểm ngập & triều cường TP.HCM** | [SmartRealtors (Công văn 2827/SXD-HTKT bản đồ ngập)](https://smartrealtors.vn/cap-nhat-ban-do-ngap-nuoc-thanh-pho-2020/) | 2026-12-15 | **Trung bình – Cao** (trích dẫn văn bản hành chính 2827/SXD-HTKT). Giới hạn: một số dự án chống ngập sau năm 2020 có thể đã thay đổi mức độ ngập cục bộ tại vài tuyến đường. |
| **3. Lịch nghỉ Tết & Ngày lễ 2024–2025** | [Thư Viện Pháp Luật (Công văn 8726/VPCP-KGVX)](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-nghi-tet-2025-chinh-thuc-lich-nghi-tet-duong-lich-am-lich-nam-2025-duoc-nghi-bao-nhieu-ngay-210023-176639.html) | 2026-12-15 | **Rất cao** (văn bản quy phạm/công văn chính thức của Văn phòng Chính phủ). Giới hạn: quy định ngày nghỉ hành chính; tài xế công nghệ lao động tự do thường về quê sớm hơn 5–7 ngày (`Cận Tết`). |
| **3. Lịch nghỉ Tết & Ngày lễ 2024–2025** | [Báo Lao Động (Chốt lịch nghỉ Tết & ngày lễ 2025)](https://laodong.vn/xa-hoi/chot-lich-nghi-tet-nguyen-dan-va-cac-ngay-nghi-nam-2025-1430104.ldo) | 2026-12-15 | **Rất cao** (cơ quan ngôn luận Tổng LĐLĐ Việt Nam, khớp 100% lịch nghỉ quốc gia). Giới hạn: tương tự nguồn trên, không phản ánh lịch nghỉ thực tế của khối phi chính thức. |
| **4. Chính sách chiết khấu & thưởng tài xế** | [Dân Trí (So sánh thu nhập cuốc xe 100.000đ Grab/Be/Xanh SM)](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm) | 2026-12-15 | **Cao** (phân tích chi tiết cấu trúc thuế VAT/TNCN và phí sử dụng ứng dụng theo từng hãng tại TP.HCM). Giới hạn: tỷ lệ thực nhận thay đổi theo mức doanh thu năm (ngưỡng chịu thuế) và chính sách thưởng theo tuần. |
| **4. Chính sách chiết khấu & thưởng tài xế** | [CafeF (Tỷ lệ doanh thu tài xế Grab/Be/Xanh SM)](https://cafef.vn/tai-xe-grab-be-xanh-sm-duoc-huong-bao-nhieu-doanh-thu-188260916105557286.chn) | 2026-12-15 | **Cao** (báo kinh tế lớn, đối chiếu khớp cơ cấu chiết khấu của Dân Trí). Giới hạn: chưa tách riêng chiết khấu 2 bánh vs 4 bánh theo từng chương trình thưởng doanh số ngắn hạn. |
| **4. Chính sách chiết khấu & thưởng tài xế** | [iziGo (Bảng so sánh phí nền tảng Grab/Be/Xanh SM)](https://izigo.vn/grab-be-xanh-sm-lay-bao-nhieu-cua-tai-xe/) | 2026-12-15 | **Trung bình** (bài tổng hợp chuyên ngành vận tải công nghệ giúp đối chiếu nhanh phí nền tảng). Giới hạn: nguồn thứ cấp, cần ưu tiên số liệu thuế/phí chính thức từ Dân Trí/CafeF khi tính toán tài chính. |
