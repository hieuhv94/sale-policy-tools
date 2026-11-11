-- `0289` — quy định chiết khấu: KHOÁ RIÊNG, VÔ HIỆU HOÁ thay cho xoá, và LỊCH SỬ thay đổi.
--
-- Ba yêu cầu của khách hàng, cùng một câu chuyện:
--
--   1. Mã quy định (cột *Id* trên màn hình, cột *QĐCK* trên hồ sơ) SỬA ĐƯỢC. `0024` biến chính mã
--      thành khoá chính nên không sửa được mà không vỡ liên kết; giờ mỗi quy định có một KHOÁ
--      RIÊNG (`id uuid`, người dùng không thấy) và mã chỉ còn là TÊN.
--   2. Không xoá, chỉ vô hiệu hoá — để hồ sơ đã đóng băng không bao giờ trỏ tới một quy định
--      không tồn tại. Quy định đã vô hiệu mở lại được.
--   3. Mỗi quy định có lịch sử thay đổi, như sản phẩm có lịch sử giá.
--
-- Hồ sơ đã lập KHÔNG đổi: `pol.policy_line.rule_code_snap` vẫn là CHỮ đã chụp (tên lúc đóng băng),
-- cùng lối `threshold_snap`. Đổi tên một quy định không viết lại ảnh chụp nào.
--
-- Chạy lại được: mỗi bước kiểm sự có mặt trước khi đổi.

-- --- 1. Khoá riêng ----------------------------------------------------------------------------
ALTER TABLE cat.discount_rule ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid();

DO $$
DECLARE
  cot text;
BEGIN
  SELECT a.attname INTO cot
    FROM pg_index i
    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey)
   WHERE i.indrelid = 'cat.discount_rule'::regclass AND i.indisprimary;
  IF cot IS DISTINCT FROM 'id' THEN
    ALTER TABLE cat.discount_rule DROP CONSTRAINT IF EXISTS discount_rule_pkey;
    ALTER TABLE cat.discount_rule ADD PRIMARY KEY (id);
  END IF;
END $$;

-- Mã vẫn DUY NHẤT (không phân biệt hoa thường và khoảng trắng thừa) — chỉ mục `uq_rule_code_norm`
-- của `0024` giữ nguyên, và nó cũng chặn luôn trùng y nguyên. Chỉ mục này bao cả quy định đã vô
-- hiệu: một mã đã dùng thì vẫn là của quy định ấy, kể cả khi nó đang tắt.
COMMENT ON COLUMN cat.discount_rule.id IS
  'Khoá riêng, người dùng không thấy. Mã (`code`) chỉ là TÊN và sửa được (0289).';
COMMENT ON COLUMN cat.discount_rule.code IS
  'Tên quy định do Quản trị đặt, duy nhất không phân biệt hoa thường, SỬA ĐƯỢC. Hiện ở cột Id '
  'của màn hình và cột QĐCK của hồ sơ; hồ sơ đã lập giữ bản chép chữ (rule_code_snap).';

-- --- 2. Vô hiệu hoá ---------------------------------------------------------------------------
ALTER TABLE cat.discount_rule ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN cat.discount_rule.is_active IS
  'false = đã vô hiệu hoá: không còn được `resolve` chọn, không chiếm phạm vi (0289).';

-- Quy định đã vô hiệu thôi chiếm chỗ ở bốn chỉ mục phạm vi: người dùng tắt một dòng rồi khai dòng
-- thay thế cùng phạm vi, cùng ngày. Mở lại một dòng đã tắt có thể vỡ ở đây — đúng, và đường mở lại
-- trả cùng mã lỗi `RULE_SCOPE_DUPLICATE` như đường tạo.
DROP INDEX IF EXISTS cat.uq_rule_pham_vi_moi;
DROP INDEX IF EXISTS cat.uq_rule_pham_vi_l1;
DROP INDEX IF EXISTS cat.uq_rule_pham_vi_l2;
DROP INDEX IF EXISTS cat.uq_rule_pham_vi_l3;
CREATE UNIQUE INDEX uq_rule_pham_vi_moi
  ON cat.discount_rule (product_group_id, effective_from) NULLS NOT DISTINCT
  WHERE is_active AND customer_types IS NULL;
CREATE UNIQUE INDEX uq_rule_pham_vi_l1
  ON cat.discount_rule (product_group_id, effective_from) NULLS NOT DISTINCT
  WHERE is_active AND customer_types @> ARRAY[1]::smallint[];
CREATE UNIQUE INDEX uq_rule_pham_vi_l2
  ON cat.discount_rule (product_group_id, effective_from) NULLS NOT DISTINCT
  WHERE is_active AND customer_types @> ARRAY[2]::smallint[];
CREATE UNIQUE INDEX uq_rule_pham_vi_l3
  ON cat.discount_rule (product_group_id, effective_from) NULLS NOT DISTINCT
  WHERE is_active AND customer_types @> ARRAY[3]::smallint[];

-- --- 3. Lịch sử -------------------------------------------------------------------------------
--
-- Mỗi dòng là MỘT lần ghi: ảnh chụp TRƯỚC và SAU (jsonb, khoá cố định ở service). `stt` là khoá
-- phân xử thứ tự — `created_at`/`now()` là giờ MỞ transaction, nên hai lần ghi trong cùng một
-- giây không xếp được bằng giờ (cùng lẽ `0126`). Khoá ngoại theo `id` chứ không theo mã, nên đổi
-- tên không cắt đứt lịch sử.
CREATE TABLE IF NOT EXISTS cat.discount_rule_history (
  stt         bigserial PRIMARY KEY,
  rule_id     uuid NOT NULL REFERENCES cat.discount_rule(id) ON DELETE CASCADE,
  action      text NOT NULL CHECK (action IN ('TAO', 'SUA', 'VO_HIEU', 'MO_LAI')),
  actor_id    uuid,
  changed_at  timestamptz NOT NULL DEFAULT now(),
  truoc       jsonb,
  sau         jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_rule_history ON cat.discount_rule_history (rule_id, stt DESC);

COMMENT ON TABLE cat.discount_rule_history IS
  'Lịch sử thay đổi của quy định chiết khấu: tạo · sửa · vô hiệu hoá · mở lại (0289).';

-- Quy định đã có từ trước: một dòng TAO mang đúng trạng thái hiện tại, để lịch sử không trống.
INSERT INTO cat.discount_rule_history (rule_id, action, changed_at, truoc, sau)
SELECT r.id, 'TAO', r.created_at, NULL,
       jsonb_build_object(
         'code', r.code,
         'productGroupCode', g.code,
         'customerTypes', to_jsonb(r.customer_types),
         'effectiveFrom', to_char(r.effective_from, 'YYYY-MM-DD'),
         'thresholdRate2', r.threshold_rate2,
         'isActive', r.is_active)
  FROM cat.discount_rule r
  LEFT JOIN cat.product_group g ON g.id = r.product_group_id
 WHERE NOT EXISTS (SELECT 1 FROM cat.discount_rule_history h WHERE h.rule_id = r.id);

DO $$
DECLARE
  vai text;
BEGIN
  FOREACH vai IN ARRAY ARRAY['csbh_cat'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = vai) THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON cat.discount_rule_history TO %I', vai);
      EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE cat.discount_rule_history_stt_seq TO %I', vai);
    END IF;
  END LOOP;
END $$;
