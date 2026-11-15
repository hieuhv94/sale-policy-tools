-- `0297` — hai ô bắt buộc mới của khách hàng: TÊN NGƯỜI PHỤ TRÁCH MÃ HÀNG và TÊN CƠ SỞ Y TẾ.
--
-- Khách hàng chốt 15/11/2026. Hai ô đi thẳng vào dòng *Tên khách hàng* của tờ CSBH
-- (`Tên HKD/Công ty (Người phụ trách mã hàng - Tên cơ sở y tế) - Tỉnh/Thành phố`), nên chúng
-- CHẶN GỬI DUYỆT CSBH khi thiếu (luật `0134`: trường nào chặn thì phải in ra, và ngược lại).
--
-- CỘT NULL ĐƯỢC, không `NOT NULL DEFAULT ''`: khách hàng đang có trên VPS chưa ai khai, và
-- hệ thống không bịa được tên người hay tên cơ sở. Bắt buộc là luật của TẦNG ỨNG DỤNG — lập
-- khách thì đòi, sửa khách thì đòi (khách cũ bị buộc điền ở lần sửa kế tiếp), gửi duyệt CSBH
-- thì chặn. Cùng lối với `id_number` ở `0175`.
ALTER TABLE cus.customer
  ADD COLUMN IF NOT EXISTS nguoi_phu_trach_ma_hang text,
  ADD COLUMN IF NOT EXISTS co_so_y_te text;

COMMENT ON COLUMN cus.customer.nguoi_phu_trach_ma_hang IS
  '0297 — tên người phụ trách mã hàng; bắt buộc ở tầng ứng dụng, NULL ở khách lập trước 15/11/2026';
COMMENT ON COLUMN cus.customer.co_so_y_te IS
  '0297 — tên cơ sở y tế; bắt buộc ở tầng ứng dụng, NULL ở khách lập trước 15/11/2026';

-- Đóng băng vào hồ sơ lúc gửi duyệt như mọi thông tin khách hàng in trên tờ CSBH (`0101`), và
-- xoá cùng các `kh_*_snap` khác khi hồ sơ trả về TDV (`0224` — danh sách `ANH_CHUP_KHACH`).
-- Hồ sơ đã gửi trước bản này có hai cột NULL: KHÔNG backfill, vì đọc `cus` lúc này là lấy
-- giá trị HÔM NAY, tức viết lại một ảnh chụp (lẽ của `0177`).
ALTER TABLE pol.policy
  ADD COLUMN IF NOT EXISTS kh_nguoi_phu_trach_snap text,
  ADD COLUMN IF NOT EXISTS kh_co_so_y_te_snap text;
