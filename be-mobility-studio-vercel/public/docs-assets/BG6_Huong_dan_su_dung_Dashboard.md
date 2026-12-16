# BG6 — HƯỚNG DẪN SỬ DỤNG WEB DASHBOARD ĐIỀU PHỐI DI CHUYỂN BE GROUP TP.HCM

**Dự án:** DA301 – Đề 05 (`BE-MOB-DA-05`) – Khối Vận hành Di chuyển TP.HCM  
**Phiên bản ứng dụng:** Be Mobility Ops Dashboard v1.0 (`/app`, React 18 + Tailwind CSS + Apache ECharts 5 + Font `Be Vietnam Pro`)  
**Nguồn dữ liệu tối ưu:** 4 tệp JSON tổng hợp gọn nhẹ tại `/app/public/data/` (tổng **468,3 KB**, tốc độ tải thực đo **~0,25 giây**, đối khớp **100%** với báo cáo `BG4` & `BG5`).

---

## 1. Hướng dẫn khởi chạy nhanh (1 lệnh duy nhất)

- **Cách 1 – Khởi chạy tức thì bằng Python (không cần cài thêm gói):**
  ```powershell
  python app/server.py --port 8080
  ```
  Sau đó mở trình duyệt truy cập **`http://127.0.0.1:8080`**.
- **Cách 2 – Khởi chạy môi trường phát triển Node/Vite (tùy chọn khi deploy Vercel/Front-end):**
  ```powershell
  cd app
  npm install
  npm run dev
  ```
- **Cập nhật lại dữ liệu JSON sau khi có dữ liệu mới:** Chạy `python src/scripts/06_export_dashboard_data.py` (mất ~5 giây, tự động kiểm chứng đối khớp trước khi xuất).

---

## 2. Cấu trúc Dashboard — Trang nào phục vụ ai & Quyết định gì?

Toàn bộ 3 trang đều đồng bộ với **Thanh Bộ lọc Toàn cục** ở đầu trang (**Thời gian**: *Toàn bộ 2024–2025 / 2024 / 2025 / Quý 4-2025*; **Khu vực**: *30 khu vực hoặc nhóm Trung tâm / Nội thành / Ven ngoại thành*; **Loại dịch vụ**: *beBike / beCar 4 chỗ / beCar 7 chỗ*; **Thời tiết**: *Tất cả / Có mưa / Không mưa*).

| Không gian / Trang | Đối tượng sử dụng chính | Câu hỏi trả lời & Quyết định vận hành trực tiếp |
| :--- | :--- | :--- |
| **Trang 1: Cung – Cầu & Điều phối ngày mai** *(Trọng tâm 2 phút)* | **Đội Điều phối TP.HCM (City Dispatch Ops)** & **Giám đốc Vận hành** | - **Cần bổ sung bao nhiêu tài xế, ở khu nào, khung 3 giờ nào vào ngày mai?** Xem ngay bảng **Top 5 điểm nóng ngày mai** nổi bật đầu trang.<br>- **Cầu thực tế có bám sát dự báo không?** Đối chiếu đường LightGBM (`WAPE 20,67%`) vs Baseline tuần trước (`28,69%`).<br>- **Ngân sách thưởng điều phối nên dồn vào đâu?** Dựa vào Bản đồ nhiệt `30 khu × 24h` & thẻ mô phỏng What-If Top 20% Pareto (`+61.007` chuyến/năm, `ROI 1,69×`). |
| **Trang 2: Chẩn đoán Hủy chuyến theo nguyên nhân** | **Đội Định giá (Pricing)**, **Đội Điều phối** & **CSKH** | - **Thất thoát đến từ đâu?** Tách rõ Khách hủy (`RCR_matched 7,22%`), Tài xế hủy (`DCR_matched 4,00%`, Top 10% tài xế chiếm `27,25%`) và Không có tài xế (`NDR 5,87%`).<br>- **Khi nào cần phanh Surge hoặc mở bán kính điều xe?** Bám đúng 2 ngưỡng gãy PDP: **`ETA > 8,0 phút`** (`+9,93 đ%`) và **`Surge > 1,5×`** (`+7,83 đ%`), có bảng chéo `ETA × Surge` chứng minh độc lập.<br>- **Trời mưa có nên phát thưởng toàn thành phố?** Không — bảng Mưa/Điểm ngập chỉ đích danh **5 tiểu vùng trũng (`Z21, Z11, Z29, Z09, Z19`)** chịu sốc gấp 4,5× (`+7,21 đ%`) để kích hoạt thưởng mưa cục bộ khung `16h–20h`. |
| **Trang 3: Tài xế mới & Giữ chân theo lứa (Cohort/Survival)** | **Đội Phát triển & Giữ chân Tài xế (Driver Ops / Acquisition)** | - **Tài xế mới rời bỏ ở mốc ngày nào & vì sao?** Đường cong Kaplan-Meier (`S90 = 73,45%`), điểm gãy cắt thưởng `T5/2025` (`S90` tụt `-12,76 đ%`) và Cox PH (`beCar HR 2,86×`, `Ven ngoại thành HR 1,40×`).<br>- **Thiết kế gói đệm thu nhập 14 ngày đầu cho ai?** Bật chế độ **Thu nhập 2 tuần đầu (đã phân tầng dịch vụ)** để thấy nhóm đáy `Q1` chỉ còn `57,62%` ở ngày 90 vs `Q4` là `86,15%` (có nút minh họa **Bẫy Nghịch lý Simpson** giúp tránh diễn giải sai khi gộp chung `beBike` và `beCar`). |
| **Khu vực "Độ tin cậy Dữ liệu & Mô hình"** *(Footer + Drawer)* | **Ban Giám đốc**, **Kiểm toán nội bộ** & **Tất cả đội vận hành** | Minh bạch chỉ số `WAPE (20,67%)`, `AUC (0,6388 = 99,6% trần Bayes Oracle)`, tỷ lệ dữ liệu sạch (`99,89%`, `0` lỗi khóa ngoại), **quy ước nhân ×5 (mẫu 20%)** và giới hạn giả định thời tiết thực đo. |

---

## 3. Quy trình 3 bước (< 2 phút) tra cứu điểm nóng thiếu tài xế cho ngày mai

> **Mục tiêu:** Ca trực điều phối cuối ngày (17h00 mỗi ngày) hoàn tất bảng giao chỉ tiêu bổ sung tài xế cho ngày hôm sau trong **chưa đầy 120 giây**.

1. **Bước 1 — Chọn ngày vận hành tiếp theo (~20 giây):**  
   Mở **Trang 1 (Cung – Cầu & Điều phối)** — màn hình mặc định hiển thị ngay **4 thẻ KPI** và **Bảng cảnh báo Top 5 Khu vực × Khung 3 giờ thiếu tài xế nhất ngày mai**. Nhấp vào nút ngày tương ứng trên thanh tiêu đề bảng (ví dụ `01/10` đến `07/10`) để xem ngay tổng số lượt-ca cần bổ sung và 5 điểm nóng có badge đỏ (`+20 TX` trở lên) / vàng (`+10–19 TX`).
2. **Bước 2 — Kiểm tra cờ rủi ro Mưa / Sự kiện & Lọc cụm khu vực (~40 giây):**  
   - Quan sát cột **Cờ rủi ro** (`Mưa`, `Sự kiện`) và **Hành động khuyến nghị** bên phải mỗi ô thiếu xe.  
   - Nếu dự báo ngày mai có mưa chiều tại TP.HCM, nhấp chọn **`Có mưa`** trên **Bộ lọc Thời tiết** ở đầu trang và đối chiếu nhanh **Bản đồ nhiệt `30 khu × 24h`** ngay bên dưới để kích hoạt chế độ thưởng mưa cục bộ cho 5 tiểu vùng trũng (`Z21, Z11, Z29, Z09, Z19`).
3. **Bước 3 — Mở rộng & Xuất kế hoạch CSV giao ca (~40 giây):**  
   - Nhấp **`Mở rộng Top 15 điểm nóng ↓`** nếu cần rà soát thêm các điểm nóng cấp 2 (khung sáng `B2: 06h–09h` và cao điểm chiều `B5–B6: 15h–21h`).  
   - Nhấp nút **`CSV`** ở góc phải bảng để tải ngay tệp `ke_hoach_dieu_phoi_YYYY-MM-DD.csv` (chuẩn UTF-8 có BOM, mở trực tiếp bằng Excel không lỗi font) gửi sang đội vận hành nhiệm vụ tài xế triển khai trước 20h00.

---

## 4. Lưu ý quan trọng khi đọc số liệu (Tránh sai lầm quản trị)

- **Quy đổi quy mô mẫu 20% (`×5`):** Dữ liệu đơn hàng `trip_requests` là mẫu 20%, do đó các con số *"Tổng yêu cầu (100%)"*, *"Cầu dự báo (100%)"* và *"Số tài xế cần bổ sung"* trên Dashboard đã tự động nhân **×5** về quy mô toàn TP.HCM (đồng thời hiển thị số dòng gốc 20% ở dòng phụ để tiện đối chiếu).
- **Khu vực Ven ngoại thành (`Z25–Z30`):** Do cỡ mẫu nhỏ, `WAPE` dự báo đạt `40,18%` (so với `14,60%` tại Trung tâm); vì vậy ở vùng ven không điều phối cứng theo điểm dự báo đơn lẻ mà ưu tiên hành động kéo giảm `ETA ≤ 8 phút` để hạ tỷ lệ khách hủy `20,35%`.
- **Trợ giúp xác minh nguồn & mô hình:** Nhấp nút **"Độ tin cậy Dữ liệu & Mô hình"** ở cuối thanh bên trái bất cứ lúc nào để mở ngăn kéo kiểm toán chi tiết.
