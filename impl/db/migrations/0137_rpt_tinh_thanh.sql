-- `0295` — Tỉnh/Thành phố của khách hàng trong read-model báo cáo, để bộ lọc *Hồ sơ CSBH* lọc theo nó.
--
-- Khách hàng chốt 14/11/2026: tỉnh theo ĐỊA CHỈ ĐĂNG KÝ (`cus.customer.province`, `0175`), chọn nhiều, đủ
-- 63 tỉnh, và có cột trong file Xuất Excel.
--
-- Đọc SỐNG như `registered_address` ngay bên cạnh, KHÔNG đọc ảnh chụp `kh_tinh_thanh_snap`: read-model chép
-- khách hàng hiện hành (`sync.service.ts`), và sự kiện `customer.*` đồng bộ lại mọi hồ sơ của khách. Hai
-- cột địa chỉ của cùng một dòng mà một sống một chụp thì lọc theo tỉnh và cột địa chỉ trong file Excel nói
-- hai chuyện khác nhau.
--
-- `NOT NULL DEFAULT ''` cùng kiểu với `cus.customer.province` — khách cũ trước `0175` có tỉnh rỗng, và rỗng
-- không khớp tỉnh nào (đúng: hệ thống không biết khách ấy ở đâu).
ALTER TABLE rpt.policy_row ADD COLUMN IF NOT EXISTS province text NOT NULL DEFAULT '';

-- Dòng cũ: chép thẳng từ nguồn, cùng lối `0107` — dựng lại cả bảng là một lượt đồng bộ dài. Migration chạy
-- bằng role quản trị nên đọc được `cus`; service `reporting` thì không, và không cần.
UPDATE rpt.policy_row r
   SET province = c.province
  FROM cus.customer c
 WHERE c.id = r.customer_id
   AND r.province IS DISTINCT FROM c.province;

CREATE INDEX IF NOT EXISTS ix_rpt_province ON rpt.policy_row (province);
