-- `0298` — THÔNG TIN GIAO HÀNG có luồng duyệt (Trưởng bộ phận → Kế toán).
--
-- Khách hàng chốt 15/11/2026 (kế hoạch: `agents/KE-HOACH-GIAO-HANG.md`). Thay hẳn "địa chỉ giao
-- hàng" tự do của `0154`/`0175`: mỗi thông tin giao hàng (TTGH) = địa chỉ · tên người nhận · số
-- điện thoại người nhận, cả ba bắt buộc; mọi lượt THÊM · SỬA · XOÁ phải qua TBP rồi Kế toán duyệt.
--
-- ---------------------------------------------------------------------------
-- HAI BẢNG, và vì sao không một
-- ---------------------------------------------------------------------------
--
-- `cus.giao_hang` là THỨ ĐANG ÁP DỤNG. Với TTGH đã duyệt, ba cột chữ là bản có hiệu lực — bản
-- in lên tờ CSBH. Sửa một TTGH đã duyệt KHÔNG đụng ba cột ấy cho tới khi Kế toán duyệt xong
-- (khách hàng chốt: *"bản đã duyệt vẫn có hiệu lực trong lúc chờ"*), nên giá trị ĐỀ XUẤT phải
-- nằm ở chỗ khác: `cus.giao_hang_yeu_cau`. Gộp hai thứ vào một dòng là phải chọn giữa "đọc
-- bản đang áp dụng" và "đọc bản đề xuất" ở MỌI chỗ đọc — và chỗ quên chọn sẽ in bản chưa duyệt
-- lên tờ giấy khách ký.
--
-- `cus.giao_hang_yeu_cau` còn là LỊCH SỬ: mỗi lượt gửi một dòng, giữ cả người gửi, hai người
-- duyệt, các mốc và ghi chú. Vì thế xoá TTGH là XOÁ MỀM (`da_xoa_luc`) — xoá cứng thì `CASCADE`
-- cuốn theo đúng những dòng ghi lại ai đã duyệt việc xoá ấy.
--
-- ---------------------------------------------------------------------------
-- TRẠNG THÁI
-- ---------------------------------------------------------------------------
--
-- Bốn giá trị khách hàng đặt tên: chờ TBP · chờ KT · đã duyệt · không duyệt. Cùng một kiểu cho
-- cả hai bảng: TTGH thêm mới thì trạng thái của TTGH ĐI THEO yêu cầu; TTGH đã duyệt thì GIỮ
-- `DA_DUYET` trong suốt lượt sửa/xoá (nó vẫn có hiệu lực), còn trạng thái của lượt duyệt nằm
-- trên yêu cầu. `KHONG_DUYET` của TTGH chỉ xảy ra với TTGH thêm mới bị từ chối.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                  WHERE t.typname = 'giao_hang_tt' AND n.nspname = 'cus') THEN
    CREATE TYPE cus.giao_hang_tt AS ENUM ('CHO_TBP', 'CHO_KT', 'DA_DUYET', 'KHONG_DUYET');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
                  WHERE t.typname = 'giao_hang_loai' AND n.nspname = 'cus') THEN
    CREATE TYPE cus.giao_hang_loai AS ENUM ('THEM', 'SUA', 'XOA');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS cus.giao_hang (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id    uuid NOT NULL REFERENCES cus.customer(id) ON DELETE CASCADE,
  -- Cấm xuống dòng như `0154`: tờ CSBH in mỗi TTGH một dòng, nối bằng `\n`.
  dia_chi        text NOT NULL
                 CONSTRAINT gh_dia_chi_hop_le CHECK (btrim(dia_chi) <> '' AND length(dia_chi) <= 500
                                                     AND position(E'\n' IN dia_chi) = 0),
  ten_nguoi_nhan text NOT NULL
                 CONSTRAINT gh_ten_hop_le CHECK (btrim(ten_nguoi_nhan) <> '' AND length(ten_nguoi_nhan) <= 200),
  -- Bản CHUẨN mười chữ số (`chuanSoDienThoai`, `0223`) — tầng ứng dụng chuẩn hoá trước khi ghi.
  sdt_nguoi_nhan text NOT NULL CONSTRAINT gh_sdt_hop_le CHECK (sdt_nguoi_nhan ~ '^[0-9]{10}$'),
  trang_thai     cus.giao_hang_tt NOT NULL,
  da_duyet_luc   timestamptz,
  da_xoa_luc     timestamptz,
  tao_luc        timestamptz NOT NULL DEFAULT now(),
  cap_nhat_luc   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_giao_hang_khach ON cus.giao_hang (customer_id) WHERE da_xoa_luc IS NULL;

CREATE TABLE IF NOT EXISTS cus.giao_hang_yeu_cau (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  giao_hang_id       uuid NOT NULL REFERENCES cus.giao_hang(id) ON DELETE CASCADE,
  loai               cus.giao_hang_loai NOT NULL,
  trang_thai         cus.giao_hang_tt NOT NULL,
  -- Giá trị ĐỀ XUẤT — chỉ lượt SỬA một TTGH đã duyệt mang chúng (thêm mới ghi thẳng vào TTGH).
  dia_chi_moi        text,
  ten_nguoi_nhan_moi text,
  sdt_nguoi_nhan_moi text,
  ghi_chu            text CONSTRAINT ghyc_ghi_chu_dai CHECK (ghi_chu IS NULL OR length(ghi_chu) <= 1000),
  tdv_user_id        uuid NOT NULL,
  tbp_user_id        uuid NOT NULL,
  ke_toan_user_id    uuid NOT NULL,
  gui_luc            timestamptz NOT NULL DEFAULT now(),
  tbp_luc            timestamptz,
  kt_luc             timestamptz,
  -- Ghi chú khi KHÔNG duyệt: không bắt buộc, chỉ đi trong thông báo (khách hàng chốt), giữ ở đây
  -- cho nhật ký — không màn hình nào bày nó trên dòng TTGH.
  ghi_chu_khong_duyet text CONSTRAINT ghyc_khong_duyet_dai
                      CHECK (ghi_chu_khong_duyet IS NULL OR length(ghi_chu_khong_duyet) <= 1000),
  CONSTRAINT ghyc_de_xuat_chi_khi_sua CHECK (
    (loai = 'SUA') = (dia_chi_moi IS NOT NULL AND ten_nguoi_nhan_moi IS NOT NULL AND sdt_nguoi_nhan_moi IS NOT NULL)
  ),
  CONSTRAINT ghyc_de_xuat_hop_le CHECK (
    loai <> 'SUA' OR (btrim(dia_chi_moi) <> '' AND length(dia_chi_moi) <= 500
                      AND position(E'\n' IN dia_chi_moi) = 0
                      AND btrim(ten_nguoi_nhan_moi) <> '' AND length(ten_nguoi_nhan_moi) <= 200
                      AND sdt_nguoi_nhan_moi ~ '^[0-9]{10}$')
  )
);

-- MỘT YÊU CẦU ĐANG CHỜ cho mỗi TTGH — chốt ở CSDL, không chỉ ở service: hai lượt bấm song
-- song cùng đọc thấy "chưa có yêu cầu nào" là đúng kịch bản phép kiểm ở service không đóng được
-- (bài học `0197`). Service bắt `23505` theo TÊN chỉ mục này.
CREATE UNIQUE INDEX IF NOT EXISTS uq_giao_hang_mot_yeu_cau_cho
  ON cus.giao_hang_yeu_cau (giao_hang_id) WHERE trang_thai IN ('CHO_TBP', 'CHO_KT');

-- Hộp việc của TBP/KT tra theo người duyệt đang chờ.
CREATE INDEX IF NOT EXISTS ix_ghyc_tbp_cho ON cus.giao_hang_yeu_cau (tbp_user_id) WHERE trang_thai = 'CHO_TBP';
CREATE INDEX IF NOT EXISTS ix_ghyc_kt_cho ON cus.giao_hang_yeu_cau (ke_toan_user_id) WHERE trang_thai = 'CHO_KT';

-- Bảng mới trong `cus` tự có quyền của `csbh_cus` qua `ALTER DEFAULT PRIVILEGES` (`0002`, nếp
-- `0029`/`0031`) — nhưng KHAI LẠI cho chắc: thiếu quyền là mọi đường TTGH trả 500.
GRANT SELECT, INSERT, UPDATE, DELETE ON cus.giao_hang, cus.giao_hang_yeu_cau TO csbh_cus;

-- ---------------------------------------------------------------------------
-- DỮ LIỆU CŨ: XOÁ HẾT địa chỉ giao hàng tự do (khách hàng chốt 15/11, không xuất Excel)
-- ---------------------------------------------------------------------------
--
-- Chúng chưa từng qua ai duyệt và không có người nhận/SĐT — không có cách nào chuyển thành TTGH
-- đã duyệt mà không bịa. Trigger `tr_gop_dia_chi` (`0109`, AFTER … DELETE) tự dựng lại cột gộp
-- `cus.customer.delivery_address` thành rỗng; ca kiểm migration ở P350 đo điều ấy chứ không tin.
--
-- ẢNH CHỤP trên hồ sơ CSBH đã gửi (`pol.policy.kh_noi_nhan_hang_snap`) KHÔNG đụng tới: tờ đã ký
-- in lại vẫn ra đúng nơi nhận hàng lúc ký.
--
-- Bảng `cus.customer_address` Ở LẠI (rỗng) cùng trigger: gỡ nó là gỡ luôn đường dựng cột gộp mà
-- chỉ mục tìm kiếm và ba service còn đọc tên — việc dọn ấy không thuộc lượt này.
DELETE FROM cus.customer_address WHERE kind = 'NHAN_HANG';
