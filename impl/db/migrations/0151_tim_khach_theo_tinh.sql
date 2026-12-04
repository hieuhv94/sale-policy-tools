-- 0151 — `0329`: tìm khách hàng theo TỈNH trở lại.
--
-- Trước `0148`, `ix_customer_search` dựng trên `name || registered_address || id_number` — `registered_address` mang cả
-- tỉnh, nên ô tìm *"theo tên, địa chỉ hoặc mã số thuế"* gõ *Hà Nội* là ra mọi khách ở Hà Nội. `0148` gỡ `registered_address`
-- và dựng lại chỉ mục trên mã + tên cơ sở y tế + người phụ trách, quên tỉnh (thứ ở lại với điểm bán, luật 3.2). Biểu thức
-- dưới đây PHẢI khớp từng ký tự `bieuThucKhach` của `customer/src/dkkd/khach-sql.ts` — lệch là Postgres bỏ chỉ mục, quét
-- toàn bảng (ca `EXPLAIN` F3 ở `tests/http/dkkd.test.ts`).
DROP INDEX IF EXISTS cus.ix_customer_search;
CREATE INDEX IF NOT EXISTS ix_customer_search
  ON cus.customer USING gin (
    (code || ' ' || coalesce(co_so_y_te, '') || ' ' || coalesce(nguoi_phu_trach_ma_hang, '') || ' ' || coalesce(province, '')) gin_trgm_ops);
