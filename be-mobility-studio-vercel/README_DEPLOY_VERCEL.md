# Be Mobility Studio — Gói Triển khai Độc lập cho Vercel (DA301 – Đề 05)

Thư mục này đã được đóng gói hoàn chỉnh (**~29 MB**, mọi tệp đều `< 12 MB`, đạt chuẩn giới hạn GitHub & Vercel Python Fluid Compute) để triển khai trực tiếp lên **Vercel**:

- **Frontend (`public/`):** Toàn bộ Web App `Be Mobility Studio` (Trang Chủ + Hạng mục A–H, Dashboard 3 trang, Trình chiếu 7 Slide PowerPoint HD, ảnh avatar Be Co-Pilot, và toàn bộ tài liệu/biểu đồ `/docs-assets/`).
- **Backend AI Agent (`app.py` + `pyproject.toml`):** 1 Vercel Python FastAPI Entrypoint (`app:app`) chạy trọn vẹn `BeDispatchAgent` (4 Tools truy vấn Parquet sạch `2.051.473` dòng + Guardrails 0% bịa số) cho `/api/agent/chat` và `/api/agent/health`.

---

## Cách 1 — Đẩy lên Vercel qua GitHub (Khuyên dùng, không cần cài CLI)

1. Tạo một repository mới trên GitHub (ví dụ: `be-mobility-studio`).
2. Tải / đẩy **toàn bộ nội dung bên trong thư mục `be-mobility-studio-vercel/`** lên nhánh `main` của repo đó *(lưu ý: `app.py`, `pyproject.toml`, `vercel.json`, `requirements.txt`, `public/` phải nằm ngay ở thư mục gốc của repo; nếu trước đó có thư mục `api/` cũ thì hãy xóa đi)*.
3. Đăng nhập [vercel.com](https://vercel.com) → chọn **Add New… → Project** → chọn repo GitHub vừa tạo (Vercel tự nhận diện **FastAPI** qua `pyproject.toml`).
4. Tại mục **Environment Variables**, thêm 2 biến (tùy chọn — nếu không thêm, AI Agent vẫn hoạt động 100% bằng bộ diễn đạt tất định chống bịa số):
   - `GEMINI_API_KEY` = *(API key Gemini của bạn)*
   - `GEMINI_MODEL` = `gemini-2.5-flash`
5. Giữ nguyên **Framework Preset: Other** và bấm **Deploy** → hoàn tất sau ~1–2 phút!

## Cách 2 — Deploy trực tiếp bằng Vercel CLI

```bash
cd be-mobility-studio-vercel
npx vercel --prod
```

## Tài khoản Đăng nhập Demo trên Web
- **Giám đốc Vận hành:** `admin@be.com.vn` / `be2025`
- **Nhân viên Điều phối:** `ops@be.com.vn` / `be2025`
