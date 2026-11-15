-- `0300` — THAY HAI MẪU CSBH MẶC ĐỊNH trên hệ đang chạy.
--
-- Nội dung hai mẫu đổi ở `0297` (dòng *Tên khách hàng* mới) và `0300` (dòng *Thông tin giao hàng* trước
-- bảng sản phẩm). Bộ nạp mẫu mặc định (`bootstrap-mau.ts`) idempotent theo `(kind, name)` và đếm cả dòng
-- đã vô hiệu hoá — nên sửa TỆP thôi thì hệ đang chạy KHÔNG đổi gì. Cách DUY NHẤT là tên mới (khai ở
-- `MAU_MAC_DINH`, nạp ở lượt khởi động `document` kế tiếp) cộng migration này vô hiệu hoá bản cũ, để ô
-- chọn của Sale Admin không bày hai mẫu gần trùng tên.
--
-- CHỈ ĐỤNG HAI DÒNG DO HỆ THỐNG NẠP: đúng `(kind, name)` cũ VÀ người tải là tài khoản hệ thống
-- (`SYSTEM_USER_ID`, `bootstrap.ts`). Mẫu Quản trị tự tải lên — kể cả một bản trùng tên do họ tự đặt —
-- giữ nguyên (chốt 15/11). Mẫu HỢP ĐỒNG giữ nguyên: tệp không đổi, dòng *Nơi nhận hàng* đổi theo dữ liệu.
--
-- Không tự xoá: mẫu không xoá được, chỉ vô hiệu hoá (`0163`); hồ sơ cũ in lại vẫn chọn được bản mới.
UPDATE doc.contract_template
   SET vo_hieu_hoa_luc = now(),
       vo_hieu_hoa_boi = '00000000-0000-0000-0000-000000000000'
 WHERE vo_hieu_hoa_luc IS NULL
   AND updated_by = '00000000-0000-0000-0000-000000000000'
   AND (kind, name) IN (
         ('HO_SO'::doc.template_kind, 'Hồ sơ mẫu đầy đủ (bản mặc định)'),
         ('HO_SO_RUT_GON'::doc.template_kind, 'Hồ sơ mẫu rút gọn (bản mặc định)')
       );
