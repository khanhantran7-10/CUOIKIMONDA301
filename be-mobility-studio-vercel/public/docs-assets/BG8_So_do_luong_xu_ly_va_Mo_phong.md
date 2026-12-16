# BG8 — SƠ ĐỒ LUỒNG XỬ LÝ HỆ THỐNG & MÔ PHỎNG KỊCH BẢN VẬN HÀNH

| Thông tin tài liệu | Chi tiết |
|---|---|
| **Mã hồ sơ / Đề tài** | DA301 – Đề 05 (`BE-MOB-DA-05`) – Be Group (Khối Vận hành Di chuyển TP.HCM) |
| **Hạng mục bàn giao** | Sản phẩm bàn giao **BG8** (Hạng mục H – Thiết kế luồng xử lý & Kiến trúc vận hành) |
| **Cơ sở dữ liệu đối chiếu** | `data/processed/zone_hour_panel.parquet`, `driver_dispatch_plan_7d.csv`, `step5_diagnostic_results.json`, `data/raw/events.csv`, `docs/BG5`, `docs/BG7` |
| **Ngày lập** | 15/12/2026 |

---

## 1. Mục tiêu thiết kế luồng xử lý

Tài liệu này mô tả chuẩn hóa **4 sơ đồ luồng xử lý cốt lõi** (Data Pipeline, Điều phối hằng ngày, AI Agent chống bịa số, và Swimlane Vận hành đa phòng ban) để đảm bảo kết quả phân tích dữ liệu (BG1–BG5) có thể vận hành thực tế hằng ngày trên hệ thống **Be Mobility Studio (BG6–BG7)**. Mọi sơ đồ đều tuân thủ ký hiệu Flowchart/Swimlane chuẩn, có rõ **nhánh xử lý lỗi dữ liệu**, **nhánh từ chối bảo mật** và **nhánh chuyển người kiểm tra (Human-in-the-loop)** khi sốc cầu vượt ngưỡng an toàn.

---

## 2. Bộ 4 Sơ đồ Luồng Xử lý (Mermaid)

### 2.1. Sơ đồ 1 — Luồng Dữ liệu Tổng thể (End-to-End Data Pipeline)

Sơ đồ mô tả hành trình dữ liệu từ **6 hệ thống nguồn nội bộ** (`3.599.958` dòng gốc) kết hợp **4 bảng dữ liệu bên ngoài** (`80` dòng có nguồn kiểm chứng), đi qua tầng làm sạch chuẩn hóa sang định dạng cột `.parquet` (`78,5 MB`), nuôi 2 cụm mô hình học máy và phục vụ trực tiếp Web Dashboard cùng AI Agent.

```mermaid
flowchart LR
    subgraph SRC["1. Nguồn Dữ liệu Nội bộ & Bên ngoài"]
        direction TB
        S1["6 Bảng Nội bộ CSV (3.599.958 dòng)\ntrip_requests · driver_shifts · drivers\nzones · weather_hourly · events"]
        S2["4 Bảng Dữ liệu Ngoài (80 dòng)\nThị trường · 10 Quận ngập TP.HCM\nLịch Lễ/Tết 2024-2025 · Chính sách TX"]
    end

    subgraph ETL["2. Kiểm toán & Làm sạch (Python Pipeline - 27s)"]
        direction TB
        E1["Kiểm toán 10 nhóm bệnh dữ liệu\nLoại 4.000 trùng · Sửa 1.203 cước âm\nChuẩn hóa z1-z30 · Sửa 2.899 giờ phút"]
        E2{"Kiểm định QA tự động\n0 lỗi khóa ngoại?\nTổng dòng khớp 100%?"}
        E3["Cảnh báo Data Engineer\nChặn xuất bản dữ liệu bẩn"]
    end

    subgraph DW["3. Kho Dữ liệu Sạch (.parquet - 78,5 MB)"]
        direction TB
        P1["trips_clean.parquet\n(2.051.473 dòng · Q1, Q3, Q4)"]
        P2["zone_hour_panel.parquet\n(526.320 ô 30 khu x 24h · Q1, Q2, Q5, Q7, Q8)"]
        P3["driver_cohort.parquet\n(8.400 tài xế · 5.389 TX mới · Q6)"]
    end

    subgraph ML["4. Mô hình Học máy & Chẩn đoán"]
        direction TB
        M1["Mô hình Dự báo Cầu 7 ngày\nLightGBM L1 (WAPE 20,67%)\nXuất driver_dispatch_plan_7d.csv"]
        M2["Mô hình Xác suất Khách hủy\nLightGBM sạch rò rỉ (AUC 0,6388)\nSHAP/PDP: ETA > 8p & Surge > 1,5x"]
        M3["Chẩn đoán Thống kê Q1-Q8\nKaplan-Meier · Cox PH · What-If\nXuất step5_diagnostic_results.json"]
    end

    subgraph APP["5. Lớp Ứng dụng Vận hành (Be Mobility Studio)"]
        direction TB
        A1["Web Dashboard 3 Trang (BG6)\n5 JSON nhẹ 501 KB · Tải < 0,3 giây\nĐiều phối ngày mai trong < 2 phút"]
        A2["Trợ lý AI Điều phối (BG7)\n4 Python Tools truy vấn Parquet\nGuardrails 0% bịa số (30/30 PASS)"]
    end

    S1 --> E1
    S2 --> E1
    E1 --> E2
    E2 -- "Không đạt QA" --> E3
    E2 -- "Đạt 14/14 QA PASS" --> P1
    E2 -- "Đạt 14/14 QA PASS" --> P2
    E2 -- "Đạt 14/14 QA PASS" --> P3

    P1 --> M2
    P1 --> M3
    P2 --> M1
    P2 --> M3
    P3 --> M3

    M1 --> A1
    M2 --> A1
    M3 --> A1
    P1 --> A2
    P2 --> A2
    P3 --> A2
    M1 --> A2
    M3 --> A2
```

---

### 2.2. Sơ đồ 2 — Flowchart Quy trình Điều phối Tài xế Hằng ngày (Có nhánh Lỗi dữ liệu & Human-in-the-loop)

Quy trình chạy tự động lúc **18h00 ngày T-1** (lập lịch nền ngày mai) và cập nhật nhanh tại **T-2 giờ** (bắt sốc mưa/sự kiện). Điểm cốt lõi là hai cơ chế an toàn bắt buộc: **(1) Nhánh lỗi dữ liệu** khi API thời tiết/lịch sự kiện thiếu hoặc bất thường, và **(2) Nhánh Human-in-the-loop** khi số tài xế cần bổ sung hoặc ngân sách thưởng vượt ngưỡng tự động duyệt.

```mermaid
flowchart TD
    START(["Bắt đầu: Lịch chạy 18h00 T-1\nhoặc Cập nhật Radar T-2h"]) --> ING["Thu thập dữ liệu đầu vào\nCầu 4 tuần gần nhất · Dự báo mưa · Lịch sự kiện"]
    ING --> DQ{"Kiểm tra chất lượng đầu vào\nAPI Thời tiết/Cầu đủ 30 khu?\nKhông NULL / không âm?"}

    %% Nhánh lỗi dữ liệu
    DQ -- "Lỗi / Thiếu dữ liệu" --> ERR1["Ghi log cảnh báo Data Error\nGắn cờ is_data_degraded = 1"]
    ERR1 --> ERR2["Kích hoạt dự phòng an toàn\nNội suy mưa trạm gần nhất hoặc\ndùng Baseline trung bình 4 tuần"]
    ERR2 --> HITL_ERR["Chuyển Nhân viên Điều phối kiểm tra\nĐối chiếu radar mưa / camera giao thông"]

    %% Nhánh bình thường
    DQ -- "Dữ liệu sạch 100%" --> FC["Chạy LightGBM Dự báo cầu 7 ngày\n(30 khu vực x 8 khung 3 giờ)"]
    FC --> SCALE["Quy đổi cầu 100% (Nhân hệ số mẫu x5)\nTính số TX đồng thời cần có theo năng suất\n(0,50 - 1,29 chuyến/giờ/TX tùy loại khu & khung)"]
    SCALE --> GAP["Tính chênh lệch Cung - Cầu\nTX cần bổ sung = ceil(TX cần - TX nền trung bình)"]

    GAP --> NEED{"Kiểm tra ngưỡng thiếu xe\nTX cần bổ sung > 0\nhoặc NDR dự báo >= 8%?"}
    NEED -- "Không thiếu xe" --> MON["Giữ cấu hình điều phối mặc định\nTiếp tục theo dõi thời gian thực"]
    MON --> END_OK(["Kết thúc ca lập lịch"])

    NEED -- "Có thiếu xe" --> SAFE{"Kiểm tra ngưỡng tự động duyệt\nBổ sung <= 15 TX/ô VÀ\nKhông vượt trần ngân sách ca\nVÀ không có sốc sự kiện/ngập cực đoan?"}

    %% Nhánh Human-in-the-loop
    SAFE -- "Vượt ngưỡng / Sốc cực đoan" --> HITL["Chuyển Trưởng ca Điều phối duyệt\n(Human-in-the-loop)\nXem Top 5 điểm nóng trên Dashboard BG6"]
    HITL_ERR --> HITL
    HITL --> DEC{"Trưởng ca phê duyệt\nphương án điều chỉnh?"}
    DEC -- "Điều chỉnh mức thưởng / Trần Surge 1,5x" --> PUSH["Gửi thông báo đẩy + Gói thưởng vùng\ntới tài xế vùng lân cận (bán kính 3-5 km)"]
    DEC -- "Hoãn / Chỉ giám sát" --> MON

    %% Nhánh tự động duyệt
    SAFE -- "Trong ngưỡng an toàn" --> PUSH
    PUSH --> TRACK["Giám sát tỷ lệ nhận lệnh, ETA (<= 8p),\nSurge (<= 1,5x) & NDR sau 60 phút"]
    TRACK --> END_OK
```

---

### 2.3. Sơ đồ 3 — Flowchart Kiến trúc AI Agent Trợ lý Điều phối Chống bịa số (BG7)

Sơ đồ thể hiện cơ chế tách biệt hoàn toàn lớp tính toán (`4 Python Tools` đọc trực tiếp `.parquet`/`.csv`) khỏi lớp ngôn ngữ (`Gemini 2.5 Flash` + fallback tất định), đảm bảo **0% bịa số** và **100% chặn câu bẫy bảo mật**.

```mermaid
flowchart TD
    U(["Người dùng Điều phối / Quản lý\nNhập câu hỏi tiếng Việt trên Web App"]) --> NORM["Chuẩn hóa câu hỏi\nNhận diện từ khóa khu vực (Z01-Z30),\nkhung giờ, giai đoạn 2024-2025"]
    NORM --> GUARD{"Lá chắn Phạm vi & Bảo mật (Guardrail)\nCó hỏi PII (SĐT, tên, ID tài xế/khách),\nngoài TP.HCM, ngoài 2024-2025\nhay cam kết giá tương lai không?"}

    %% Nhánh từ chối bảo mật / ngoài phạm vi
    GUARD -- "Vi phạm / Ngoài phạm vi" --> REFUSE["NHÁNH TỪ CHỐI CHUẨN (status: REFUSED)\nTừ chối lịch sự, nêu rõ lý do bảo mật/phạm vi\nvà gợi ý 2-3 câu hỏi hợp lệ trong TP.HCM 2024-2025"]
    REFUSE --> OUT_REF(["Trả phản hồi + Thẻ Bằng chứng Guardrail\n(0 số liệu bịa đặt)"])

    %% Nhánh hợp lệ -> Phân loại ý định
    GUARD -- "Hợp lệ trong phạm vi" --> ROUTE{"Phân loại ý định (Intent Router)\nChọn 1 trong 4 Tool chuyên biệt"}

    ROUTE -- "Tra cứu KPI / Số liệu" --> T1["Tool 1: query_metrics\nTruy vấn zone_hour_panel, trips_clean,\ndriver_cohort (FR, NDR, RCR, ETA, KM)"]
    ROUTE -- "So sánh 2 nhóm / giai đoạn" --> T2["Tool 2: compare_segments\nTính song song 2 phân khúc +\nchênh lệch tuyệt đối (điểm %) & tương đối (%)"]
    ROUTE -- "Dự báo Q4 & Điều phối 7 ngày" --> T3["Tool 3: get_forecast_and_dispatch\nĐọc driver_dispatch_plan_7d.csv &\nstep4_forecast_metrics.json (WAPE, Top 5)"]
    ROUTE -- "Giải thích hủy cao / Ngưỡng gãy" --> T4["Tool 4: explain_high_cancellation\nĐọc SHAP/PDP, bảng chéo ETA x Surge\nvà danh sách 5 tiểu vùng ngập nặng"]

    T1 --> EMPTY{"Kiểm tra kết quả Tool\nBản ghi > 0 và không NULL?"}
    T2 --> EMPTY
    T3 --> EMPTY
    T4 --> EMPTY

    EMPTY -- "Rỗng / Không đủ dữ liệu" --> NODATA["Báo rõ 'Không đủ dữ liệu trong phạm vi lọc'\nTUYỆT ĐỐI không tự đoán số"]
    NODATA --> OUT_OK(["Hiển thị câu trả lời trên Chat UI\nkèm Thẻ Bằng chứng mở rộng JSON gốc"])

    EMPTY -- "Có số liệu gốc hợp lệ" --> VERIFY["Chốt JSON Bằng chứng gốc\n(source_tables, filter_scope, record_count)"]
    VERIFY --> LLM{"Có bật Gemini 2.5 Flash\nvà kết nối API ổn định?"}
    LLM -- "Có" --> GEM["Gemini diễn đạt tiếng Việt\nSystem Prompt cứng: chỉ trích số từ JSON Tool"]
    LLM -- "Không / Lỗi mạng / Vượt hạn mức" --> DET["Bộ diễn đạt tất định (Deterministic Fallback)\nĐịnh dạng trực tiếp từ JSON Tool (0% sai số)"]
    GEM --> POST["Hậu kiểm chống bịa số\nĐảm bảo mọi số khớp JSON Tool"]
    POST --> OUT_OK
    DET --> OUT_OK
```

---

### 2.4. Sơ đồ 4 — Swimlane Quy trình Vận hành Định kỳ Ứng phó Sốc Mưa / Sự kiện (4 Làn)

Sơ đồ phân định rõ trách nhiệm phối hợp giữa **4 bên** từ thời điểm phát tín hiệu cảnh báo (`T-2h`) đến lúc hoàn tất chuyến xe và khép vòng đo lường hiệu quả (`T+1h`).

```mermaid
flowchart TD
    subgraph L1["Làn 1: Hệ thống Cảnh báo Thời tiết, Sự kiện & Dự báo"]
        W1["T-2h: Phát hiện mưa lớn (>= 15 mm/h)\ntại 5 vùng ngập (Z09, Z11, Z19, Z21, Z29)\nhoặc lịch tan sự kiện (Z01, Z13)"]
        W2["Chạy lại dự báo LightGBM & tính\nsố tài xế cần bổ sung (+N tài xế)"]
        W3["T+1h: Tự động tổng hợp FR, NDR,\nETA trung vị, Surge & cập nhật Dashboard BG6"]
    end

    subgraph L2["Làn 2: Đội Điều phối Vận hành (Ops Team)"]
        O1["Nhận cảnh báo trên Dashboard Trang 1\nKiểm tra Top 5 điểm nóng (< 2 phút)"]
        O2{"Mức thiếu xe vượt ngưỡng\nhoặc dữ liệu thời tiết bất thường?"}
        O3["Duyệt gói thưởng điểm nóng (15-25k/chuyến)\nKích hoạt Trần mềm Surge 1,5x vùng ngập"]
        O4["Gửi lệnh điều phối vùng lân cận\nvà ghim điểm đón khô ráo/ngoài vòng rào"]
        O5["Đánh giá sau ca & tinh chỉnh\nngưỡng thưởng cho chu kỳ tiếp theo"]
    end

    subgraph L3["Làn 3: Đối tác Tài xế Be (Driver App)"]
        D1["Nhận thông báo đẩy + bản đồ nhiệt thưởng\n(Hiển thị rõ thưởng cộng thêm & lộ trình tránh ngập)"]
        D2{"Tài xế chấp nhận\ndi chuyển tới điểm nóng?"}
        D3["Di chuyển vào vùng đệm thiếu xe\nvà bật sẵn sàng nhận cuốc (ETA <= 8p)"]
        D4["Nhận cuốc, đón khách đúng điểm hẹn\nvà nhận thưởng tự động vào ví"]
    end

    subgraph L4["Làn 4: Khách hàng (Rider App)"]
        C1["Mở app đặt xe giờ mưa / tan sự kiện"]
        C2["Nhận ước tính ETA <= 8 phút\nvà hệ số giá kiểm soát <= 1,5x"]
        C3{"Chấp nhận đặt\nvà giữ cuốc xe?"}
        C4["Lên xe & hoàn thành chuyến an toàn"]
        C5["Hủy chuyến / Bỏ app sang đối thủ\n(Ghi nhận vào log thất thoát)"]
    end

    W1 --> W2
    W2 --> O1
    O1 --> O2
    O2 -- "Có (Human-in-the-loop)" --> O3
    O2 -- "Không (Tự động duyệt)" --> O4
    O3 --> O4
    O4 --> D1
    D1 --> D2
    D2 -- "Có" --> D3
    D2 -- "Từ chối" --> O1
    D3 --> C1
    C1 --> C2
    C2 --> C3
    C3 -- "Hoàn thành" --> D4
    D4 --> C4
    C3 -- "Hủy / Không có xe" --> C5
    C4 --> W3
    C5 --> W3
    W3 --> O5
```

---

## 3. Mô phỏng 2 Kịch bản Vận hành Bằng Dữ liệu Thật của Dự án

Toàn bộ con số dưới đây được trích xuất **100% nguyên bản** từ `data/processed/driver_dispatch_plan_7d.csv`, `data/processed/zone_hour_panel.parquet` và `data/raw/events.csv`.

### 3.1. Kịch bản 1 (Bình thường) — Ngày thường có mưa chiều tại điểm ngập nặng (`Z19` – Quận 7 – Tân Thuận)

- **Bối cảnh thật:** **Thứ Hai, ngày 06/10/2025**, khung **`B5` (15h00–18h00)** tại **`Z19` (Quận 7 – Tân Thuận)** — một trong 5 tiểu vùng ngập nặng (`Z09, Z11, Z19, Z21, Z29`) có mức tăng thiếu xe khi mưa cao gấp **4,5 lần** phần còn lại TP.HCM (`+7,21` điểm % so với `+1,60` điểm %, Mann-Whitney `p = 0,00028`). Vào lúc `15h00`, lượng mưa đo được đạt **`23,6 mm`** (mưa to), nhiệt độ hạ xuống `27,7°C`.
- *(Tham chiếu ca mưa rất to liền kề ngay tối hôm trước — Chủ Nhật `05/10/2025`, `B6` `18h00–21h00` cũng tại `Z19`: mưa đạt `23,3 mm` lúc 18h và `34,8 mm` lúc 19h, ETA trung vị vọt lên `7,90` phút sát ngưỡng gãy `8,0` phút; LightGBM dự báo `129,9` yêu cầu 100% và đề xuất **`+19` tài xế**, thực tế xảy ra `125` yêu cầu & `15` chuyến không có tài xế).*

| Bước trong Sơ đồ | Nút xử lý đi qua | Dữ liệu thật ghi nhận (`Z19` · `06/10/2025` · `B5: 15h–18h`) | Quyết định / Đầu ra của hệ thống |
|---|---|---|---|
| **1. Tín hiệu đầu vào** | Sơ đồ 2 (`ING` → `DQ`) & Sơ đồ 4 (`W1`) | `weather_hourly`: mưa `23,6 mm` lúc 15h (`is_rain_any = 1`, `is_event = 0`), đủ 30/30 khu, 0 NULL | **Đạt chất lượng đầu vào** → đi thẳng nhánh chuẩn (không kích hoạt nhánh lỗi). |
| **2. Dự báo & Quy đổi ×5** | Sơ đồ 2 (`FC` → `SCALE`) | LightGBM dự báo mẫu 20%: **`17,73` yêu cầu** → quy đổi 100% (`×5`): **`88,6` yêu cầu/3h**. Năng suất khung `B5` Nội thành: **`0,615` chuyến/giờ/TX** | Tính toán: cần `129,59` giờ tài xế = **`43,20` tài xế đồng thời** để giữ mục tiêu hoàn thành 90%. |
| **3. Đối chiếu Cung & Ngưỡng duyệt** | Sơ đồ 2 (`GAP` → `NEED` → `SAFE`) | Cung nền trung bình: **`39,06` TX** → chênh lệch: **`+5` tài xế** (`ceil(43,20 - 39,06)`). Vì `5 ≤ 15` TX/ô và không có cờ lỗi dữ liệu | **Tự động duyệt** (không cần chờ Trưởng ca) → đẩy ngay lệnh kích cầu từ `13h00` (T-2h). |
| **4. Triển khai tới Tài xế & Khách** | Sơ đồ 4 (`O4` → `D1–D4` → `C1–C4`) | Gửi thông báo thưởng điểm nóng `+15.000 VNĐ/chuyến` tới tài xế ở `Z18` (Phú Mỹ Hưng — nơi cung dư thừa, NDR chỉ 5,59%) và `Z06` (Quận 4) | Giữ số tài xế hoạt động thực tế ở `Z19` tăng từ `42` (15h) → `49` (16h) → `56` (17h), giữ `median_eta_min` ổn định ở **`3,35–4,70` phút** (`< 8,0` phút) và `mean_surge = 1,00×`. |
| **5. Đo lường sau ca (T+1h)** | Sơ đồ 4 (`W3` → `O5`) | Thực tế 3 giờ ghi nhận **`23` yêu cầu mẫu (`= 115` yêu cầu 100%)**: hoàn thành **`20/23` (`86,96%`)**, khách hủy `2` (`8,70%`), không có tài xế chỉ **`1` yêu cầu (`= 5` chuyến 100%, phát sinh lúc 17h)**. Riêng lúc mưa to 15h–16h đạt **`0%` không có tài xế** | Khép vòng phản hồi: ghi nhận cầu thực tế (`115`) vượt dự báo (`88,6`) do mưa dồn cục bộ 15h → cập nhật trọng số độ trễ mưa cho mô hình tuần sau. |

---

### 3.2. Kịch bản 2 (Ngoại lệ) — Kích hoạt nhánh Lỗi dữ liệu & Nhánh Human-in-the-loop

Để kiểm chứng cả **2 nhánh ngoại lệ bắt buộc** của Sơ đồ 2 (lỗi dữ liệu thời tiết và sốc sự kiện vượt ngưỡng), hệ thống được mô phỏng qua **2 tình huống thật** trích xuất từ dữ liệu lịch sử tại **`Z01` (Quận 1 – Bến Thành)**:

#### Kịch bản 2A — Thiếu dữ liệu thời tiết đột xuất ngay giờ cao điểm (`12/09/2024`, `18h00`, `Z01`)
- **Dữ liệu thật:** Tại `Z01` lúc `17h00`, lượng mưa = `0,0 mm`. Đúng giờ cao điểm **`18h00`**, trạm đo `weather_hourly` trả về **`NULL` (mất tín hiệu)** (`is_rain_imputed = 1`, thực chất cơn mưa lớn đang đổ xuống vì `19h00` trạm phục hồi đo được **`21,1 mm`**; giá trị nội suy tuyến tính sau đó là `10,55 mm`).
- **Đường đi qua Sơ đồ 2:**
  1. Nút `DQ` phát hiện `rain_mm IS NULL` tại cụm thời tiết Trung tâm → lập tức rẽ sang **Nhánh Lỗi dữ liệu (`ERR1` → `ERR2` → `HITL_ERR`)**.
  2. Hệ thống **không** cho phép LightGBM tự chạy với giá trị `rain_mm = 0` (vì sẽ dự báo thiếu nghiêm trọng khi trời thực sự đang mưa to), mà gắn cờ `is_data_degraded = 1`, nội suy tạm từ trạm lân cận và đẩy cảnh báo đỏ lên màn hình **Nhân viên Điều phối (`HITL`)**.
  3. **Hậu quả nếu không có nhánh ngoại lệ (theo dữ liệu lịch sử chưa có hệ thống):** Cầu lúc `18h00` bùng nổ lên **`32` yêu cầu mẫu (`= 160` yêu cầu 100%)**, cung chỉ có **`27` tài xế** → **`8` yêu cầu không có tài xế (`= 40` chuyến 100%, NDR = `25,00%`)**, `mean_surge` tăng lên `1,20×`.
  4. **Can thiệp khi có Sơ đồ 2:** Nhân viên Điều phối kiểm tra radar thời tiết xác nhận mưa to tại Quận 1, phê duyệt điều động nóng **`+12` tài xế** từ `Z02` (Đa Kao) và `Z03` (Quận 3) sang `Z01` trước khi NDR vượt 15%.

#### Kịch bản 2B — Sự kiện lớn tan muộn gây sốc cầu vượt ngưỡng (`13/09/2025`, `EV133`, `Z01`)
- **Dữ liệu thật:** Sự kiện **`EV133` — "Lễ hội Ánh Sáng 2025"** tại **Phố đi bộ Nguyễn Huệ (`Z01`)**, quy mô **`35.000` khách**, lịch kết thúc **`22:00`** nhưng dòng khách tỏa ra kéo dài sang **`23:00`**.
  - Lúc `21h00` (trước khi tan): `10` yêu cầu mẫu (`= 50` yêu cầu 100%), `24` tài xế, **`0%` không có tài xế**, `mean_surge = 1,03×`.
  - Lúc **`22h00` (tan sự kiện)**: Cầu nhảy dựng **6,2 lần** lên **`62` yêu cầu mẫu (`= 310` yêu cầu 100%)**, trong khi cung tụt xuống chỉ còn **`15` tài xế** → **`23` yêu cầu không có tài xế (`= 115` chuyến 100%, NDR = `37,10%`)**, **`mean_surge = 1,68×`** (vượt ngưỡng gãy hủy chuyến `1,5×`!).
  - Lúc **`23h00` (dư chấn tan trễ)**: Vẫn còn **`26` yêu cầu mẫu (`= 130` yêu cầu 100%)**, chỉ còn **`9` tài xế** → **`11` yêu cầu không có tài xế (`= 55` chuyến 100%, NDR vọt `42,31%`)**, `mean_surge = 1,38×`.
- **Đường đi qua Sơ đồ 2 & Sơ đồ 3 (AI Agent):**
  1. Ở Sơ đồ 2 (`GAP` → `SAFE`): Mức cần bổ sung cho 2 giờ `22h–23h` (`440` yêu cầu 100% / 2 giờ) vượt xa ngưỡng tự động duyệt (`> 15` TX/ô, cần điều động khẩn **`+35` đến `+45` tài xế**). Hệ thống lập tức chuyển nhánh **Human-in-the-loop (`HITL`)** lên Trưởng ca Điều phối.
  2. Trưởng ca tra nhanh **Trợ lý AI Điều phối (Sơ đồ 3 — Tool 4 `explain_high_cancellation`)** để xác nhận điểm nóng `Z01` có `Surge = 1,68× > 1,5×` và mức NDR lịch sử khung tan sự kiện `Z01` lên tới `36,19%`.
  3. Trưởng ca phê duyệt (`DEC` → `PUSH`): (i) Mở gói thưởng đặc biệt khung đêm `+25.000 VNĐ/chuyến` cho tài xế đứng chờ ngoài vòng rào Nguyễn Huệ – Hàm Nghi – Đồng Khởi từ `21h30` kéo dài đến `23h30` (phủ luôn dư chấn tan trễ `23h`); (ii) Áp **Trần mềm Surge `1,5×`** kết hợp điều phối hàng đợi ảo (virtual queue) để ngăn khách hủy hàng loạt.

---

## 4. Điểm kiểm soát chất lượng luồng xử lý (SLA Vận hành)

| Luồng xử lý | Tần suất chạy | SLA Độ trễ | Cơ chế tự bảo vệ (Fail-safe) |
|---|---|---|---|
| **Sơ đồ 1 (ETL → Parquet)** | Hằng ngày `02h00` | `< 60 giây` (thực đo `27,0s`) | Chặn xuất bản nếu bất kỳ kiểm thử nào trong `test_step3_cleaning.py` (14/14) FAIL |
| **Sơ đồ 2 (Điều phối 7 ngày & T-2h)** | `18h00` hằng ngày + T-2h | `< 2 phút` tra cứu Top 5 | Nhánh dự phòng nội suy khi API mưa NULL + Human-in-the-loop khi cần `> 15` TX/ô |
| **Sơ đồ 3 (AI Agent 4 Tools)** | Thời gian thực (On-demand) | `< 1 giây` (thực đo `195,2 ms`) | Guardrail chặn 5/5 nhóm câu bẫy + Fallback tất định 0% bịa số khi Gemini API lỗi |
| **Sơ đồ 4 (Đo lường hậu ca)** | `T+1h` sau khung cao điểm | Tự động cập nhật Dashboard | So sánh FR/NDR/ETA thực tế vs mục tiêu; lưu log chuẩn cho thí nghiệm Switchback |
