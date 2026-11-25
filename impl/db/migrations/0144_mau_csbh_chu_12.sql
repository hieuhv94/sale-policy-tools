-- `0319` — THAY BA MẪU CSBH MẶC ĐỊNH trên hệ đang chạy (mọi chữ 12pt, trừ tiêu đề — chốt 25/11/2026).
--
-- Cùng cách và cùng lý do với `0140`: bộ nạp idempotent theo `(kind, name)` nên sửa TỆP thôi thì hệ đang chạy không
-- đổi gì — phải tên mới (`MAU_MAC_DINH`) cộng vô hiệu hoá bản cũ. CHỈ dòng do HỆ THỐNG nạp; mẫu Quản trị tự tải giữ nguyên.
UPDATE doc.contract_template
   SET vo_hieu_hoa_luc = now(),
       vo_hieu_hoa_boi = '00000000-0000-0000-0000-000000000000'
 WHERE vo_hieu_hoa_luc IS NULL
   AND updated_by = '00000000-0000-0000-0000-000000000000'
   AND (kind, name) IN (
         ('HO_SO'::doc.template_kind, 'Hồ sơ mẫu đầy đủ (bản mặc định 11/2026)'),
         ('HO_SO_RUT_GON'::doc.template_kind, 'Hồ sơ mẫu rút gọn (bản mặc định 11/2026)'),
         ('HO_SO_RUT_GON'::doc.template_kind, 'Hồ sơ mẫu rút gọn A4 dọc (bản mặc định 11/2026)')
       );
