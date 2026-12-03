-- `0322` — ĐĂNG KÝ KINH DOANH (ĐKKD) tách khỏi khách hàng (chốt 03/12/2026, `agents/KE-HOACH-DANG-KY-KINH-DOANH.md`).
--
-- Một pháp nhân (một giấy ĐKKD, một mã số thuế) có NHIỀU điểm bán, mỗi điểm bán do một TDV phụ trách và có CSBH
-- riêng. Khách hàng giờ là ĐIỂM BÁN; sáu trường pháp nhân rời sang `cus.dang_ky_kinh_doanh`, và luật MST duy nhất
-- (`0175`, `0311`) chuyển từ khách hàng sang ĐKKD — đảo nửa sau của câu chốt `0311` (*"không thể có 2 khách có cùng
-- mã số thuế"*): một pháp nhân giờ có nhiều khách.
--
-- Tệp này CHỈ THÊM: tạo hai bảng, chép dữ liệu, gắn `dkkd_id`, chuyển tệp *Giấy đăng ký kinh doanh*. Sáu cột cũ của
-- `cus.customer` gỡ ở `0148`, cùng lượt mã service thôi đọc chúng — hai bước để giữa chúng bộ kiểm vẫn xanh.
--
-- MỖI khách hiện có thành MỘT ĐKKD riêng, kể cả khách đã xoá (luật 3.10, 3.11): MST đang duy nhất nên không có gì
-- để gộp. Ngoại lệ là MST chỉ khác nhau ở cách viết — xem khối DỪNG dưới.

-- --- DỪNG nếu MST trùng SAU chuẩn hoá ----------------------------------------------------------------------
--
-- MST ĐKKD lưu bản chuẩn (chỉ chữ số — `chuanMst` ở `customer/src/dkkd/ten-hien-thi.ts`). `0141` so MST NGUYÊN
-- VĂN, nên `0108 456 721` và `0108456721` có thể đang nằm ở hai khách. Hệ thống không chọn hộ được khách nào giữ
-- ĐKKD — cùng cách `0114`/`0141`: nói ra rồi dừng. Gỡ: sửa MST của một trong hai rồi chạy lại.
DO $$
DECLARE ds text;
BEGIN
  SELECT string_agg(t.mst || ' (' || t.ma || ')', E'\n  ' ORDER BY t.mst)
    INTO ds
    FROM (SELECT regexp_replace(id_number, '\D', '', 'g') AS mst,
                 string_agg(code || CASE WHEN status = 'NGUNG_HOP_TAC' THEN ' — đã xoá' ELSE '' END,
                            ', ' ORDER BY code) AS ma
            FROM cus.customer
           WHERE regexp_replace(coalesce(id_number, ''), '\D', '', 'g') <> ''
           GROUP BY 1 HAVING count(*) > 1) t;
  IF ds IS NOT NULL THEN
    RAISE EXCEPTION E'Còn khách hàng TRÙNG mã số thuế sau khi bỏ dấu cách, dấu chấm, gạch nối — không tạo được đăng ký kinh doanh.\n'
      'Sửa mã số thuế của một trong mỗi nhóm sau rồi chạy lại:\n  %', ds;
  END IF;
END $$;

-- --- Hai bảng ----------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cus.dang_ky_kinh_doanh (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ten              text NOT NULL,           -- Tên Hộ kinh doanh/Tên Công ty
  so_nha_phuong_xa text NOT NULL,           -- Số nhà, phường xã (theo ĐKKD); tỉnh thuộc ĐIỂM BÁN (luật 3.2)
  nguoi_dai_dien   text NOT NULL,
  chuc_danh        text,                    -- câu chữ, luật `0223`
  dien_thoai       text,                    -- bản chuẩn 10 chữ số, luật `0223`
  ma_so_thue       text,                    -- NULL chỉ ở dòng nâng cấp từ khách thiếu MST
  phien_ban        integer NOT NULL DEFAULT 1,   -- khoá lạc quan (luật 3.13)
  tao_luc          timestamptz NOT NULL DEFAULT now(),
  tao_boi          uuid NOT NULL,
  sua_luc          timestamptz NOT NULL DEFAULT now(),
  sua_boi          uuid NOT NULL,
  CONSTRAINT dkkd_mst_chi_chu_so CHECK (ma_so_thue IS NULL OR ma_so_thue ~ '^[0-9]+$')
);
COMMENT ON TABLE cus.dang_ky_kinh_doanh IS
  'Đăng ký kinh doanh — pháp nhân dùng chung giữa nhiều khách hàng (điểm bán) của nhiều TDV (0322).';

CREATE TABLE IF NOT EXISTS cus.dkkd_anh (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dkkd_id     uuid NOT NULL REFERENCES cus.dang_ky_kinh_doanh(id),
  file_name   text NOT NULL,
  object_key  text NOT NULL,
  size_bytes  bigint NOT NULL,
  uploaded_by uuid NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_dkkd_anh_dkkd ON cus.dkkd_anh (dkkd_id);
COMMENT ON TABLE cus.dkkd_anh IS
  'Ảnh chụp giấy ĐKKD (0322). Tệp do document giữ, owner_kind = DKKD; cùng hình cus.customer_document.';

-- Bảng mới trong `cus` tự có quyền của `csbh_cus` qua `ALTER DEFAULT PRIVILEGES` (`0002`); nói thẳng như `0139`.
GRANT SELECT, INSERT, UPDATE, DELETE ON cus.dang_ky_kinh_doanh, cus.dkkd_anh TO csbh_cus;

-- --- Chép: một ĐKKD mỗi khách -------------------------------------------------------------------------------
--
-- `tao_boi`/`sua_boi` = TDV phụ trách khách nguồn: không có vết ai đã khai thông tin pháp nhân, và TDV phụ trách là
-- người duy nhất sửa được nó tới hôm nay (`0227`). `sua_luc` = lần sửa khách gần nhất.
ALTER TABLE cus.customer ADD COLUMN IF NOT EXISTS dkkd_id uuid REFERENCES cus.dang_ky_kinh_doanh(id);

CREATE TEMP TABLE _gan_dkkd ON COMMIT DROP AS
  SELECT id AS customer_id, gen_random_uuid() AS dkkd_id FROM cus.customer WHERE dkkd_id IS NULL;

INSERT INTO cus.dang_ky_kinh_doanh
       (id, ten, so_nha_phuong_xa, nguoi_dai_dien, chuc_danh, dien_thoai, ma_so_thue,
        tao_luc, tao_boi, sua_luc, sua_boi)
SELECT g.dkkd_id, c.name, c.street_ward, c.owner_name,
       nullif(btrim(c.owner_title), ''), nullif(btrim(c.phone), ''),
       nullif(regexp_replace(coalesce(c.id_number, ''), '\D', '', 'g'), ''),
       c.created_at, c.tdv_user_id, c.updated_at, c.tdv_user_id
  FROM _gan_dkkd g JOIN cus.customer c ON c.id = g.customer_id;

UPDATE cus.customer c SET dkkd_id = g.dkkd_id FROM _gan_dkkd g WHERE c.id = g.customer_id;

-- `dkkd_id` CHƯA `NOT NULL` ở đây — `0148` đặt, cùng lượt mã `customer` thôi lập khách không ĐKKD. Đặt ở đây là
-- mọi lượt lập khách của mã cũ trả 500 (đo được: 996 lỗi `not-null` trên cả bộ kiểm).
CREATE INDEX IF NOT EXISTS ix_customer_dkkd ON cus.customer (dkkd_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_dkkd_mst ON cus.dang_ky_kinh_doanh (ma_so_thue) WHERE ma_so_thue IS NOT NULL;
COMMENT ON INDEX cus.uq_dkkd_mst IS
  'Mã số thuế duy nhất ở cấp ĐKKD (0322) — thay uq_customer_id_number (0311) gỡ ở 0148. Nhiều khách chung một ĐKKD.';

-- --- Chuyển tệp *Giấy đăng ký kinh doanh* sang ảnh ĐKKD (luật 3.7) -----------------------------------------
--
-- CÙNG object trên kho, không chép byte: chỉ đổi dòng siêu dữ liệu ở hai schema. Ba loại còn lại (GPP · CCCD ·
-- Khác) ở lại với khách — chúng có thể là giấy tờ của người phụ trách điểm bán.
CREATE TEMP TABLE _dem_truoc ON COMMIT DROP AS
  SELECT (SELECT count(*) FROM cus.customer_document WHERE kind = 'GIAY_PHEP_KINH_DOANH') AS so_tep,
         (SELECT count(*) FROM cus.customer) AS so_khach;

WITH chuyen AS (
  DELETE FROM cus.customer_document d
   USING cus.customer c
   WHERE d.customer_id = c.id AND d.kind = 'GIAY_PHEP_KINH_DOANH'
  RETURNING d.id, c.dkkd_id, d.file_name, d.object_key, d.size_bytes, d.uploaded_by, d.uploaded_at
)
INSERT INTO cus.dkkd_anh (id, dkkd_id, file_name, object_key, size_bytes, uploaded_by, uploaded_at)
SELECT id, dkkd_id, file_name, object_key, size_bytes, uploaded_by, uploaded_at FROM chuyen;

UPDATE doc.stored_file f
   SET owner_kind = 'DKKD', owner_id = a.dkkd_id, purpose = 'DKKD'
  FROM cus.dkkd_anh a
 WHERE f.object_key = a.object_key AND f.owner_kind = 'CUSTOMER';

-- --- Đếm lại: lệch thì DỪNG (cả tệp lăn ngược) --------------------------------------------------------------
DO $$
DECLARE t _dem_truoc%ROWTYPE; so_dkkd bigint; so_anh bigint; khach_thieu bigint;
BEGIN
  SELECT * INTO t FROM _dem_truoc;
  SELECT count(*) INTO so_dkkd FROM cus.dang_ky_kinh_doanh;
  SELECT count(*) INTO so_anh FROM cus.dkkd_anh;
  SELECT count(*) INTO khach_thieu FROM cus.customer WHERE dkkd_id IS NULL;
  IF so_dkkd <> t.so_khach OR khach_thieu <> 0 THEN
    RAISE EXCEPTION 'Nâng cấp ĐKKD lệch: % khách, % đăng ký kinh doanh, % khách chưa gắn.', t.so_khach, so_dkkd, khach_thieu;
  END IF;
  IF so_anh <> t.so_tep THEN
    RAISE EXCEPTION 'Nâng cấp ĐKKD lệch: % tệp Giấy đăng ký kinh doanh, % ảnh ĐKKD.', t.so_tep, so_anh;
  END IF;
END $$;
