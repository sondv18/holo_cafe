# 03 · Kế hoạch xây dựng — HOLO Cafe

Nguyên tắc:
- **Dựng từ khuôn HOLO**: sao chép **HOLO Eat** (anh em gần nhất), giữ đăng nhập, phân quyền, i18n,
  giao diện sáng / tối & màu, launcher Windows, bộ cài, Docker, CI và ba lõi bàn – đơn – màn chế biến;
  đổi "bếp" → "quầy pha chế", bổ sung phần cafe: hình thức phục vụ, `orders`, size, nhóm tùy chọn dùng
  chung, số nhận đồ, tem cốc.
- **Mỗi giai đoạn kết thúc bằng một bản dùng được.**
- Quy tắc nghiệp vụ lấy theo mã trong `02-dac-ta.md`; test đặt tên theo mã (ví dụ `BR-19 trả riêng cùng bàn`).
- Giấy phép & miễn trừ bắt buộc theo khuôn (mục 9 `KHUON-DU-AN.md`): `MIEN-TRU-TRACH-NHIEM.md`,
  `DIEU-KHOAN-BO-SUNG.md`, `SECURITY.md`, ô đồng ý ở màn Thiết lập lần đầu.

## Tên

| | Giá trị |
|---|---|
| Tên hiển thị | HOLO Cafe |
| Tên kỹ thuật (exe, thư mục dữ liệu, registry, mutex) | `CafeHoloAI` |
| Repo | GitHub `sondv18/holo_cafe` — https://github.com/sondv18/holo_cafe (thư mục máy `D:/ai_code/holo_cafe`) |
| Thư mục dữ liệu Windows | `%LOCALAPPDATA%\CafeHoloAI\data` |
| Tiền tố biến môi trường | `CF_` (ví dụ `CF_DATA_DIR`, `CF_WEB_DIR`, `CF_PORT`, `CF_MODE`, `CF_ALLOW_LAN`, `CF_PUBLIC_HOSTS`) |
| Khóa localStorage | `cf.` (`cf.lang`, `cf.mode`, `cf.accent`, `cf.menu`, `cf.nav`) |
| Gói | `@cafe/shared`, `@cafe/web`, `@cafe/server` |
| Cổng mặc định | 47970 (content 47900 · pos 47820 · salon 47950 · eat 47960) |
| Ảnh Docker | `ghcr.io/sondv18/holo_cafe` |

> Đã phát hành thì **không đổi tên kỹ thuật** (thư mục dữ liệu, exe, registry) — máy đã cài sẽ mất dữ
> liệu. Chỉ đổi tên hiển thị.

## Giai đoạn 0 — Dựng khung

- Sao chép khung HOLO Eat → đổi tên theo bảng trên; bỏ phần riêng của quán ăn không dùng.
- Menu: Tổng quan, Sơ đồ bàn, POS / Order, Quầy pha chế, Ra đồ & gọi số, Thực đơn, Khu vực & bàn,
  Nhân viên, Cài đặt.
- Vai trò owner / manager / cashier / waiter / **barista** / busser và bảng quyền mục 9 của `02-dac-ta.md`.

**Xong khi:** typecheck, lint, test, build qua; chạy được bằng exe và Docker; đăng nhập được.

## Giai đoạn 1 — MVP bốn lõi → bản 0.1

| STT | Màn hình | Ghi chú |
|---|---|---|
| 1 | Dashboard / Tổng quan | doanh thu, đơn, ly bán, giá trị đơn TB, bàn đang dùng, ly chờ pha, theo giờ, bán chạy |
| 2 | Quản lý khu vực | khu vực, sắp xếp |
| 3 | Sơ đồ bàn | trạng thái suy ra; chuyển / ghép / tách / dọn / khóa bàn |
| 4 | POS bán tại quầy | `tai_quay` / `tu_nhan` / `mang_ve`, trả trước |
| 5 | Order tại bàn | `tai_ban`, gọi theo đợt |
| 6 | Danh mục đồ uống & đồ ăn | nhóm, món, trạm, còn / hết |
| 7 | Quản lý size & topping | `product_variants`, nhóm tùy chọn dùng chung |
| 8 | Cấu hình đường / đá / tùy chọn | `option_groups` (single / multi, required, min–max) |
| 9 | Màn pha chế theo đơn | BDS |
| 10 | Màn pha chế theo bàn / theo món | BDS, gộp theo mẻ |
| 11 | Màn giao đồ | xác nhận ra đồ theo hình thức |
| 12 | Màn gọi số nhận đồ (TV) | SSE + âm báo |
| 13 | In tem cốc | 1 tem / ly, in lại không phát sinh pha (BR‑12) |
| 14 | Thanh toán & in hóa đơn | cash / transfer / qr / card, từng phần, hoàn tiền |
| 15 | Lịch sử đơn hàng | |
| 16 | Chuyển / ghép / dọn bàn | giải phóng bàn độc lập thanh toán (BR‑04) |
| 17 | Nhân viên & phân quyền | |
| 18 | Báo cáo doanh thu | tổng quan |

Quy tắc trọng tâm MVP: tách dòng theo tùy chọn (BR‑01), `client_key` chống trùng (BR‑14), nhiều đơn trả
riêng cùng bàn (BR‑19), trả trước độc lập pha chế (BR‑04/BR‑16/BR‑20), ra đồ từng phần (BR‑10).

**Xong khi:** một ca của quán chạy trọn: bán tại quầy trả trước + gọi số, order tại bàn trả sau, pha chế
theo ba chế độ, in tem, gọi thêm, hủy một ly, thanh toán nhiều hình thức, dọn bàn; số liệu đúng trên cả
máy quầy, điện thoại và màn TV gọi số qua Wi‑Fi. Có `tests/*` đặt tên theo mã BR.

## Giai đoạn 2 — Ca, kho, công thức, khách hàng → bản 0.2

1. Mở / đóng ca & đối soát tiền; cảnh báo đơn chưa giao khi đóng ca (BR‑17).
2. Kho nguyên liệu + quy đổi đơn vị; công thức pha chế theo size / nóng–lạnh; giá vốn & lãi gộp;
   trừ kho khi pha xong, ghi hao hụt pha lại (BR‑06); kiểm kê.
3. Sơ chế theo mẻ (trà cốt, cafe cốt, nước đường, trân châu).
4. Khách hàng & tích điểm; khuyến mãi & voucher; khung giờ vàng, combo, thẻ lượt.
5. Tách / gộp hóa đơn; thu chi & báo cáo mở rộng (nhân viên, ca, khu vực, hình thức, giá vốn).
6. In phiếu pha chế / hóa đơn K80 / K58 (dùng lại phần in HOLO POS); nhiều trạm pha chế.

## Giai đoạn 3 — Hoàn thiện & phát hành → bản 1.0

- Khách tự order bằng QR tại bàn; đơn giao hàng (BR‑09); tích hợp GrabFood / ShopeeFood; nhiều chi
  nhánh (bản VPS).
- Hướng dẫn nhanh, trang hướng dẫn sử dụng, video giới thiệu; dữ liệu mẫu + nút xóa.
- Kiểm thử trên quán thật ít nhất một tuần; phát hành `v1.0.0`: Setup.exe, portable.zip, Docker, `install.sh`.

## Để sau 1.0

Màn hình khách (customer display), đặt đồ trước, app điện thoại cho khách, kết nối HOLO POS cho hàng hóa
có tồn kho, đồng bộ nhiều chi nhánh thời gian thực.
