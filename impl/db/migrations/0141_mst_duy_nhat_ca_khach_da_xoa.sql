-- `0311` — MÃ SỐ THUẾ DUY NHẤT TRÊN MỌI KHÁCH HÀNG, KỂ CẢ KHÁCH ĐÃ XOÁ (chốt 23/11/2026).
--
-- `0114` (`0175`) chỉ tính khách ĐANG hợp tác, với lý do *"giữ chỗ mã số thuế của khách đã ngừng là cấm
-- lập lại một khách quay lại"*. Lý do ấy hết đứng được khi có KHÔI PHỤC (`0311`): khách quay lại thì
-- khôi phục đúng dòng cũ — cùng mã khách, cùng lịch sử CSBH — chứ không lập một dòng thứ hai. Khách hàng
-- chốt: *"cùng mã số thuế là cùng một pháp nhân, nên không thể có 2 khách có cùng mã số thuế"*.
--
-- Hệ quả cần nhớ: XOÁ khách không còn trả lại mã số thuế. Chỉ khách bị xoá HẲN (chưa từng có hồ sơ,
-- `0034`) mới trả lại, vì dòng của họ biến mất.
--
-- DỪNG nếu dữ liệu còn trùng — cùng cách `0114`: hệ thống không chọn hộ được dòng nào giữ mã. Trùng chỉ
-- có thể là một khách ĐÃ XOÁ với một khách lập sau đó (hai khách đang hợp tác thì `0114` đã cấm). Cách gỡ:
-- sửa mã số thuế của một trong hai (khách đã xoá vẫn mở được bằng *Xem tất cả*), rồi chạy lại.
DO $$
DECLARE ds text;
BEGIN
  SELECT string_agg(t.id_number || ' (' || t.ma || ')', E'\n  ')
    INTO ds
    FROM (SELECT id_number,
                 string_agg(code || CASE WHEN status = 'NGUNG_HOP_TAC' THEN ' — đã xoá' ELSE '' END,
                            ', ' ORDER BY code) AS ma
            FROM cus.customer
           WHERE id_number IS NOT NULL
           GROUP BY id_number HAVING count(*) > 1) t;
  IF ds IS NOT NULL THEN
    RAISE EXCEPTION E'Còn khách hàng TRÙNG mã số thuế (tính cả khách đã xoá), không tạo được ràng buộc duy nhất.\n'
      'Sửa mã số thuế của một trong mỗi nhóm sau rồi chạy lại:\n  %', ds;
  END IF;
END $$;

DROP INDEX IF EXISTS cus.uq_customer_id_number;
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_id_number
  ON cus.customer (id_number)
  WHERE id_number IS NOT NULL;

COMMENT ON INDEX cus.uq_customer_id_number IS
  'Mã số thuế duy nhất trên MỌI khách hàng, kể cả khách đã xoá (0311): cùng mã số thuế là cùng một pháp '
  'nhân. Khách đã xoá quay lại thì KHÔI PHỤC, không lập dòng mới.';
