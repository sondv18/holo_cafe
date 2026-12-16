# HOLO Cafe — ghi chú cho Claude

- Phần mềm quản lý quán cafe / trà sữa / nước ép. **Bản 0.1 = MVP Giai đoạn 1** (`docs/release-notes/v0.1.0.md`); đặc tả ở `docs/`.
- 4 lõi: **đơn/đồ uống — bàn & khu vực — quầy pha chế (BDS) — giao đồ & thanh toán**. Mỗi ly theo dõi
  số lượng theo trạng thái (`qty`/`made_qty`/`served_qty`/`void_qty`), không dùng một trạng thái cho cả
  dòng. Hai ly khác size/đường/đá/topping là hai dòng riêng (BR‑01). Nghiệp vụ & mã quy tắc (BR) ở
  `docs/02-dac-ta.md`.
- Khác HOLO Eat: thêm lớp **`orders`** làm đơn vị trung tâm (hình thức phục vụ, số nhận đồ, trạng thái
  thanh toán riêng; nhiều đơn trả riêng cùng bàn — BR‑19); **size** (`product_variants`); **nhóm tùy
  chọn dùng chung** (`option_groups`); **thanh toán độc lập pha chế** (trả trước phổ biến); **tem cốc**
  và **màn gọi số nhận đồ**.
- Dựng từ khuôn HOLO Eat (`D:/ai_code/holo_eat`) → khuôn gốc `D:/ai_code/content_holoai/docs/KHUON-DU-AN.md`.
  Monorepo pnpm: `apps/server` (Fastify 5 + node:sqlite), `apps/web` (React 19 + Vite + Tailwind 4),
  `packages/shared` (alias `@cafe/shared`).
- Tên kỹ thuật `CafeHoloAI`; tiền tố biến `CF_`; cổng 47970; repo `sondv18/holo_cafe`. Xem `docs/03-ke-hoach.md`.
- Node 26 portable trên máy dev: `export PATH="/d/ai_code/pos_local/.tools/node:$PATH"`.
- Trước khi commit: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
- Tiền lưu số nguyên đồng; thời gian lưu mili-giây UTC. Realtime qua SSE. Migration chỉ thêm mới.
- Giấy phép & miễn trừ bắt buộc theo mục 9 khuôn (MIEN-TRU-TRACH-NHIEM / DIEU-KHOAN-BO-SUNG / SECURITY
  + ô đồng ý Thiết lập lần đầu). Không nhúng khóa/mật khẩu mặc định vào mã.
