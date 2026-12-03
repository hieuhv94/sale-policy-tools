-- `0322` — SÁU CỘT PHÁP NHÂN rời khỏi `cus.customer` (bước hai của `0147`).
--
-- `0147` đã chép chúng sang `cus.dang_ky_kinh_doanh`; từ bản này mã `customer` chỉ đọc/ghi chúng qua ĐKKD. Giữ bản
-- sao ở khách hàng là dựng hai câu trả lời cho *"MST của khách này là gì"* (`0085`) — gỡ hẳn.
--
-- Đi cùng:
--   - `dkkd_id` thành `NOT NULL` (dời từ `0147`: đặt ở đó thì mã cũ lập khách không ĐKKD trả 500);
--   - `registered_address` (DẪN XUẤT, `0154`/`0175`) và trigger dựng nó gỡ theo: nguồn của nó giờ nằm ở HAI bảng
--     (số nhà ở ĐKKD, tỉnh ở điểm bán — luật 3.2), nên nó được tính trong câu `SELECT` của `customer`
--     (`concat_ws(', ', …)`, cùng phép ghép của trigger cũ) — API vẫn trả `registeredAddress` y như trước;
--   - `uq_customer_id_number` (`0311`) gỡ — MST duy nhất ở ĐKKD (`uq_dkkd_mst`);
--   - chỉ mục tìm kiếm (CUST-17) dựng lại trên HAI bảng. Biểu thức phải khớp TỪNG KÝ TỰ với
--     `BIEU_THUC_TIM_KHACH` / `BIEU_THUC_TIM_DKKD` ở `customer/src/dkkd/khach-sql.ts` (bỏ bí danh bảng), nếu
--     không Postgres quét toàn bảng — có ca kiểm `EXPLAIN` ở `tests/http/dkkd.test.ts` (F3).
-- Khách lập GIỮA `0147` và tệp này (mã cũ chưa biết ĐKKD — chỉ xảy ra khi hai tệp không đi cùng một lượt
-- `cap-nhat`) chưa có `dkkd_id`: chép cho họ đúng như `0147` trước khi đặt `NOT NULL`. MST trùng ĐKKD đã có thì
-- `uq_dkkd_mst` dừng cả tệp — không gộp lặng lẽ, cùng luật khối DỪNG của `0147`.
CREATE TEMP TABLE _gan_dkkd_sau ON COMMIT DROP AS
  SELECT id AS customer_id, gen_random_uuid() AS dkkd_id FROM cus.customer WHERE dkkd_id IS NULL;
INSERT INTO cus.dang_ky_kinh_doanh
       (id, ten, so_nha_phuong_xa, nguoi_dai_dien, chuc_danh, dien_thoai, ma_so_thue,
        tao_luc, tao_boi, sua_luc, sua_boi)
SELECT g.dkkd_id, c.name, c.street_ward, c.owner_name,
       nullif(btrim(c.owner_title), ''), nullif(btrim(c.phone), ''),
       nullif(regexp_replace(coalesce(c.id_number, ''), '\D', '', 'g'), ''),
       c.created_at, c.tdv_user_id, c.updated_at, c.tdv_user_id
  FROM _gan_dkkd_sau g JOIN cus.customer c ON c.id = g.customer_id;
UPDATE cus.customer c SET dkkd_id = g.dkkd_id FROM _gan_dkkd_sau g WHERE c.id = g.customer_id;

ALTER TABLE cus.customer ALTER COLUMN dkkd_id SET NOT NULL;

DROP TRIGGER IF EXISTS tr_dung_dia_chi_dang_ky ON cus.customer;
DROP FUNCTION IF EXISTS cus.dung_dia_chi_dang_ky();

DROP INDEX IF EXISTS cus.ix_customer_search;
DROP INDEX IF EXISTS cus.uq_customer_id_number;

ALTER TABLE cus.customer
  DROP COLUMN IF EXISTS registered_address,
  DROP COLUMN IF EXISTS name,
  DROP COLUMN IF EXISTS id_number,
  DROP COLUMN IF EXISTS street_ward,
  DROP COLUMN IF EXISTS owner_name,
  DROP COLUMN IF EXISTS owner_title,
  DROP COLUMN IF EXISTS phone;

CREATE INDEX IF NOT EXISTS ix_customer_search
  ON cus.customer USING gin (
    (code || ' ' || coalesce(co_so_y_te, '') || ' ' || coalesce(nguoi_phu_trach_ma_hang, '')) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS ix_dkkd_search
  ON cus.dang_ky_kinh_doanh USING gin (
    (ten || ' ' || so_nha_phuong_xa || ' ' || coalesce(ma_so_thue, '')) gin_trgm_ops);
