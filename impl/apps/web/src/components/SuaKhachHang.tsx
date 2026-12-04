/**
 * Lập và sửa khách hàng, và đổi TDV phụ trách.
 *
 * Hai ràng buộc nghiệp vụ được nói thẳng trên biểu mẫu, không giấu trong thông
 * báo lỗi sau khi bấm:
 *
 *   - **Mã khách hàng CHỈ TDV phụ trách sửa được** (`0226`, chốt 28/09). Tới
 *     `0225` mã không sửa được với lý do *"hồ sơ CSBH cũ lặng lẽ trỏ sang khách
 *     khác"* — tiền đề ấy sai: hồ sơ nối với khách bằng `id`, và tờ giấy đã ký
 *     giữ ảnh chụp mã lúc gửi. Người khác thấy ô mã nhưng không gõ được, kèm
 *     một câu nói vì sao — chứ không để họ gõ rồi nhận 403.
 *   - **Mã số thuế đi TRƯỚC** (`0325`, luật 3.5): thông tin pháp nhân nằm ở
 *     ĐĂNG KÝ KINH DOANH dùng chung được giữa nhiều điểm bán. Gõ đủ MST thì hỏi
 *     máy chủ NGAY — đã có thì gợi ý dùng lại, chưa có thì khai để tạo mới. Hỏi
 *     ở đầu chứ không đợi lượt bấm Lưu: biết ĐKKD đã có thì người ta khỏi gõ
 *     lại năm ô pháp nhân. (Thay luật *"trùng MST thì không lập được"* của
 *     `0175`/`0311`.)
 */
import { useEffect, useMemo, useState } from 'react';
import { LoiApi, dang, layJson, va, xoa } from '../lib/api.js';
import {
  DIEU_KHOAN_NO,
  LOAI_KHACH_HANG,
  NHAN_DIEU_KHOAN_NO,
  TINH_THANH,
  nhanLoaiKhach,
} from '../lib/danh-muc.js';
import { BaoLoi, ChuThichBatBuoc, DangTai, HopThoai, Nhan, Truong } from './Chung.js';
import { Lien } from '../lib/router.js';
import { ChonCoGo } from './ChonCoGo.js';
import { useBaoLoi } from '../lib/bao-loi.js';
import { usePhien } from '../lib/auth.js';
import { la404 } from '../lib/loi.js';
import { batTinhNang } from '@csbh/domain-policy';
import {
  chuanMst,
  duO,
  oRong,
  oTuDkkd,
  sauTra,
  vaoTuO,
  type Dkkd,
  type DkkdCuaKhach,
  type ODkkd,
  type TraMst,
  type TrangThaiGan,
} from '../lib/dkkd.js';
import { KhoiDkkd, goiTraMst } from './KhoiDkkd.js';
import { coDoiAnh, huyTepTam, keHoachRong, loiAnhChuaLuu, luuAnhDkkd, type KeHoachAnh } from './AnhDkkd.js';

export type KhachHangDayDu = {
  id: string;
  code: string;
  /**
   * `0322` — *Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)*: MỘT chỗ ghép ở máy chủ (luật 3.8). Mọi chỗ hiển
   * thị một khách hàng đọc trường này, không tự ghép lại.
   */
  tenHienThi: string;
  /** Tên HKD/Công ty — của ĐĂNG KÝ KINH DOANH (`0322`). Sáu trường pháp nhân dưới đây đều đọc qua ĐKKD. */
  name: string;
  dkkdId: string;
  /** MST của ĐKKD — bản chuẩn (`0322`). Cùng giá trị `idNumber`; vắng ở máy chủ cũ. */
  maSoThue?: string | null;
  /** Khối ĐKKD — chỉ có ở `GET /customers/:id`, không có ở danh sách. */
  dkkd?: DkkdCuaKhach;
  customerType: number;
  /** Bản GỘP — chỉ để hiện. Sửa thì dùng hai ô dưới (`0154`, `0175`). */
  registeredAddress: string;
  deliveryAddress: string | null;
  /** Địa chỉ đăng ký, HAI Ô và chỉ một địa chỉ (`0175`). */
  province: string;
  streetWard: string;
  registeredAddresses: string[];
  deliveryAddresses: string[];
  ownerName: string;
  ownerTitle: string | null;
  phone: string | null;
  idNumber: string | null;
  /** `0297` — `null` ở khách lập trước 15/11/2026; biểu mẫu buộc điền ở lượt sửa kế tiếp. */
  nguoiPhuTrachMaHang: string | null;
  coSoYTe: string | null;
  /** Câu chữ đã dựng xong — chỉ để hiện, không sửa qua ô này (`0138`). */
  debt: string;
  debtTerm: string;
  debtNote: string | null;
  tdvUserId: string | null;
  /** `DANG_HOP_TAC` | `NGUNG_HOP_TAC` (`0034`). */
  status: string;
  /** Lúc xoá (`0311` — dải ghi chú trên trang khách đã xoá). `null` khi đang hợp tác; vắng ở máy chủ cũ. */
  retiredAt?: string | null;
};

type Gia = {
  code: string;
  customerType: string;
  province: string;
  debtTerm: string;
  debtNote: string;
  nguoiPhuTrachMaHang: string;
  coSoYTe: string;
};

const rong: Gia = {
  code: '',
  customerType: '1',
  province: '',
  debtTerm: 'SAU_NHAN_HANG',
  debtNote: '',
  nguoiPhuTrachMaHang: '',
  coSoYTe: '',
};

const tuDto = (k: KhachHangDayDu): Gia => ({
  code: k.code,
  customerType: String(k.customerType),
  /*
   * Khách hàng lập TRƯỚC `0175` có thể còn ô tỉnh/thành RỖNG: migration chỉ tách
   * được địa chỉ cũ khi đoạn cuối mở đầu bằng "Thành phố", "Tỉnh" hay "TP". Ô
   * rỗng ấy hiện ra ở đây, và biểu mẫu khai nó bắt buộc — nên lượt sửa tiếp theo
   * của khách hàng ấy là lượt lấp chỗ trống.
   *
   * (Không viết `*Thành phố*` kiểu in nghiêng ở đây: dấu sao đứng cạnh dấu gạch
   *  chéo đóng luôn khối chú thích, và `tsc` báo lỗi ở ba dòng phía dưới.)
   */
  province: k.province,
  debtTerm: k.debtTerm,
  debtNote: k.debtNote ?? '',
  nguoiPhuTrachMaHang: k.nguoiPhuTrachMaHang ?? '',
  coSoYTe: k.coSoYTe ?? '',
});

/*
 * `NhomDiaChi` (`0154`) ĐÃ GỠ ở `0298`: địa chỉ đăng ký thành hai ô từ `0175`, và địa chỉ giao hàng
 * — nhóm cuối cùng dùng nó — rời hộp này sang mục *Thông tin giao hàng* có luồng duyệt.
 *
 * `0325` — sáu ô PHÁP NHÂN (tên HKD/Công ty, số nhà, người đại diện, chức danh, số điện thoại, mã số thuế) rời
 * hộp này sang khối ĐĂNG KÝ KINH DOANH (`KhoiDkkd`). Lượt hỏi `kiem-tra-mst` (`0175`) gỡ theo: MST trùng giờ là
 * lời GỢI Ý dùng lại ĐKKD đã có, không phải lỗi chặn.
 */

/** Khối `dkkd` của thân `POST /customers` theo trạng thái khối — `null` khi chưa gắn được gì (nút Lưu xám). */
const dkkdGui = (t: TrangThaiGan, o: ODkkd): Record<string, unknown> | null => {
  if (t.loai === 'moi') return duO(o) ? { moi: vaoTuO(o) } : null;
  if (t.loai === 'da-gan') {
    if (!t.sua) return { id: t.dkkd.id };
    return duO(o) ? { id: t.dkkd.id, sua: { ...vaoTuO(o), phienBan: t.dkkd.phienBan } } : null;
  }
  return null;
};

export function BieuMauKhachHang({
  khach,
  dong,
  xong,
  goiTra = goiTraMst,
}: {
  /** Có thì là SỬA, không có thì là LẬP MỚI. */
  khach?: KhachHangDayDu | undefined;
  dong: () => void;
  xong: (id: string) => void;
  /** Tra MST — chỉ bộ kiểm thay. */
  goiTra?: (mst: string, signal?: AbortSignal) => Promise<TraMst | null>;
}) {
  const { bao } = useBaoLoi();
  const { nguoiDung } = usePhien();
  const [g, datG] = useState<Gia>(khach ? tuDto(khach) : rong);
  /** `0325` — khối ĐKKD (chỉ lượt LẬP; lượt SỬA chỉ bày tóm tắt, xem `TomTatDkkd`). */
  const [trang, datTrang] = useState<TrangThaiGan>({ loai: 'nhap' });
  const [o, datO] = useState<ODkkd>(oRong());
  /** `0326` — ảnh giấy ĐKKD thêm/gỡ cùng lượt Lưu; tải lên ngay sau khi khách (và ĐKKD) đã lưu. */
  const [keHoach, datKeHoach] = useState<KeHoachAnh>(keHoachRong());
  /** Câu nói vì sao khối ĐKKD vừa tự đổi trạng thái sau một lượt Lưu bị từ chối. */
  const [nhacDkkd, datNhacDkkd] = useState<string | null>(null);
  /**
   * Người đang mở biểu mẫu có sửa được MÃ không (`0226`) — lập mới thì luôn có;
   * sửa thì chỉ TDV phụ trách. Máy chủ chốt cùng luật (`assertChinhTdv`).
   */
  const laTdvPhuTrach = khach !== undefined && nguoiDung?.id === khach.tdvUserId;

  /**
   * CSBH đang hiệu lực của khách (`0226`, bổ sung 28/09) — có thì mã KHOÁ.
   *
   *   `'dang-hoi'` — chưa biết; ô mã xám trong lúc hỏi, không mở rồi đóng lại.
   *   `null`       — hỏi rồi, không có (404): mở ô mã.
   *   `{ code }`   — có: khoá, và nói ra mã hồ sơ.
   *   `'khong-ro'` — hỏi hỏng: khoá. Máy chủ cũng từ chối khi không hỏi được
   *                  `policy` (fail closed), nên mở ô ở đây là hứa một lượt Lưu
   *                  chắc chắn hỏng.
   *
   * Chỉ hỏi khi người mở LÀ TDV phụ trách — người khác không sửa được mã bất kể
   * câu trả lời, nên hỏi là một vòng mạng thừa.
   */
  const [hieuLuc, datHieuLuc] = useState<'dang-hoi' | null | { code: string } | 'khong-ro'>(
    'dang-hoi',
  );
  useEffect(() => {
    if (!khach || !laTdvPhuTrach) return;
    const huy = new AbortController();
    layJson<{ code: string }>(
      `/policies/current?customerId=${encodeURIComponent(khach.id)}`,
      huy.signal,
    )
      .then((h) => datHieuLuc({ code: h.code }))
      .catch((e: unknown) => {
        if (huy.signal.aborted) return;
        // 404 là câu trả lời "chưa có CSBH nào đang hiệu lực" (`0089`).
        datHieuLuc(la404(e) ? null : 'khong-ro');
      });
    return () => huy.abort();
  }, [khach, laTdvPhuTrach]);

  const suaDuocMa = khach === undefined || (laTdvPhuTrach && hieuLuc === null);
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  const sua = (p: Partial<Gia>) => datG((cu) => ({ ...cu, ...p }));
  const doiTrang = (t: TrangThaiGan) => {
    datNhacDkkd(null);
    // Khối đổi trạng thái (tra lại MST, Dùng, Đổi, bật Sửa) là đổi ĐKKD đích — ảnh đã chọn cho đích cũ không mang sang;
    // tệp tạm của nó xoá luôn (`0328`).
    huyTepTam(keHoach.them);
    datKeHoach(keHoachRong());
    datTrang(t);
  };

  /** Đang sửa một khách đã có, VÀ ô loại khách hàng thật sự đổi giá trị. */
  const doiLoai = khach !== undefined && Number(g.customerType) !== khach.customerType;
  // `0226` — gửi `code` chỉ khi ĐỔI, cùng lý do với `customerType` ngay trên.
  const doiMa = khach !== undefined && g.code.trim() !== khach.code;

  /**
   * GIÁ TRỊ CŨ NGOÀI DANH SÁCH VẪN PHẢI HIỆN RA (`0205`).
   *
   * Khách hàng lập trước `0205` mang tỉnh/thành gõ tay, và chuỗi ấy có thể không
   * trùng tên nào trong 63. Không bày nó ra thì ô chọn hiện một dòng trống, và
   * lượt Lưu tiếp theo — dù người dùng chỉ sửa công nợ — **âm thầm ghi đè**
   * tỉnh của điểm bán bằng cái tên đầu danh sách hoặc bằng rỗng. Cùng lối
   * `nhanLoaiKhach` đã chọn cho một loại khách hàng lạ: dữ liệu cũ không bao giờ
   * nên hiện thành ô trống.
   *
   * `disabled` chứ không phải một mục chọn được: nó là thứ ĐANG LƯU, không phải
   * một câu trả lời hợp lệ — máy chủ sẽ trả `CUSTOMER_PROVINCE_UNKNOWN` nếu nó
   * được gửi lên. Bày ra để người dùng đọc được mình đang đổi cái gì, rồi chọn
   * lại; chọn lại xong thì không quay về nó được nữa.
   */
  const dsTinhThanh = useMemo(() => {
    const ds = [...TINH_THANH] as readonly string[];
    const cu = (khach?.province ?? '').trim();
    return cu !== '' && !ds.includes(cu) ? { ds, cu } : { ds, cu: null };
  }, [khach?.province]);

  /**
   * Tra lại MST NGAY (không đợi 400ms) sau một lượt Lưu bị từ chối vì ĐKKD — người khác vừa tạo ĐKKD cùng MST, hoặc
   * ĐKKD vừa chọn đã mất. Tra hỏng thì báo lỗi gốc, khối giữ nguyên.
   */
  const traLai = async (mst: string, loiGoc: unknown, nhac: string): Promise<void> => {
    try {
      const kq = await goiTra(mst);
      // `0329` — ảnh đã chọn là cho ĐKKD ĐỊNH tạo/sửa; khối chuyển đích nên xoá tệp tạm và NÓI RA.
      const boAnh = keHoach.them.length > 0;
      huyTepTam(keHoach.them);
      datKeHoach(keHoachRong());
      datTrang(sauTra(kq, mst));
      datO(oRong(mst));
      datNhacDkkd(boAnh ? `${nhac} Ảnh bạn vừa chọn đã bỏ — chọn lại nếu cần.` : nhac);
    } catch {
      bao(loiGoc);
    }
  };

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    datLoi(null);
    datDangGui(true);
    const than = {
      province: g.province.trim(),
      // `0297` — gửi ở MỌI lượt: hai ô bắt buộc, cả lượt lập lẫn lượt sửa.
      nguoiPhuTrachMaHang: g.nguoiPhuTrachMaHang.trim(),
      coSoYTe: g.coSoYTe.trim(),
      /*
       * `debtTerm` gửi ở MỌI lượt, `debtNote` chỉ khi chọn *Khác* (`0138`).
       *
       * Máy chủ từ chối `debtNote` kèm phương án 1 hay 2 (`DEBT_NOTE_NOT_ALLOWED`),
       * và đó là chốt đúng — nhưng nếu giao diện cứ gửi kèm chuỗi cũ thì người
       * dùng đổi từ *Khác* sang phương án 1 sẽ nhận một lỗi mà họ không hiểu
       * mình vừa làm gì sai.
       */
      debtTerm: g.debtTerm,
      ...(g.debtTerm === 'KHAC' ? { debtNote: g.debtNote.trim() } : {}),
    };
    try {
      if (khach) {
        // Chỉ gửi khi ĐÃ ĐỔI. Gửi kèm ở mọi lượt sửa thì một lần sửa tỉnh
        // cũng ghi một dòng "đổi loại khách hàng" vào nhật ký kiểm toán, và
        // nhật ký đầy những thay đổi không có thật thì không ai đọc nữa.
        await va(`/customers/${khach.id}`, {
          ...than,
          ...(doiLoai ? { customerType: Number(g.customerType) } : {}),
          ...(doiMa ? { code: g.code.trim() } : {}),
        });
        xong(khach.id);
      } else {
        const moi = await dang<{ id: string; dkkdId: string }>('/customers', {
          code: g.code.trim(),
          customerType: Number(g.customerType),
          ...than,
          dkkd: dkkdGui(trang, o),
        });
        // Ảnh chỉ đi khi khối đang SOẠN ĐKKD (mới, hoặc sửa ĐKKD đã gắn) — gắn ĐKKD có sẵn mà không sửa thì không đụng ảnh.
        const soanDkkd = trang.loai === 'moi' || (trang.loai === 'da-gan' && trang.sua);
        if (soanDkkd && coDoiAnh(keHoach)) {
          const hong = await luuAnhDkkd(moi.dkkdId, keHoach);
          if (hong.length > 0) bao(loiAnhChuaLuu(hong, 'Đã lập khách hàng.'));
        }
        xong(moi.id);
      }
    } catch (err) {
      /*
       * Hai lượt từ chối VỀ ĐKKD mà khối tự chữa được — không bật hộp lỗi, khối đổi trạng thái và nói vì sao:
       *   - `DKKD_MST_DUPLICATE` khi đang TẠO MỚI: người khác vừa tạo ĐKKD cùng MST (sau lượt tra của mình) → khối
       *     chuyển sang gợi ý *Dùng đăng ký kinh doanh này*;
       *   - `DKKD_NOT_FOUND` khi đã GẮN: ĐKKD vừa mất (khách cuối cùng của nó vừa rời đi) → tra lại MST ấy.
       */
      if (!khach && err instanceof LoiApi && err.code === 'DKKD_MST_DUPLICATE' && trang.loai === 'moi') {
        await traLai(
          chuanMst(o.maSoThue),
          err,
          'Vừa có người tạo đăng ký kinh doanh với mã số thuế này. Dùng đăng ký ấy cho khách hàng mới.',
        );
      } else if (!khach && err instanceof LoiApi && err.code === 'DKKD_NOT_FOUND' && trang.loai === 'da-gan') {
        await traLai(
          trang.dkkd.maSoThue ?? chuanMst(o.maSoThue),
          err,
          'Đăng ký kinh doanh vừa chọn không còn trong hệ thống. Kiểm tra lại bên dưới.',
        );
      } else if (!khach && err instanceof LoiApi && err.code === 'DKKD_CONCURRENT_UPDATE' && trang.loai === 'da-gan') {
        // Người khác vừa sửa ĐKKD này: nạp bản mới vào ô (phiên bản mới), giữ chế độ sửa — người dùng sửa lại trên
        // bản mới rồi Lưu, không ghi đè lặng lẽ (luật 3.13).
        const hienTai = (err.body as { hienTai?: Dkkd }).hienTai;
        if (hienTai) {
          const so = trang.dkkd.soKhach;
          datTrang({ loai: 'da-gan', dkkd: so === undefined ? hienTai : { ...hienTai, soKhach: so }, sua: true });
          datO(oTuDkkd(hienTai));
        }
        bao(err);
      } else {
        bao(err);
      }
    } finally {
      datDangGui(false);
    }
  };

  /** `0328` — hộp đóng không lưu thì xoá tệp tạm đã tải (× · Escape · Huỷ). Lượt lưu thành công KHÔNG đi đường này. */
  const dongKhongLuu = () => {
    huyTepTam(keHoach.them);
    dong();
  };

  const duGiaTri =
    keHoach.dangTai === 0 &&
    (khach !== undefined || dkkdGui(trang, o) !== null) &&
    g.province.trim() !== '' &&
    g.nguoiPhuTrachMaHang.trim() !== '' &&
    g.coSoYTe.trim() !== '' &&
    // Chọn *Khác* mà chưa gõ gì thì nút Lưu xám (`0138`) — máy chủ cũng chặn,
    // nhưng bắt người dùng bấm Lưu mới biết là bắt họ đi một vòng thừa.
    (g.debtTerm !== 'KHAC' || g.debtNote.trim() !== '') &&
    g.code.trim() !== '';

  return (
    <HopThoai tieuDe={khach ? `Sửa ${khach.code}` : 'Lập khách hàng'} dong={dongKhongLuu}>
      <form onSubmit={gui}>
        <ChuThichBatBuoc />

        {khach ? (
          <TomTatDkkd khach={khach} />
        ) : (
          <>
            <KhoiDkkd
              trang={trang}
              doiTrang={doiTrang}
              o={o}
              doiO={datO}
              keHoach={keHoach}
              doiKeHoach={datKeHoach}
              goi={goiTra}
            />
            {nhacDkkd && (
              <p className="dkkd-nhac" role="status">
                {nhacDkkd}
              </p>
            )}
          </>
        )}

        <section className="dkkd-nhom" aria-labelledby="diem-ban-tieu-de">
          <div className="dkkd-nhom-dau">
            <h3 id="diem-ban-tieu-de">Điểm bán</h3>
          </div>

          <Truong id="kh-ma" nhan="Mã khách hàng" bắtBuộc>
            {(p) => (
              <input
                {...p}
                className="o-nhap"
                value={g.code}
                disabled={!suaDuocMa}
                onChange={(e) => sua({ code: e.target.value })}
              />
            )}
          </Truong>
          {/* `0226` — hai câu cho hai người. Câu của TDV phụ trách nói ra HỆ QUẢ
              (hồ sơ đã gửi giữ mã cũ); câu của người khác nói VÌ SAO ô bị khoá —
              ô xám không kèm lời là bắt người dùng đoán. */}
          {khach && !laTdvPhuTrach && (
            <p className="ghi-chu">Chỉ Trình dược viên phụ trách khách hàng này sửa được mã.</p>
          )}
          {khach && laTdvPhuTrach && hieuLuc !== null && typeof hieuLuc === 'object' && (
            <p className="ghi-chu">
              Khách hàng đang có CSBH hiệu lực (<strong>{hieuLuc.code}</strong>) nên không sửa được mã.
            </p>
          )}
          {khach && laTdvPhuTrach && hieuLuc === 'khong-ro' && (
            <p className="ghi-chu">
              Chưa kiểm được khách hàng có CSBH đang hiệu lực không, nên tạm chưa sửa được mã. Mở lại
              biểu mẫu để thử lại.
            </p>
          )}
          {khach && suaDuocMa && (
            <p className="ghi-chu">
              Đổi mã thì hồ sơ CSBH <strong>đã gửi duyệt</strong> vẫn giữ mã cũ — đó là mã in trên tờ
              giấy đã ký. Mã cũ được giải phóng, khách hàng khác dùng lại được.
            </p>
          )}

          {/* LOẠI KHÁCH HÀNG sửa được, cả khi lập lẫn khi sửa. Trước đây khoá lại
              vì nó quyết định ngưỡng chiết khấu — nhưng khách hàng có đổi hạng
              thật, và cách duy nhất còn lại là lập một khách hàng mới với mã mới,
              tức là cắt đôi lịch sử CSBH của cùng một khách. */}
          <Truong id="kh-loai" nhan="Loại khách hàng" bắtBuộc>
            {(p) => (
              <select
                {...p}
                className="o-nhap"
                value={g.customerType}
                onChange={(e) => sua({ customerType: e.target.value })}
              >
                {LOAI_KHACH_HANG.map((l) => (
                  <option key={l} value={l}>
                    {nhanLoaiKhach(l)}
                  </option>
                ))}
              </select>
            )}
          </Truong>

          {/*
            Cảnh báo CHỈ hiện khi ô thật sự đổi giá trị. Bày sẵn một khối vàng ở
            mọi lượt sửa là dạy người dùng bỏ qua nó, và lúc họ đổi loại thật thì
            nó đã thành nền.
          */}
          {doiLoai && (
            <div className="hop-canh-bao" role="note">
              <strong>
                Đổi từ {nhanLoaiKhach(khach!.customerType)} sang {nhanLoaiKhach(Number(g.customerType))}.
              </strong>{' '}
              Loại khách hàng quyết định ngưỡng chiết khấu.{' '}
              {batTinhNang('yeuCauCapNhat') ? (
                <>
                  Hồ sơ <strong>Nháp</strong> và hồ sơ bị trả lại sẽ{' '}
                  <strong>tự nhận ngưỡng mới</strong> ngay lần mở tiếp theo. Hồ sơ{' '}
                  <strong>đã gửi duyệt</strong> thì giữ nguyên ngưỡng đã đóng băng — chúng sẽ hiện
                  trong box <em>Yêu cầu cập nhật</em> ở trang Tổng quan để người phụ trách tự quyết
                  định.
                </>
              ) : (
                /* `0239` — tính năng chưa mở: không có box nào để trỏ tới. Hồ sơ còn
                   sửa được nhận ngưỡng mới ở lượt GỬI DUYỆT (`lamMoiDong`, `0194`),
                   không phải lúc mở ra. */
                <>
                  Hồ sơ <strong>Nháp</strong> và hồ sơ bị trả lại nhận ngưỡng mới{' '}
                  <strong>khi gửi duyệt</strong>. Hồ sơ <strong>đã gửi duyệt</strong> giữ nguyên
                  ngưỡng đã đóng băng.
                </>
              )}
            </div>
          )}

          {/*
            HAI Ô BẮT BUỘC (`0297`, chốt 15/11/2026) — cùng Tên HKD/Công ty của ĐKKD dựng nên TÊN HIỂN THỊ của khách
            (luật 3.8): `Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)`. Khách cũ chưa khai mở hộp này ra là thấy
            hai ô trống có dấu sao, và nút Lưu xám tới khi điền.
          */}
          <Truong id="kh-co-so-y-te" nhan="Tên cơ sở y tế" bắtBuộc>
            {(p) => (
              <input
                {...p}
                className="o-nhap"
                value={g.coSoYTe}
                onChange={(e) => sua({ coSoYTe: e.target.value })}
              />
            )}
          </Truong>
          <Truong id="kh-phu-trach-ma-hang" nhan="Tên người phụ trách" bắtBuộc>
            {(p) => (
              <input
                {...p}
                className="o-nhap"
                value={g.nguoiPhuTrachMaHang}
                onChange={(e) => sua({ nguoiPhuTrachMaHang: e.target.value })}
              />
            )}
          </Truong>
          {/*
            TỈNH/THÀNH PHỐ thuộc ĐIỂM BÁN, không thuộc ĐKKD (luật 3.2) — dòng địa chỉ đăng ký in trên tờ CSBH ghép
            *Số nhà, Phường xã* của ĐKKD với tỉnh này.

            Ô CHỌN, không phải ô gõ (`0205`, khách hàng chốt 19/09) — 63 tỉnh,
            thành phố theo danh sách CŨ. Mục trống đứng đầu là BẮT BUỘC: một
            `<select>` không có mục nào mang `value=""` thì trình duyệt tự chọn mục
            đầu tiên, và biểu mẫu lập mới sẽ mở ra với *An Giang* đã điền sẵn.
          */}
          <Truong id="kh-tinh" nhan="Tỉnh/Thành phố" chuThich="(theo phân cách hành chính cũ)" bắtBuộc>
            {(p) => (
              <ChonCoGo
                {...p}
                giaTri={g.province}
                doi={(v) => sua({ province: v })}
                goiY="Gõ hoặc chọn tỉnh/thành phố"
                khongCoKetQua={(q) => `Không có tỉnh/thành phố nào khớp “${q}”. Kiểm tra chính tả hoặc chọn từ danh sách.`}
                ds={[
                  ...(dsTinhThanh.cu !== null
                    ? [{ gia: dsTinhThanh.cu, nhan: `${dsTinhThanh.cu} — giá trị cũ, phải chọn lại`, tat: true }]
                    : []),
                  ...dsTinhThanh.ds.map((t) => ({ gia: t, nhan: t })),
                ]}
              />
            )}
          </Truong>
          {/* `0298` — ô *Địa chỉ giao hàng* RỜI hộp này: thông tin giao hàng (địa chỉ · người nhận ·
              SĐT) khai riêng ở trang khách hàng và phải qua Trưởng bộ phận, Kế toán duyệt. */}
          {/*
            CÔNG NỢ là một ĐIỀU KHOẢN, không phải số tiền (`0138`, chốt 27/08).

            Ô gõ nội dung chỉ hiện khi chọn *Khác*, và nó BẮT BUỘC khi hiện — máy
            chủ chặn cả hai chiều, ô này chỉ nói trước để không ai phải bấm Lưu
            mới biết.
          */}
          <Truong id="kh-no" nhan="Công nợ" bắtBuộc>
            {(p) => (
              <select
                {...p}
                className="o-nhap"
                value={g.debtTerm}
                onChange={(e) => sua({ debtTerm: e.target.value })}
              >
                {DIEU_KHOAN_NO.map((d) => (
                  <option key={d} value={d}>
                    {NHAN_DIEU_KHOAN_NO[d]}
                  </option>
                ))}
              </select>
            )}
          </Truong>
          {g.debtTerm === 'KHAC' && (
            <Truong id="kh-no-khac" nhan="Ghi rõ điều khoản" bắtBuộc>
              {(p) => (
                <textarea
                  {...p}
                  className="o-nhap"
                  rows={2}
                  maxLength={500}
                  value={g.debtNote}
                  onChange={(e) => sua({ debtNote: e.target.value })}
                />
              )}
            </Truong>
          )}
        </section>

        {loi !== null && <BaoLoi loi={loi} />}
        <div className="nhom-nut">
          <button type="submit" className="nut nut-chinh" disabled={dangGui || !duGiaTri}>
            {dangGui ? 'Đang lưu…' : khach ? 'Lưu' : 'Lập khách hàng'}
          </button>
          <button type="button" className="nut nut-nhe" onClick={dongKhongLuu}>
            Huỷ
          </button>
        </div>
      </form>
    </HopThoai>
  );
}

/**
 * Lượt SỬA khách hàng chỉ BÀY ĐKKD đang gắn (`0325`). Sửa hay đổi ĐKKD đi đường riêng — khối *Đăng ký kinh doanh*
 * trên trang khách hàng — vì đó là hai lượt ghi khác (`PATCH /customers/dkkd/:id`, `POST …/doi-dkkd`); gộp vào nút
 * Lưu của hộp này là một lượt Lưu có thể để lại nửa việc (phản mục tiêu của bản thiết kế).
 */
function TomTatDkkd({ khach }: { khach: KhachHangDayDu }) {
  const d = khach.dkkd;
  return (
    <section className="dkkd-nhom" aria-labelledby="dkkd-tom-tat">
      <div className="dkkd-nhom-dau">
        <h3 id="dkkd-tom-tat">Đăng ký kinh doanh</h3>
      </div>
      <div className="dkkd-mat-phu">
        <div className="dkkd-mat-phu-dau">
          <div>
            <b>{d?.ten ?? khach.name}</b>
            <span className="phu">MST {(d ? d.maSoThue : khach.maSoThue) ?? '—'}</span>
          </div>
        </div>
      </div>
      <p className="ghi-chu">
        Sửa hoặc đổi đăng ký kinh doanh ở khối <b>Đăng ký kinh doanh</b> trên{' '}
        <Lien den={`/khach-hang/${khach.id}`}>trang khách hàng</Lien>.
      </p>
    </section>
  );
}

// --- Đổi TDV phụ trách -------------------------------------------------------

type Tdv = { id: string; username: string; fullName: string };

/**
 * Đổi TDV phụ trách một khách hàng — Sale Admin và Quản trị (`doiTdvPhuTrach`).
 *
 * Đây KHÔNG phải đổi một cái tên trên màn hình: phạm vi dữ liệu suy từ người
 * phụ trách, nên đổi xong thì TDV cũ thôi nhìn thấy khách hàng này và mọi hồ sơ
 * của họ, còn TDV mới thấy ngay. Câu đó nằm trên hộp thoại.
 */
export function DoiTdvPhuTrach({
  khachHangId,
  tdvHienTai,
  dong,
  xong,
}: {
  khachHangId: string;
  tdvHienTai: string | null;
  dong: () => void;
  xong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [ds, datDs] = useState<Tdv[] | null>(null);
  const [chon, datChon] = useState(tdvHienTai ?? '');
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  useEffect(() => {
    const huy = new AbortController();
    layJson<Tdv[]>('/auth/nguoi-theo-vai-tro/TDV', huy.signal)
      .then(datDs)
      .catch((e) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, []);

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    datLoi(null);
    datDangGui(true);
    try {
      await va(`/customers/${khachHangId}`, { tdvUserId: chon });
      xong();
    } catch (err) {
      bao(err);
    } finally {
      datDangGui(false);
    }
  };

  return (
    <HopThoai tieuDe="Đổi trình dược viên phụ trách" dong={dong}>
      <form onSubmit={gui}>
        <ChuThichBatBuoc />

        <p className="giai-thich">
          Đổi người phụ trách <strong>đổi luôn phạm vi nhìn thấy</strong>: trình dược viên cũ thôi
          thấy khách hàng này và mọi hồ sơ của họ; người mới thấy ngay.
        </p>
        <Truong id="tdv-chon" nhan="Trình dược viên" bắtBuộc>
          {(p) => (
            <ChonCoGo
              {...p}
              giaTri={chon}
              doi={datChon}
              goiY="Gõ tên hoặc tên đăng nhập"
              ds={(ds ?? []).map((t) => ({ gia: t.id, nhan: `${t.fullName} (${t.username})` }))}
            />
          )}
        </Truong>

        {loi !== null && <BaoLoi loi={loi} />}
        <div className="nhom-nut">
          <button
            type="submit"
            className="nut nut-chinh"
            disabled={dangGui || chon === '' || chon === tdvHienTai}
          >
            {dangGui ? 'Đang lưu…' : 'Đổi'}
          </button>
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Huỷ
          </button>
        </div>
      </form>
    </HopThoai>
  );
}


/**
 * Xoá một khách hàng (`0034`) — MỘT nút, hai kết cục.
 *
 * NHÃN là "Xoá" ở mọi chỗ người dùng nhìn thấy, dù bên trong có khi là xoá dòng
 * và có khi là chuyển trạng thái `NGUNG_HOP_TAC`. Trộn hai từ vựng trên cùng một
 * màn hình — bấm nút "Xoá" rồi thấy nhãn "Đã ngừng hợp tác" — là bắt người dùng
 * tự dịch giữa hai cách gọi cho một việc họ vừa làm.
 *
 * Hộp thoại nói ra HẬU QUẢ trước, vì hậu quả khác nhau theo lịch sử của khách và
 * người dùng không đoán được từ cái nút:
 *
 *   * Chưa hồ sơ nào → **xoá hẳn**, không lùi được.
 *   * Đã có hồ sơ → giữ lại để tra cứu, và mọi CSBH đang hiệu lực **hết hiệu lực**.
 *   * Còn hồ sơ đang chờ → **chặn**, kèm mã từng hồ sơ.
 *   * Hồ sơ Quá hạn duyệt (`0310`) → KHÔNG chặn nữa, chuyển Đã xoá cùng lượt.
 *
 * Mỗi hồ sơ là một LIÊN KẾT mở thẳng trang của nó, kèm NHÃN trạng thái (`0310`) — tới đó danh sách chặn
 * là một dòng chữ in mã máy (`CSBH-… (CHO_TBP_DUYET)`) và người dùng phải tự đi tìm từng hồ sơ.
 */
export function HopThoaiNgungHopTac({
  kh,
  dong,
  xong,
}: {
  kh: KhachHangDayDu;
  dong: () => void;
  xong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [xem, datXem] = useState<XemTruocNgung | null>(null);
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  useEffect(() => {
    const huy = new AbortController();
    layJson<XemTruocNgung>(`/customers/${kh.id}/ngung-hop-tac`, huy.signal)
      .then(datXem)
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [kh.id]);

  const gui = async () => {
    datLoi(null);
    datDangGui(true);
    try {
      await xoa(`/customers/${kh.id}`);
      xong();
    } catch (e) {
      bao(e);
    } finally {
      datDangGui(false);
    }
  };

  const chan = (xem?.dangCho.length ?? 0) > 0;

  return (
    <HopThoai tieuDe={`Xoá khách hàng ${kh.tenHienThi}`} dong={dong}>
      {xem === null && loi === null ? (
        <DangTai />
      ) : chan ? (
        <>
          <p>
            Khách hàng còn <strong>{xem!.dangCho.length} hồ sơ CSBH chưa đi hết luồng duyệt</strong>.
            Xử lý xong hoặc xoá những hồ sơ đó trước, rồi quay lại đây.
          </p>
          <DanhSachHoSoNgan ds={xem!.dangCho} nhan="Hồ sơ đang chặn" />
        </>
      ) : (
        <>
          {/*
            HAI KẾT CỤC NÓI RA TRƯỚC KHI BẤM (`0311`, mockup duyệt 23/11/2026): có KHÔI PHỤC rồi thì
            *"xoá"* đọc ra là lấy lại được — nên khách bị xoá HẲN phải nói rõ là KHÔNG, và khách được
            giữ lại phải nói rõ là CÓ.
          */}
          {xem?.seXoaHan ? (
            <>
              <p>
                Khách hàng này <strong>chưa có hồ sơ CSBH nào</strong>, nên sẽ bị{' '}
                <strong>xoá hẳn khỏi hệ thống</strong> cùng hồ sơ pháp lý và thông tin giao hàng.
              </p>
              <p className="hop-canh-bao nguy" role="note">
                <strong className="hop-tieu-de">Không khôi phục được.</strong>
                Muốn dùng lại thì phải lập khách hàng mới.
              </p>
            </>
          ) : (
            <p>
              Khách hàng đã có hồ sơ CSBH nên bản ghi <strong>được giữ lại để tra cứu</strong> hồ sơ
              cũ — nhưng đánh dấu <strong>Đã xoá</strong>, ẩn khỏi danh sách khách hàng và{' '}
              <strong>không lập CSBH mới được nữa</strong>.
            </p>
          )}
          {(xem?.dangHieuLuc.length ?? 0) > 0 && (
            <>
              <p>
                <strong>{xem!.dangHieuLuc.length} CSBH đang có hiệu lực</strong> sẽ chuyển sang{' '}
                <strong>Hết hiệu lực</strong>:
              </p>
              <DanhSachHoSoNgan ds={xem!.dangHieuLuc} nhan="CSBH sẽ hết hiệu lực" trangThai="DANG_CO_HIEU_LUC" />
            </>
          )}
          {(xem?.quaHan?.length ?? 0) > 0 && (
            <>
              <p>
                <strong>{xem!.quaHan!.length} hồ sơ quá hạn duyệt</strong> sẽ chuyển sang{' '}
                <strong>Đã xoá</strong> ngay, không đợi 3 ngày:
              </p>
              <DanhSachHoSoNgan ds={xem!.quaHan!} nhan="Hồ sơ quá hạn sẽ chuyển Đã xoá" />
            </>
          )}
          {xem !== null && !xem.seXoaHan && (
            <p className="giai-thich">
              <strong>Khôi phục được</strong> về sau ở trang khách hàng, nhưng CSBH đã hết hiệu lực thì
              không có hiệu lực lại — phải lập hồ sơ mới.
            </p>
          )}
        </>
      )}

      {loi !== null && <BaoLoi loi={loi} />}
      <div className="nhom-nut">
        {!chan && (
          <button
            type="button"
            className="nut nut-canh-bao"
            disabled={dangGui || xem === null}
            onClick={gui}
          >
            {dangGui ? 'Đang xử lý…' : xem?.seXoaHan ? 'Xoá hẳn' : 'Xoá'}
          </button>
        )}
        <button type="button" className="nut nut-nhe" onClick={dong}>
          {chan ? 'Đóng' : 'Huỷ'}
        </button>
      </div>
    </HopThoai>
  );
}

/**
 * KHÔI PHỤC một khách đã xoá (`0311`, mockup duyệt 23/11/2026) — chỉ TDV phụ trách thấy nút.
 *
 * Hộp nói ra điều DỄ HIỂU NHẦM nhất: CSBH đã hết hiệu lực lúc xoá thì KHÔNG có hiệu lực lại. Danh sách
 * hồ sơ ấy lấy từ chính đường danh sách hồ sơ (`status=HET_HIEU_LUC` là lọc ĐÍCH DANH nên `0310` không
 * ẩn nó), mỗi mã là liên kết như hộp *Xoá khách hàng*. Tải danh sách hỏng thì nói ra, nhưng KHÔNG chặn
 * nút: khôi phục không phụ thuộc vào việc liệt kê được hồ sơ cũ.
 */
export function HopThoaiKhoiPhuc({
  kh,
  dong,
  xong,
}: {
  kh: KhachHangDayDu;
  dong: () => void;
  xong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [hetHieuLuc, datHetHieuLuc] = useState<HoSoNgan[] | null>(null);
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  useEffect(() => {
    const huy = new AbortController();
    layJson<{ items: HoSoNgan[] }>(
      `/policies?customerId=${encodeURIComponent(kh.id)}&status=HET_HIEU_LUC&limit=50`,
      huy.signal,
    )
      .then((r) => datHetHieuLuc(r.items))
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [kh.id]);

  const gui = async () => {
    datDangGui(true);
    try {
      await dang(`/customers/${kh.id}/khoi-phuc`, {});
      xong();
    } catch (e) {
      bao(e);
    } finally {
      datDangGui(false);
    }
  };

  return (
    <HopThoai tieuDe={`Khôi phục khách hàng ${kh.tenHienThi}`} dong={dong}>
      <p>
        Khách hàng trở lại <strong>Đang hợp tác</strong>: hiện lại trong danh sách, chọn được lúc lập hồ
        sơ CSBH, và bạn sửa hoặc xoá được như trước.
      </p>
      {hetHieuLuc === null && loi === null && <DangTai />}
      {hetHieuLuc !== null && hetHieuLuc.length > 0 && (
        <>
          <p>
            <strong>CSBH cũ không có hiệu lực lại.</strong> Các hồ sơ sau vẫn <strong>Hết hiệu lực</strong>:
          </p>
          <DanhSachHoSoNgan ds={hetHieuLuc} nhan="CSBH vẫn hết hiệu lực" trangThai="HET_HIEU_LUC" />
        </>
      )}
      {loi !== null && <BaoLoi loi={loi} />}
      <p className="giai-thich">
        Muốn áp dụng chính sách cho khách này thì lập <strong>hồ sơ CSBH mới</strong> và đi lại luồng
        duyệt từ đầu.
      </p>
      <div className="nhom-nut">
        <button type="button" className="nut nut-chinh" disabled={dangGui} onClick={gui}>
          {dangGui ? 'Đang khôi phục…' : 'Khôi phục'}
        </button>
        <button type="button" className="nut nut-nhe" onClick={dong}>
          Huỷ
        </button>
      </div>
    </HopThoai>
  );
}

type HoSoNgan = { id: string; code: string; status?: string };

export type XemTruocNgung = {
  id: string;
  code: string;
  name: string;
  status: string;
  dangCho: HoSoNgan[];
  dangHieuLuc: HoSoNgan[];
  /** `0310` — vắng ở máy chủ cũ, nên tuỳ chọn. */
  quaHan?: HoSoNgan[];
  seXoaHan: boolean;
};

/**
 * Danh sách hồ sơ trong hộp *Xoá khách hàng* (`0310`): mã là LIÊN KẾT mở trang hồ sơ, nhãn trạng thái
 * dùng chung `Nhan` (một trạng thái một tên, một màu — không bao giờ mã máy). Bấm liên kết là rời trang
 * khách hàng, nên hộp thoại tự đóng theo.
 */
function DanhSachHoSoNgan({ ds, nhan, trangThai }: { ds: HoSoNgan[]; nhan: string; trangThai?: string }) {
  return (
    <ul className="ds-ho-so-ngan" aria-label={nhan}>
      {ds.map((x) => (
        <li key={x.id}>
          <Lien den={`/ho-so/${x.id}`}>{x.code}</Lien>
          {(x.status ?? trangThai) && <Nhan trangThai={(x.status ?? trangThai)!} />}
        </li>
      ))}
    </ul>
  );
}
