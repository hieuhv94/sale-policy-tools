-- `0290` — dòng hồ sơ ghi KHOÁ của quy định chiết khấu, bên cạnh mã.
--
-- `0289` cho mã quy định đổi được. Hồ sơ đã gửi duyệt vẫn ghi CHỮ mã lúc gửi (`rule_code_snap`),
-- nhưng phép so của khối *Yêu cầu cập nhật* (`0238`) hỏi *"mã đã đổi chưa"* — nên đổi tên một quy
-- định làm mọi hồ sơ đang dùng nó hiện là lệch, dù quy định vẫn là chính nó và ngưỡng không đổi.
--
-- `rule_id_snap` là `cat.discount_rule.id` của quy định đã cho ra ngưỡng. Phép so dùng nó để trả lời
-- *"có phải CÙNG quy định không"*; `rule_code_snap` ở lại làm cái hiện trên màn hình và tờ giấy
-- (tên lúc đóng băng). KHÔNG khoá ngoại sang `cat` — cùng lý do `rule_code_snap` không có: schema
-- khác, role khác, và quy định có thể bị xoá cùng nhóm sản phẩm (CASCADE).
--
-- NULL hợp lệ: dòng lập trước bản này mà quy định đã mất, và dòng KHÔNG có quy định nào phủ. Phép
-- so rơi về so MÃ khi một trong hai vế thiếu khoá, nên dòng cũ không bao giờ so tệ hơn trước.
--
-- Nạp ngược theo MÃ: đúng, vì trước `0135` không có đường nào đổi mã — mã của dòng hồ sơ cũ chính
-- là mã hiện tại của quy định nó trỏ tới (nếu quy định còn). Chạy lại được.

ALTER TABLE pol.policy_line ADD COLUMN IF NOT EXISTS rule_id_snap uuid;

COMMENT ON COLUMN pol.policy_line.rule_id_snap IS
  'Khoá (cat.discount_rule.id) của quy định đã cho ra threshold_snap. Dùng để so "cùng quy định không" '
  'khi mã đổi; rule_code_snap vẫn là tên hiện trên màn hình (0290). NULL: không quy định / quy định đã mất.';

UPDATE pol.policy_line l
   SET rule_id_snap = r.id
  FROM cat.discount_rule r
 WHERE l.rule_id_snap IS NULL
   AND l.rule_code_snap IS NOT NULL
   AND upper(btrim(r.code)) = upper(btrim(l.rule_code_snap));
