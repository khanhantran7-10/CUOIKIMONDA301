# BG9 — BÁO CÁO TỔNG HỢP BAN GIÁM ĐỐC & ĐỀ XUẤT HÀNH ĐỘNG (THEO LỐI KIM TỰ THÁP)

| Thông tin tài liệu | Chi tiết |
|---|---|
| **Mã hồ sơ / Đề tài** | DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM) |
| **Hạng mục bàn giao** | Sản phẩm bàn giao **BG9** (Báo cáo Tổng hợp Điều hành, Đề xuất, OPEX/ROI & Quản trị Rủi ro) |
| **Đối tượng đọc** | Giám đốc Vận hành Di chuyển (Head of Mobility Ops), Ban Giám đốc Be Group, Đội Điều phối & Đội Phát triển Tài xế |
| **Cơ sở dữ liệu kiểm chứng** | `3.599.958` dòng gốc (`2.051.473` yêu cầu sạch mẫu 20% = `10,26` triệu yêu cầu 100%, 2024–2025) & 10 nguồn công khai |
| **Ngày lập** | 15/12/2026 |

---

## PHẦN 1. TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY — KIM TỰ THÁP MINTO)

### 1.1. Kết luận trọng tâm (Answer First)

> **Trong giai đoạn 2024–2025, Be Group tại TP.HCM đạt tỷ lệ hoàn thành `83,57%` (`4,29` triệu chuyến/năm, ước tính GMV `302,44` tỷ VNĐ/năm và doanh thu ròng Be `72,28` tỷ VNĐ/năm ở mức phí `23,9%`), nhưng đang để thất thoát `16,43%` tổng cầu — tương đương `842.698` chuyến xe/năm (~`59,5` tỷ VNĐ GMV/năm bị bỏ lỡ). Tuy nhiên, `50,68%` số chuyến không có tài xế (`152.695 / 301.308` chuyến/năm) chỉ tập trung cô đặc ở Top 20% ô không gian–thời gian (`48/240` ô) và 5 tiểu vùng ngập nặng.**
>
> **Thay vì tăng thưởng dàn trải, Be Group nên triển khai gói 5 hành động điều phối – định giá – giữ chân có mục tiêu, kết hợp Web Dashboard điều phối `< 2 phút` (LightGBM `WAPE 20,67%`) và Trợ lý AI chống bịa số (`30/30 PASS`). Riêng việc tập trung điều phối Top 20% điểm nóng dự kiến mang về `+61.007` chuyến hoàn thành/năm (khoảng tin cậy `+40.671` đến `+81.342`), tạo `+1,03` tỷ VNĐ doanh thu ròng và `+0,42` tỷ VNĐ lợi nhuận đóng góp ròng sau thưởng (`ROI 1,69×`), trong khi tổng chi phí vận hành hệ thống công nghệ & nhân sự chỉ ~`31,5` triệu VNĐ/tháng (`0,38` tỷ/năm).**

### 1.2. Ba trụ cột bằng chứng cốt lõi (Tóm lược Q1–Q8 & 7 Nhận định Mục 3)

Trong bối cảnh thị trường gọi xe Việt Nam quy mô ~`500` triệu USD đang cạnh tranh gay gắt khi Xanh SM vượt mốc `50%` thị phần [VOV](https://vov.vn/doanh-nghiep/them-mot-bao-cao-cho-thay-xanh-sm-vuot-50-thi-phan-goi-xe-cong-nghe-viet-nam-post1267413.vov) ([Báo Mới](https://baomoi.com/thi-truong-goi-xe-cong-nghe-quy-4-2025-xanh-sm-chiem-linh-51-5-thi-phan-xe-dien-lan-dau-vuot-mat-xe-xang-c54445850.epi)), phân tích dữ liệu sạch đã **bác bỏ 6/7 nhận định cảm tính nội bộ** ở Mục 3 và chỉ **ủng hộ có điều kiện 1/7 nhận định**:

1. **Thất thoát không rải đều mà tạo "điểm gãy" sắc nét theo không gian, mưa ngập và sự kiện (Q1, Q2, Q5, Q7):**
   - **Bác bỏ 3.1 (Mưa giống nhau ở mọi nơi):** Khi mưa, cầu tăng `+11,91%` nhưng cung đứng yên (`+1,32%`), đẩy tỷ lệ thiếu xe (NDR) tăng `+2,28` điểm % (`5,03% → 7,31%`). Đáng chú ý, **5 tiểu vùng ngập nặng (`Z21` Thảo Điền, `Z11` Bình Thạnh Nam, `Z29` Nhà Bè, `Z09` Quận 8, `Z19` Tân Thuận)** chịu cú sốc thiếu xe trung bình **`+7,21` điểm %** — gấp **4,5 lần** 25 vùng còn lại (`+1,60` điểm %, Mann-Whitney `p = 0,00028`), phù hợp với bản đồ rốn ngập của Sở Xây dựng TP.HCM [VietNamNet](https://vietnamnet.vn/so-xay-dung-tphcm-diem-danh-34-ron-ngap-2529419.html), [VnExpress](https://vnexpress.net/tra-cuu-269-diem-ngap-thuong-xuyen-cua-tp-hcm-5127780.html).
   - **Bác bỏ 3.6 (Sự kiện không dự báo được):** 100% trong `158` sự kiện đều có lịch trước; giờ tan sự kiện làm cầu tăng `2,07×` trong khi cung `0,99×`, đẩy NDR từ `7,30% → 22,46%` (`Z01` Phố đi bộ chạm `36,19%`, `Z13` QK7 chạm `28,57%`). Đưa lịch sự kiện vào LightGBM giảm sai lệch `WAPE` khung sự kiện từ `32,29% → 24,68%` (`-7,6` điểm %).
   - **Bác bỏ 3.5 (Ngoại thành không quan trọng):** 6 khu Ven ngoại thành chỉ chiếm `5,69%` tổng cầu nhưng gánh tới **`10,18%` tổng chuyến thất thoát** (khách hủy `20,35%`, hoàn thành chỉ `70,58%`) và là phân khúc **tăng trưởng cầu nhanh nhất TP.HCM (`+7,3% YoY`)**.
   - **Dịp Tết (Q7):** Cận Tết 7 ngày cầu tăng `+15,84%` trong khi cung sụt `-50,52%` đẩy NDR lên **`25,17%`**; Trong Tết cung sụt **`-80,35%`** đẩy NDR lên **`23,84%`** (theo lịch nghỉ chính thức [Thư Viện Pháp Luật](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-nghi-tet-2025-chinh-thuc-lich-nghi-tet-duong-lich-am-lich-nam-2025-duoc-nghi-bao-nhieu-ngay-210023-176639.html), [Báo Lao Động](https://laodong.vn/xa-hoi/chot-lich-nghi-tet-nguyen-dan-va-cac-ngay-nghi-nam-2025-1430104.ldo)).

2. **Cả thời gian chờ lẫn hệ số giá đều có "ngưỡng gãy" kích hoạt hủy chuyến độc lập; tài xế hủy tập trung ở nhóm nhỏ (Q3, Q4):**
   - **Bác bỏ 3.2 (Khách không quan tâm giá):** Mô hình LightGBM sạch rò rỉ (`AUC = 0,6388`, đạt `99,6%` trần Bayes Oracle) + TreeSHAP/PDP và bảng chéo kiểm soát nhiễu (`ETA × Surge`) chứng minh **2 ngưỡng gãy độc lập**: thời gian chờ vượt **`8,0` phút** làm tỷ lệ khách hủy nhảy **`+9,93` điểm %** (`9,19% → 19,12%`), và hệ số giá vượt **`1,5×`** làm khách hủy nhảy **`+7,83` điểm %** (`8,57% → 16,39%`) ngay trong cùng một mức thời gian chờ. Có **`92.868` lượt khách hủy/năm** rơi vào vùng vượt 2 ngưỡng này.
   - **Bác bỏ 3.4 (Tài xế hủy ngẫu nhiên):** **Top 10% tài xế** hủy nhiều nhất gây ra **`27,25%`** tổng lượng tài xế hủy toàn TP; cuốc ngắn `≤ 3 km` có tỷ lệ tài xế hủy cao nhất (`4,64%` so với `3,79%` ở cuốc `> 12 km`, Chi-square `p = 5,7e-120`).

3. **Cắt thưởng đột ngột T5/2025 và hụt thu nhập 14 ngày đầu là nguyên nhân dẫn tới làn sóng rời bỏ tài xế mới (Q6):**
   - **Bác bỏ 3.3 (Thu nhập 2 tuần đầu không liên quan):** Sau khi tháo gỡ **Nghịch lý Simpson** (do tài xế `beCar` có doanh thu gộp/giờ cao hơn `beBike` nhưng rủi ro rời bỏ cao gấp **`2,86×`**, `p = 1,22e-46`), phân tích sống sót Kaplan-Meier phân tầng cho thấy nhóm tài xế mới có thu nhập 2 tuần đầu ở đáy `Q1` chỉ còn **`57,62%`** hoạt động sau 90 ngày, thấp hơn tới **`-28,53` điểm %** so với nhóm `Q4` (`86,15%`, Log-rank `p = 9,41e-42`).
   - **Cú sốc chính sách T5/2025:** Khi mức thưởng bình quân mỗi ca giảm `-46–49%` từ T5/2025 (từ ~`16.057–16.318` VNĐ xuống `8.333` VNĐ/ca, trong bối cảnh tài xế Be TP.HCM thực nhận `69,4%` doanh thu cuốc xe theo [Dân Trí](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm), [CafeF](https://cafef.vn/tai-xe-grab-be-xanh-sm-duoc-huong-bao-nhieu-doanh-thu-188260916105557286.chn), [iziGo](https://izigo.vn/grab-be-xanh-sm-lay-bao-nhieu-cua-tai-xe/)), tỷ lệ tài xế mới còn hoạt động sau 90 ngày tụt thẳng từ **`79,03%` xuống `66,27%`** (`-12,76` điểm %, Log-rank `p = 5,72e-22`).
   - **Ủng hộ có điều kiện 3.7 (Hệ thống dự báo ngày mai):** LightGBM đạt `WAPE = 20,67%` (tốt hơn Baseline tuần trước `+27,96%`; Trung tâm đạt `14,60%`), đủ chuẩn lập lịch nền 7 ngày, với điều kiện bắt buộc kết hợp cập nhật radar mưa tại `T-2h` và cơ chế Human-in-the-loop (BG8).

---

## PHẦN 2. NĂM ĐỀ XUẤT ƯU TIÊN TRÌNH BAN GIÁM ĐỐC

Mỗi đề xuất dưới đây đều truy vết trực tiếp từ bằng chứng BG5, tách rõ người chịu trách nhiệm, phương án **thí điểm kiểm chứng nhân quả** trước khi nhân rộng toàn TP, và **khoảng không chắc chắn** minh bạch (tránh khẳng định nhân quả quá mức từ dữ liệu quan sát).

### Bảng tổng hợp 5 Đề xuất ưu tiên (Truy vết Q1–Q8)

| # | Đề xuất & Truy vết BG5 | Vấn đề & Bằng chứng định lượng (BG5) | Hành động cụ thể | Người chịu trách nhiệm | KPI đo lường mục tiêu | Kiểm chứng tác động (Thí điểm nhân quả) | Ước tính tác động & Khoảng không chắc chắn |
|---|---|---|---|---|---|---|---|
| **ĐX1** | **Điều phối tập trung Top 20% điểm nóng bằng quy trình `< 2 phút`** *(Q1, Q2, Q8)* | `48/240` ô khu × khung 3h chiếm **`50,68%`** tổng thiếu xe toàn TP (`152.695 / 301.308` chuyến/năm). LightGBM dự báo cầu đạt `WAPE = 20,67%` (Trung tâm `14,60%`). | Vận hành hằng ngày lúc `18h00 T-1` bảng Top 5 điểm nóng ngày mai trên Dashboard BG6; đẩy thông báo thưởng vùng (`12–18k/chuyến`) kéo tài xế từ khu dư cung (`Z18, Z23, Z12`) sang 48 ô thiếu xe theo đúng Sơ đồ 2 BG8. | **Trưởng phòng Điều phối (Ops Lead)** & Đội Data Ops | Giảm NDR tại Top 48 ô từ `~6,5%` xuống `< 4,2%`; duy trì thời gian ra quyết định `< 2 phút/ca`; tuân thủ trần ngân sách thưởng. | **Thí nghiệm Switchback (4 tuần):** Luân phiên ngẫu nhiên Bật/Tắt gói thưởng điều phối theo cặp ngày cùng thứ tại 48 ô để loại trừ nhiễu mùa vụ & lan truyền vùng. | **`+61.007` chuyến hoàn thành/năm** (khoảng **`+40.671` đến `+81.342`** ở mức hấp thụ `30%–60%`); Net Rev **`+1,03` tỷ** (`0,69–1,37` tỷ); Lãi ròng sau thưởng **`+0,42` tỷ/năm** (**ROI `1,69×`**, khoảng `1,41×–1,98×`). |
| **ĐX2** | **Phanh ngưỡng chờ `> 8p` & Trần mềm hệ số giá `1,5×` (ưu tiên Ven ngoại thành)** *(Q4, Q1)* | Có **`92.868`** lượt khách hủy/năm rơi vào vùng `ETA > 8p` (`+9,93 đ%`) hoặc `Surge > 1,5×` (`+7,83 đ%`). 6 khu Ven (`Z25–Z30`) khách hủy tới **`20,35%`** dù cầu tăng nhanh nhất TP (`+7,3% YoY`). | (1) Áp **Trần mềm Surge `1,5×`** (kết hợp voucher tự động `10–15k` thay vì tăng giá lên `1,6–2,0×` khi cung thiếu tạm thời); (2) Giới hạn bán kính tìm xe để giữ `ETA ≤ 8p` và ưu tiên ghép nối tài xế điểm đến (destination filter) hướng về `Z25–Z30`. | **Trưởng nhóm Định giá (Pricing Lead)** & Product Matching | Hạ tỷ lệ khách hủy vùng Ven từ `20,35%` xuống `< 16,0%`; giảm tỷ trọng cuốc ghép có `ETA > 8p` thêm `-25%`; không làm giảm tỷ lệ nhận cuốc tài xế. | **A/B Test ngẫu nhiên theo cụm khung giờ – khách hàng (4 tuần):** Nhóm thử nghiệm áp trần mềm `1,5×` + phanh ETA; nhóm đối chứng giữ thuật toán giá hiện tại. | Giữ lại **`+18.500` chuyến hoàn thành/năm** (khoảng **`+13.900` đến `+23.200`**, tương đương cứu `15%–25%` trong `92.868` lượt hủy vùng rủi ro); Net Rev tăng **`+0,31` tỷ/năm** (`0,23–0,39` tỷ). |
| **ĐX3** | **Gói đệm thu nhập 14 ngày đầu cho tài xế mới & Gói trực Tết 14 ngày** *(Q6, Q7)* | Cắt thưởng `-46–49%` T5/2025 kéo giữ chân 90 ngày tụt **`79,03% → 66,27%`** (`-12,76 đ%`). Nhóm thu nhập 2 tuần đầu đáy `Q1` chỉ giữ chân **`57,62%`** vs `Q4` `86,15%`; `beCar` rủi ro rời bỏ gấp `2,86×`; vùng ven `59,56%`. Tết hụt cung `-50,5%` đến `-80,4%` (NDR `25,17%`). | (1) Chuyển ngân sách thưởng dàn trải sang **Gói bảo đảm thu nhập tối thiểu 14 ngày đầu** cho tài xế mới (đặc biệt `beCar` & khu nhà vùng ven), gắn điều kiện hoàn thành số chuyến/giờ cao điểm; (2) Mở **Gói cam kết trực Tết** đăng ký sớm từ T-14 ngày (thưởng bậc thang cho 7 ngày Cận Tết & 7 ngày Trong Tết). | **Trưởng phòng Phát triển Tài xế (Driver Supply Lead)** & Tài chính | Kéo giữ chân 90 ngày tài xế mới từ `66,27%` lên **`74%–77%`**; hạ NDR Cận Tết 7 ngày từ `25,17%` xuống `< 16,0%`; giữ CAC/LTV tài xế dương. | **Cohort Randomized Trial (90 ngày):** Chia ngẫu nhiên 50/50 tài xế mới gia nhập trong 1 tháng (`~450` TX) thành nhóm nhận Gói đệm 14 ngày vs nhóm thưởng cũ; đo Kaplan-Meier tại ngày 30/60/90. | Giữ thêm **`+350` đến `+500` tài xế mới hoạt động/năm** (giảm chi phí tuyển mới ~`0,35–0,50` tỷ/năm) và cứu **`+12.000` đến `+22.000` chuyến dịp Tết** (~`+0,20–0,37` tỷ Net Rev). |
| **ĐX4** | **Chế độ Mưa ngập 5 tiểu vùng & Giao thức Tan sự kiện T-2h** *(Q5, Q7)* | 5 tiểu vùng ngập (`Z21, Z11, Z29, Z09, Z19`) chịu sốc mưa **`+7,21 đ%`** (gấp 4,5 lần 25 vùng còn lại). 312 giờ tan sự kiện cầu tăng `2,07×`, NDR vọt **`22,46%`** (`Z01` `36,19%`, `Z13` `28,57%`). | (1) Tích hợp cảnh báo radar mưa `T-2h` vào Sơ đồ 4 BG8: tự động bật thưởng mưa `+15–25k/chuyến` + gợi ý điểm đón khô ráo rìa vùng ngập cho riêng 5 tiểu vùng; (2) Bật chế độ Sự kiện từ `T-30p` đến `T+90p` (phủ dư chấn tan trễ `23h` như `EV133`) tại 6 địa điểm lớn. | **Trưởng ca Điều phối Thực thời (Real-time Ops)** & Kỹ thuật Bản đồ | Hạ mức tăng thiếu xe khi mưa tại 5 vùng ngập từ `+7,21 đ%` xuống **`< +4,5 đ%`**; hạ NDR giờ tan sự kiện tại `Z01, Z13` từ `28%–36%` xuống **`< 18%`**. | **Geo-matched Difference-in-Differences (DiD) trong mùa mưa (8 tuần):** Áp dụng thưởng mưa T-2h cho 3/5 vùng ngập (`Z21, Z19, Z11`), đối chứng 2 vùng còn lại (`Z09, Z29`) cùng cường độ mưa, sau đó hoán đổi. | Cứu thêm **`+14.000` đến `+24.000` chuyến mưa ngập & sự kiện/năm**; Net Rev tăng **`+0,24` đến `+0,40` tỷ/năm**; giảm thiểu đánh giá 1 sao giờ cao điểm mưa. |
| **ĐX5** | **Quản trị Top 10% tài xế hủy nhiều & Chuẩn hóa Trợ lý AI Điều phối** *(Q3, BG7)* | Top 10% tài xế gây ra **`27,25%`** tổng lượng tài xế hủy; cuốc ngắn `≤ 3 km` bị hủy cao nhất (`4,64%`). Đội điều phối hiện mất nhiều thời gian tra cứu thủ công nhiều bảng rời rạc. | (1) Áp dụng cơ chế nhắc nhở bậc thang + cộng điểm thưởng chuỗi hoàn thành cho cuốc ngắn `≤ 3 km` (thay vì chỉ phạt cứng) nhắm đúng nhóm Top 10% tỷ lệ hủy `> 6,1%`; (2) Triển khai chính thức **Be Mobility Studio + Trợ lý AI 4 Tools** (`30/30 PASS`, `0%` bịa số) cho toàn bộ ca trực điều phối. | **Trưởng bộ phận Chất lượng Tài xế (Driver Ops)** & Trưởng nhóm BI/AI | Hạ tỷ lệ tài xế hủy toàn TP từ `4,00%` xuống **`< 3,40%`**; `100%` ca trực dùng Dashboard BG6 & AI Agent BG7; duy trì **`0%`** sự cố bịa số/lộ PII. | **Phân tầng thử nghiệm (4 tuần):** Chia nhóm Top 10% tài xế hủy (`~840` TX) thành nhóm nhận thưởng chuỗi cuốc ngắn + cảnh báo sớm vs nhóm đối chứng; log thời gian xử lý truy vấn của nhân viên Ops. | Cứu **`+15.000` đến `+25.000` chuyến tài xế hủy/năm** (`+0,25–0,42` tỷ Net Rev) và tiết kiệm **`~40–60` giờ công phân tích thủ công/tháng** cho đội Ops. |

> **Lưu ý tính cộng gộp & chống đếm trùng (Double-counting Guardrail):** Các Đề xuất ĐX1, ĐX4 và một phần ĐX2 có thể giao thoa tại cùng ô điểm nóng mưa/sự kiện. Do đó, khi tổng hợp lợi ích tài chính toàn danh mục ở Phần 3, nhóm áp dụng **hệ số chiết khấu giao thoa `-25%`** cho phần cộng thêm từ ĐX2–ĐX5 để đảm bảo ước tính cực kỳ thận trọng trước Ban Giám đốc.

---

## PHẦN 3. ƯỚC TÍNH CHI PHÍ VẬN HÀNH HÀNG THÁNG (OPEX) & HIỆU QUẢ ĐẦU TƯ (ROI)

### 3.1. Bảng dự toán Chi phí Vận hành Cố định Hệ thống (Tech & Ops OPEX / Tháng)

Giả định vận hành chính thức cho Khối Vận hành Di chuyển TP.HCM (`~30` người dùng nội bộ: Giám đốc Vận hành, Đội Điều phối 3 ca, Đội Phát triển Tài xế, Đội Định giá; ước tính `3.000` truy vấn AI Agent/tháng ≈ `100` truy vấn/ngày).

| Hạng mục chi phí | Quy mô & Giả định kỹ thuật cụ thể | Đơn giá tham chiếu | Chi phí / Tháng (VNĐ) | Chi phí / Năm (VNĐ) |
|---|---|---|---:|---:|
| **1. API AI Agent (Gemini 2.5 Flash)** | `3.000` câu hỏi/tháng × (`~2.500` input tokens gồm System Prompt + Tool JSON + `~450` output tokens) = `7,5M` input + `1,35M` output tokens/tháng (tỷ giá `25.500` VNĐ/USD) | ~$0,30/1M input · ~$2,50/1M output (~`$5,63`/tháng; dự phòng `3×` khi cao điểm) | **450.000** | **5.400.000** |
| **2. Hạ tầng Cloud Web App & API Server** | 1 Cloud VM / Container `4 vCPU – 8 GB RAM` chạy `Be Mobility Studio` + `AI Agent` + Reverse Proxy SSL + Auto-backup | ~$120/tháng (GCP/AWS khu vực Singapore) | **3.100.000** | **37.200.000** |
| **3. Kho dữ liệu, ETL Cron & Giám sát** | Cloud Storage (`.parquet` lịch sử ~`5 GB`), Scheduled ETL 02h00 + Retrain LightGBM tuần/lần, Logging & Alerting + API Thời tiết thương mại (30 điểm TP.HCM) | ~$100/tháng (Cloud Storage + Batch + Weather API) | **2.550.000** | **30.600.000** |
| **4. Nhân sự vận hành & bảo trì (Human Ops)** | `0,5 FTE` Data/ML Engineer (bảo trì pipeline, theo dõi drift WAPE/AUC, kiểm định A/B) + `0,25 FTE` Ops Analyst (hiệu chỉnh ngưỡng thưởng & quản trị AI) | Lương gộp TB `38` triệu/tháng (DE) & `26` triệu/tháng (OA) | **25.500.000** | **306.000.000** |
| **TỔNG OPEX HỆ THỐNG CỐ ĐỊNH** | *Công nghệ + API + Con người duy trì Be Mobility Studio & 4 Luồng BG8* | | **31.600.000** | **379.200.000** (~`0,38` tỷ) |

### 3.2. So sánh Chi phí (OPEX + Thưởng biến đổi) vs Lợi ích Doanh thu ròng (ROI Tổng hợp)

*(Số liệu nền: Doanh thu ròng Be TP.HCM hiện hữu ≈ `72,28` tỷ VNĐ/năm = `6,02` tỷ/tháng; Cước TB `70.565` VNĐ/chuyến; Take-rate `23,9%` theo dữ liệu thị trường; Hệ số quy đổi mẫu 20% → `×5`).*

| Phạm vi đánh giá (Đơn vị: Tỷ VNĐ / Năm) | Kịch bản Thận trọng | Kịch bản Cơ sở | Kịch bản Lạc quan | Ghi chú & Giả định |
|---|---:|---:|---:|---|
| **A. Riêng Đề xuất 1 (Điều phối Top 20% điểm nóng — BG5 Q8)** | | | | *Mô phỏng trực tiếp từ 48 ô thiếu xe* |
| — Doanh thu ròng Be tăng thêm (`23,9% × GMV`) | `+0,69` | **`+1,03`** | `+1,37` | Hấp thụ `30% / 45% / 60%` thiếu xe Top 48 ô |
| — Chi phí thưởng biến đổi tài xế (Variable Incentive) | `-0,49` | **`-0,61`** | `-0,69` | Gói thưởng vùng có mục tiêu |
| — Lợi nhuận đóng góp trước OPEX hệ thống | `+0,20` | **`+0,42`** | `+0,68` | **ROI biến đổi: `1,41× / 1,69× / 1,98×`** |
| **B. Cộng thêm Đề xuất 2, 3, 4, 5 (đã chiết khấu `-25%` giao thoa)** | | | | *Cứu hủy ngưỡng gãy, mưa ngập, Tết, top 10% hủy* |
| — Doanh thu ròng Be tăng thêm (sau chiết khấu giao thoa) | `+0,69` | **`+0,96`** | `+1,24` | Chưa tính khoản tiết kiệm tuyển TX mới `0,35–0,50` tỷ |
| — Chi phí thưởng/voucher biến đổi tăng thêm (ĐX2–ĐX5) | `-0,35` | **`-0,46`** | `-0,55` | Voucher trần mềm surge + gói đệm 14 ngày + thưởng mưa |
| **C. TỔNG HỢP TOÀN DANH MỤC 5 ĐỀ XUẤT (ĐÃ TRỪ OPEX HỆ THỐNG)** | | | | |
| — Tổng Doanh thu ròng Be tăng thêm / Năm | `+1,38` | **`+1,99`** | `+2,61` | Tương đương **`+115` đến `+218` triệu VNĐ/tháng** |
| — Tổng Chi phí biến đổi (Thưởng & Voucher) / Năm | `-0,84` | **`-1,07`** | `-1,24` | Kiểm soát bằng Switchback/A/B Test |
| — Tổng OPEX Hệ thống cố định (Cloud + API + Nhân sự) / Năm | `-0,38` | **`-0,38`** | `-0,38` | `31,6` triệu VNĐ/tháng (bảng 3.1) |
| — **Lợi nhuận đóng góp ròng (Net Contribution) / Năm** | **`+0,16` tỷ** | **`+0,54` tỷ** | **`+0,99` tỷ** | *Nếu tính thêm tiết kiệm tuyển TX: `+0,51` đến `+1,49` tỷ* |
| — **Tổng ROI (Doanh thu ròng / Tổng chi phí biến đổi + OPEX)** | **`1,13×`** | **`1,37×`** | **`1,61×`** | **Hòa vốn OPEX hệ thống trong `< 3 tháng` vận hành** |

---

## PHẦN 4. QUẢN TRỊ RỦI RO VẬN HÀNH & LỘ TRÌNH TRIỂN KHAI 90 NGÀY

### 4.1. Ma trận Quản trị Rủi ro Vận hành

| Nhóm rủi ro | Mô tả rủi ro cụ thể | Xác suất | Mức độ tác động | Dấu hiệu cảnh báo sớm | Phương án giảm thiểu & Dự phòng |
|---|---|---|---|---|---|
| **1. Rủi ro Dữ liệu & Mẫu 20%** | Độ lệch mẫu thực nghiệm `trip_requests × 5` so với `driver_shifts` (`-26,23%` ở BG2) hoặc API thời tiết trả về NULL (`938` giờ trong lịch sử) làm dự báo số tài xế cần bị sai lệch. | Trung bình | **Cao** | `is_data_degraded = 1`, `WAPE` trượt `> 25%` 3 ngày liên tiếp | Triển khai trên dữ liệu **100% thực tế** của Be (bỏ hẳn sai số nhân `×5`); tự động bật **Nhánh Lỗi dữ liệu (Sơ đồ 2 BG8)** nội suy trạm gần nhất + chuyển Điều phối kiểm tra radar. |
| **2. Tài xế lạm dụng thưởng (Gaming / GPS Spoofing)** | Tài xế giả lập GPS vào vùng thưởng điểm nóng hoặc chỉ chạy gom gói đệm 14 ngày đầu rồi bỏ app sang hãng khác ngay ngày 15. | **Cao** | Trung bình | Tỷ lệ từ chối cuốc trong vùng thưởng `> 25%`; tỷ lệ rời bỏ đột biến ngày 15–21 | Gắn điều kiện nhận thưởng với **cuốc hoàn thành thực tế** (không thưởng chỉ vì đứng trong vùng), tỷ lệ chấp nhận `≥ 85%`, giải ngân gói đệm chia 2 đợt (ngày 14 và ngày 30) & bật cảnh báo chống fake GPS. |
| **3. Khách hàng phản ứng giá khi chạm trần Surge** | Khóa trần mềm Surge ở `1,5×` có thể làm giảm động lực tài xế ra đường lúc cực đoan; ngược lại để thả nổi `> 1,5×` làm khách hủy tăng `+7,83 đ%` và chuyển sang Xanh SM/Grab. | Trung bình | **Cao** | Tỷ lệ khách hủy tăng `> 12%` hoặc tỷ lệ tài xế từ chối cuốc tăng đột biến | Dùng **voucher trợ giá ẩn** thay vì giảm thu nhập tài xế (tài xế vẫn hưởng mức tương đương `1,6–1,7×`, khách chỉ trả trần `1,5×`), kiểm chứng cân bằng biên qua A/B Test 4 tuần trước khi khóa cứng. |
| **4. Rủi ro Kỹ thuật & Suy giảm Mô hình (Model Drift)** | Hành vi đi lại thay đổi theo tuyến Metro số 1 mới hoặc đối thủ tung chiến dịch giá mạnh khiến mô hình LightGBM bị lỗi thời. | Trung bình | Trung bình | `WAPE` 7 ngày vượt `24%` (Trung tâm `> 18%`); sai số thiên lệch một chiều | Thiết lập lịch huấn luyện lại (retrain) LightGBM hằng tuần theo cửa sổ trượt (Rolling Window), theo dõi sai số theo loại khu vực trên Drawer "Độ tin cậy Mô hình" của Dashboard BG6. |
| **5. Rủi ro AI Agent bịa số / Rò rỉ PII** | LLM diễn đạt sai con số hoặc người dùng nhập câu hỏi tìm SĐT/thu nhập cá nhân tài xế. | Thấp | **Rất cao** | Bất kỳ cảnh báo lệch số giữa câu trả lời LLM và JSON Tool | Duy trì nghiêm ngặt kiến trúc **Tool-Calling + Guardrail (Sơ đồ 3 BG8)**: chặn 100% PII ở tầng vào, kiểm chứng tự động 30 câu sau mỗi lần nâng cấp prompt, và tự động fallback sang bộ diễn đạt tất định (`0%` bịa số). |
| **6. Ma sát phối hợp liên phòng ban** | Đội Giá muốn giữ Surge cao để tối ưu biên lợi nhuận ngắn hạn, trong khi Đội Điều phối muốn giữ FR cao; Đội Tài chính e ngại chi thưởng. | Trung bình | Trung bình | Chậm phê duyệt thí nghiệm Switchback / tranh cãi KPI giữa các phòng | Chốt **1 KPI Bắc Đẩu chung (North Star Metric)**: *Lợi nhuận đóng góp ròng sau thưởng (Net Contribution)* và dùng kết quả thí nghiệm Switchback/A/B Test 4 tuần làm trọng tài khách quan. |

### 4.2. Lộ trình Triển khai 90 Ngày (Gắn mốc kiểm chứng)

- **Giai đoạn 1 (Ngày 1–30 — Quick Wins & Thí điểm kiểm soát):** Đưa `Be Mobility Studio` (BG6–BG7) vào vận hành chính thức trên dữ liệu 100% thật; chạy **Thí nghiệm Switchback 4 tuần** tại Top 48 ô điểm nóng (ĐX1) và **A/B Test** trần mềm Surge `1,5×` + phanh `ETA > 8p` tại vùng Ven (ĐX2).
- **Giai đoạn 2 (Ngày 31–60 — Bảo vệ Cung tài xế & Ứng phó Mưa/Sự kiện):** Kích hoạt **Cohort Trial Gói đệm 14 ngày đầu** (ĐX3) cho tài xế mới (`beCar` + vùng ven), chạy thử nghiệm **DiD Chế độ Mưa ngập T-2h** tại 5 tiểu vùng (ĐX4) và áp dụng thưởng chuỗi cuốc ngắn `≤ 3 km` cho Top 10% tài xế hủy (ĐX5).
- **Giai đoạn 3 (Ngày 61–90 — Mở rộng & Chuẩn hóa):** Nghiệm thu kết quả nhân quả từ các thí điểm; chỉ nhân rộng toàn TP.HCM các hành động đạt `ROI thực tế ≥ 1,3×`; khóa lịch chuẩn bị **Gói trực Tết** trước kỳ nghỉ lễ kế tiếp và đóng gói nhân bản sang thị trường Hà Nội.

---

## PHẦN 5. DANH MỤC NGUỒN DỮ LIỆU BÊN NGOÀI

| Nhóm dữ liệu | Tên nguồn & Link | Ngày thu thập | Đánh giá độ tin cậy & Giới hạn |
|---|---|---|---|
| **Thị trường gọi xe VN** | [VOV – Tổng hợp Mordor Intelligence 2024–Q2/2025](https://vov.vn/doanh-nghiep/them-mot-bao-cao-cho-thay-xanh-sm-vuot-50-thi-phan-goi-xe-cong-nghe-viet-nam-post1267413.vov) | 15/12/2026 | Báo chí chính thống trích dẫn báo cáo nghiên cứu thị trường quốc tế; số liệu đo theo GMV/doanh thu nên cần phân biệt rõ với thị phần người dùng/chuyến. |
| **Thị trường gọi xe VN** | [Báo Mới / Pháp luật VN – Quy mô ~500 triệu USD & Q4/2025](https://baomoi.com/thi-truong-goi-xe-cong-nghe-quy-4-2025-xanh-sm-chiem-linh-51-5-thi-phan-xe-dien-lan-dau-vuot-mat-xe-xang-c54445850.epi) | 15/12/2026 | Tổng hợp số liệu thị trường Q4/2025; quy mô ước tính toàn quốc, không tách riêng TP.HCM. |
| **Điểm ngập TP.HCM** | [VietNamNet – Sở Xây dựng TP.HCM điểm danh 34 rốn ngập](https://vietnamnet.vn/so-xay-dung-tphcm-diem-danh-34-ron-ngap-2529419.html) | 15/12/2026 | Trích nguồn cơ quan quản lý nhà nước (Sở Xây dựng TP.HCM), độ tin cậy cao; phân bổ theo tuyến đường nên cần đối chiếu cấp tiểu vùng (`zone_id`). |
| **Điểm ngập TP.HCM** | [VnExpress – Tra cứu 269 điểm ngập thường xuyên TP.HCM](https://vnexpress.net/tra-cuu-269-diem-ngap-thuong-xuyen-cua-tp-hcm-5127780.html) | 15/12/2026 | Cơ sở dữ liệu báo chí uy tín tổng hợp điểm ngập mưa & triều cường; có thể thay đổi sau các dự án nâng đường/chống ngập mới. |
| **Điểm ngập TP.HCM** | [SmartRealtors – Công văn 2827/SXD-HTKT bản đồ ngập](https://smartrealtors.vn/cap-nhat-ban-do-ngap-nuoc-thanh-pho-2020/) | 15/12/2026 | Tham chiếu văn bản hành chính Công văn 2827/SXD-HTKT; mốc công bố gốc năm 2020 nên dùng bổ trợ chéo cùng 2 nguồn mới hơn. |
| **Lịch nghỉ Tết & Lễ** | [Thư Viện Pháp Luật – Công văn 8726/VPCP-KGVX lịch nghỉ Tết 2025](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-nghi-tet-2025-chinh-thuc-lich-nghi-tet-duong-lich-am-lich-nam-2025-duoc-nghi-bao-nhieu-ngay-210023-176639.html) | 15/12/2026 | Văn bản pháp quy chính thức của Văn phòng Chính phủ, độ chính xác tuyệt đối cho ngày nghỉ lễ 2024–2025. |
| **Lịch nghỉ Tết & Lễ** | [Báo Lao Động – Chốt lịch nghỉ Tết Nguyên đán & ngày lễ 2025](https://laodong.vn/xa-hoi/chot-lich-nghi-tet-nguyen-dan-va-cac-ngay-nghi-nam-2025-1430104.ldo) | 15/12/2026 | Báo chí chính thống xác nhận đồng bộ lịch nghỉ công chức/người lao động phục vụ gắn cờ Cận Tết – Trong Tết – Sau Tết. |
| **Chính sách tài xế** | [Dân Trí – Một cuốc xe 100.000đ tài xế Grab/Be/Xanh SM nhận bao nhiêu](https://dantri.com.vn/kinh-doanh/mot-cuoc-xe-100000-dong-tai-xe-grab-be-green-sm-nhan-bao-nhieu-20260915171132728.htm) | 15/12/2026 | Báo chí uy tín phân tách rõ thuế GTGT, TNCN, phí nền tảng và phần thực nhận tài xế (`Be TP.HCM: 69,4%`, `take-rate: 23,9%`); chính sách có thể thay đổi theo từng thời kỳ. |
| **Chính sách tài xế** | [CafeF – Tỷ lệ doanh thu tài xế Grab, Be, Xanh SM được hưởng](https://cafef.vn/tai-xe-grab-be-xanh-sm-duoc-huong-bao-nhieu-doanh-thu-188260916105557286.chn) | 15/12/2026 | Đối chiếu chéo tỷ lệ chia sẻ doanh thu và cơ cấu phí nền tảng giữa 3 hãng. |
| **Chính sách tài xế** | [iziGo – Bảng so sánh phí nền tảng Grab, Be, Xanh SM](https://izigo.vn/grab-be-xanh-sm-lay-bao-nhieu-cua-tai-xe/) | 15/12/2026 | Tổng hợp biểu phí theo loại dịch vụ (xe máy vs ô tô); mang tính tham chiếu ngành, chưa gồm các gói thưởng tuần đặc thù từng tài xế. |
