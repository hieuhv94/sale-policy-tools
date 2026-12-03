-- `0322` — ĐĂNG KÝ KINH DOANH: chủ và mục đích tệp mới cho ẢNH GIẤY ĐKKD.
--
-- TỆP RIÊNG vì giá trị enum vừa `ADD VALUE` không dùng được trong CÙNG transaction (bẫy `0225`), mà
-- `migrate.sh` chạy mỗi tệp trong một transaction. `0147` dùng hai giá trị này để chuyển tệp *Giấy đăng ký kinh
-- doanh* của hồ sơ pháp lý sang ĐKKD.
ALTER TYPE doc.owner_kind ADD VALUE IF NOT EXISTS 'DKKD';
ALTER TYPE doc.file_purpose ADD VALUE IF NOT EXISTS 'DKKD';
