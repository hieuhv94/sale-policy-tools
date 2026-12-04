-- 0150 — `0328`: chủ tệp TẠM — ảnh giấy ĐKKD tải lên NGAY khi chọn trong hộp, chuyển chủ sang ĐKKD lúc Lưu.
--
-- Chốt 04/12 (xem demo): người dùng phải THẤY ảnh vừa chọn trước khi lưu, theo phương án *tải lên ngay, lưu sau*. ĐKKD
-- mới chưa có id lúc chọn ảnh, và người lập khách chưa là người sửa được ĐKKD tới khi khách đã lưu (§6 của bản thiết kế
-- ĐKKD) — nên tệp không thể mang chủ `DKKD` từ đầu. Chủ `TAM` = CHÍNH NGƯỜI TẢI (`owner_id` là id người dùng, máy chủ tự
-- đặt): chỉ người ấy đọc/gỡ được; `customer` chuyển chủ sang `DKKD` khi gắn (`POST /internal/files/nhan-tep-tam`); tệp
-- tạm quá 24 giờ bị lượt *Dọn dữ liệu* xoá (người dùng đóng trình duyệt giữa chừng).
--
-- Tệp RIÊNG chỉ `ADD VALUE` — giá trị enum mới không dùng được trong cùng transaction (bài học `0121`/`0225`).
ALTER TYPE doc.owner_kind ADD VALUE IF NOT EXISTS 'TAM';
