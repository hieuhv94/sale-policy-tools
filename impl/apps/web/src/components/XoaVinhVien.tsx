/**
 * Hai hộp **Xoá vĩnh viễn** của Quản trị hệ thống (`0316`, mockup duyệt 23/11/2026 —
 * https://claude.ai/artifact/R2st6HCNV5jXTjSQimfGkM). Máy chủ: `0314` (hồ sơ), `0315` (khách hàng).
 *
 * Bày ĐỦ thứ sẽ mất TRƯỚC ô gõ — rủi ro còn lại của bước gõ lại mã là *mở nhầm trang* (gõ đúng mã của một trang không
 * phải trang mình định xoá), và chỉ phần tóm tắt này chống được nó. Ô gõ PHÂN BIỆT hoa thường (Q15); nút xám tới khi
 * khớp, câu gợi ý nói vì sao. Còn phiên bản mới hơn (Q6) thì hộp KHÔNG có ô gõ — chỉ chỉ đường tới bản phải xoá trước.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { dang, layJson } from '../lib/api.js';
import { useBaoLoi } from '../lib/bao-loi.js';
import { Lien } from '../lib/router.js';
import { goiYGoLai } from '../lib/xoa-vinh-vien.js';
import { BaoLoi, DangTai, HopThoai, Nhan } from './Chung.js';

type BanHoSo = { id: string; code: string; versionNo: number; status: string };

export type XemTruocHoSo = {
  id: string;
  code: string;
  status: string;
  versionNo: number;
  khachHang: { id: string; code: string; name: string };
  thayThe: { id: string; code: string } | null;
  moiHon: BanHoSo[];
  soDong: number;
  soTep: number;
  soBinhLuan: number;
};

export type XemTruocKhach = {
  id: string;
  code: string;
  name: string;
  status: string;
  hoSo: BanHoSo[];
  soTepPhapLy: number;
  soGiaoHang: number;
};

/**
 * ĐỢI DANH SÁCH BẮT KỊP (`0316`, tìm ra lúc QA trên demo thật): danh sách hồ sơ đọc bảng báo cáo, cập nhật qua hàng
 * đợi — điều hướng ngay sau lượt xoá thì danh sách còn bày đúng dòng vừa xoá, cạnh dải *"Đã xoá vĩnh viễn"*. Hỏi lại
 * danh sách hồ sơ của khách (lọc theo mã khách — bộ lọc không có mã hồ sơ) tới khi id ấy biến mất, tối đa 5 giây; quá
 * thì vẫn đi tiếp (không treo hộp vì một hàng đợi chậm). Lượt hỏi hỏng cũng đi tiếp: việc xoá đã xong ở máy chủ.
 *
 * NUỐT LỖI CÓ LÝ DO (`0089`): người dùng mất đúng một lượt chờ — trang đích tự tải lại danh sách, và lượt xoá đã
 * thành công; báo lỗi ở đây là nói *"hỏng"* về một việc đã xong.
 */
async function doiDanhSachBatKip(maKhach: string, hoSoId: string): Promise<void> {
  const het = Date.now() + 5000;
  while (Date.now() < het) {
    // Dòng của `/reports/policies` mang `policyId`, KHÔNG phải `id` — bản đầu so `x.id`, không bao giờ khớp, và đoạn
    // chờ thoát ngay ở lượt đầu; ca kiểm xanh vì máy chủ giả trả `{ id }`. Chỉ QA trên demo thật bắt được.
    const r = await layJson<{ items?: { policyId: string }[] }>(
      `/reports/policies?customerCode=${encodeURIComponent(maKhach)}&xemTatCa=1&limit=200`,
    ).catch(() => null);
    if (!r || !(r.items ?? []).some((x) => x.policyId === hoSoId)) return;
    await new Promise((ok) => setTimeout(ok, 300));
  }
}

/** Ô gõ lại mã + nút — dùng chung cho hai hộp. */
function GoLaiVaXoa({
  idO,
  ma,
  ten,
  dangGui,
  xoa,
  children,
}: {
  idO: string;
  ma: string;
  ten: string;
  dangGui: boolean;
  xoa: () => void;
  /** Nút *Huỷ* — do hộp cha truyền vào, để nút gọi `dong` nằm NGAY trong khối `<HopThoai>` của nó (`0237`). */
  children: ReactNode;
}) {
  const [go, datGo] = useState('');
  const gy = goiYGoLai(go, ma, ten);
  return (
    <>
      <div className="truong o-go-lai">
        <label htmlFor={idO}>
          Gõ lại mã {ten} <code>{ma}</code> để xác nhận
        </label>
        <input
          id={idO}
          className="o-nhap"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="off"
          value={go}
          onChange={(e) => datGo(e.target.value)}
          aria-describedby={`${idO}-gy`}
          aria-invalid={gy.lech || undefined}
        />
        <p id={`${idO}-gy`} className={gy.lech ? 'truong-loi' : 'chu-phu'}>
          {gy.cau}
        </p>
      </div>
      <div className="nhom-nut">
        <button type="button" className="nut nut-canh-bao" disabled={!gy.khop || dangGui} onClick={xoa}>
          {dangGui ? 'Đang xoá…' : 'Xoá vĩnh viễn'}
        </button>
        {children}
      </div>
    </>
  );
}

function CanhBaoMatHan({ children }: { children: ReactNode }) {
  return (
    <p className="hop-canh-bao nguy" role="note">
      <strong className="hop-tieu-de">Không lấy lại được trong phần mềm.</strong>
      {children}
    </p>
  );
}

export function HopXoaVinhVienHoSo({ hoSoId, dong, xong }: { hoSoId: string; dong: () => void; xong: (ma: string) => void }) {
  const { bao } = useBaoLoi();
  const [xem, datXem] = useState<XemTruocHoSo | null>(null);
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  useEffect(() => {
    const huy = new AbortController();
    layJson<XemTruocHoSo>(`/policies/${hoSoId}/xoa-vinh-vien`, huy.signal)
      .then(datXem)
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [hoSoId]);

  if (loi !== null) {
    return (
      <HopThoai tieuDe="Xoá vĩnh viễn hồ sơ" dong={dong}>
        <BaoLoi loi={loi} />
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }
  if (xem === null) {
    return (
      <HopThoai tieuDe="Xoá vĩnh viễn hồ sơ" dong={dong}>
        <DangTai />
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }

  if (xem.moiHon.length > 0) {
    return (
      <HopThoai tieuDe={`Chưa xoá vĩnh viễn được hồ sơ ${xem.code}`} dong={dong}>
        <p>
          Còn <strong>phiên bản mới hơn dựa trên hồ sơ này</strong>. Xoá nó trước thì phiên bản mới mất phần so sánh{' '}
          <em>Bổ sung / Chỉnh sửa / Tỷ lệ CK cũ</em>, nên phải xoá từ bản mới nhất trở về:
        </p>
        <ul className="ds-ho-so-ngan" aria-label="Phiên bản mới hơn">
          {xem.moiHon.map((b) => (
            <li key={b.id}>
              <span>
                Phiên bản {b.versionNo} · <Lien den={`/ho-so/${b.id}`}>{b.code}</Lien>
              </span>
              <Nhan trangThai={b.status} />
            </li>
          ))}
        </ul>
        <p className="giai-thich">Mở phiên bản mới hơn và xoá vĩnh viễn nó trước, rồi quay lại đây.</p>
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }

  const xoa = async () => {
    datDangGui(true);
    try {
      await dang(`/policies/${hoSoId}/xoa-vinh-vien`, { ma: xem.code });
      await doiDanhSachBatKip(xem.khachHang.code, hoSoId);
      xong(xem.code);
    } catch (e) {
      bao(e);
    } finally {
      datDangGui(false);
    }
  };

  return (
    <HopThoai tieuDe={`Xoá vĩnh viễn hồ sơ ${xem.code}`} dong={dong}>
      <dl className="the-so tom-xoa-vinh-vien">
        <div>
          <dt>Khách hàng</dt>
          <dd>
            {xem.khachHang.code}
            {xem.khachHang.name ? ` · ${xem.khachHang.name}` : ''}
          </dd>
        </div>
        <div>
          <dt>Trạng thái</dt>
          <dd>
            <Nhan trangThai={xem.status} />
          </dd>
        </div>
        <div>
          <dt>Phiên bản</dt>
          <dd>
            {xem.versionNo}
            {xem.thayThe ? ` (thay ${xem.thayThe.code})` : ''}
          </dd>
        </div>
        <div>
          <dt>Sẽ mất cùng</dt>
          <dd>
            {xem.soDong} dòng sản phẩm · {xem.soTep} tệp · {xem.soBinhLuan} bình luận
          </dd>
        </div>
      </dl>
      <CanhBaoMatHan>
        {' '}
        Hồ sơ, dòng sản phẩm, tệp, bình luận và thông báo của nó bị xoá hẳn. Nhật ký giữ nguyên.
        {xem.status === 'DANG_CO_HIEU_LUC' && (
          <>
            {' '}
            Khách hàng sẽ <strong>không còn CSBH đang hiệu lực</strong>
            {xem.thayThe ? ` — ${xem.thayThe.code} vẫn Hết hiệu lực` : ''}.
          </>
        )}
      </CanhBaoMatHan>
      <GoLaiVaXoa idO="go-ma-ho-so" ma={xem.code} ten="hồ sơ" dangGui={dangGui} xoa={xoa}>
        <button type="button" className="nut nut-nhe" onClick={dong}>
          Huỷ
        </button>
      </GoLaiVaXoa>
    </HopThoai>
  );
}

export function HopXoaVinhVienKhach({
  khachHangId,
  dong,
  xong,
}: {
  khachHangId: string;
  dong: () => void;
  xong: (ma: string) => void;
}) {
  const { bao } = useBaoLoi();
  const [xem, datXem] = useState<XemTruocKhach | null>(null);
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  useEffect(() => {
    const huy = new AbortController();
    layJson<XemTruocKhach>(`/customers/${khachHangId}/xoa-vinh-vien`, huy.signal)
      .then(datXem)
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [khachHangId]);

  const xoa = async () => {
    if (!xem) return;
    datDangGui(true);
    try {
      await dang(`/customers/${khachHangId}/xoa-vinh-vien`, { ma: xem.code });
      xong(xem.code);
    } catch (e) {
      bao(e);
    } finally {
      datDangGui(false);
    }
  };

  return (
    <HopThoai tieuDe={xem ? `Xoá vĩnh viễn khách hàng ${xem.name}` : 'Xoá vĩnh viễn khách hàng'} dong={dong}>
      {loi !== null && <BaoLoi loi={loi} />}
      {xem === null && loi === null && <DangTai />}
      {xem !== null && (
        <>
          <p>
            Khách hàng <strong>{xem.code}</strong> và <strong>mọi hồ sơ CSBH</strong> của khách sẽ bị xoá hẳn khỏi hệ
            thống{xem.hoSo.length === 0 ? ' (khách chưa có hồ sơ nào).' : ':'}
          </p>
          {xem.hoSo.length > 0 && (
            <ul className="ds-ho-so-ngan" aria-label="Hồ sơ sẽ bị xoá theo">
              {xem.hoSo.map((h) => (
                <li key={h.id}>
                  <Lien den={`/ho-so/${h.id}`}>{h.code}</Lien>
                  <Nhan trangThai={h.status} />
                </li>
              ))}
            </ul>
          )}
          <p>
            Cùng với: <strong>{xem.soTepPhapLy} tệp hồ sơ pháp lý</strong> ·{' '}
            <strong>{xem.soGiaoHang} thông tin giao hàng</strong> · mọi tệp, bình luận và thông báo của các hồ sơ trên.
          </p>
          <CanhBaoMatHan> Nhật ký giữ nguyên. Mã khách hàng và mã số thuế được trả lại — lập lại được.</CanhBaoMatHan>
          <GoLaiVaXoa idO="go-ma-khach" ma={xem.code} ten="khách hàng" dangGui={dangGui} xoa={xoa}>
            <button type="button" className="nut nut-nhe" onClick={dong}>
              Huỷ
            </button>
          </GoLaiVaXoa>
        </>
      )}
      {xem === null && (
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      )}
    </HopThoai>
  );
}

/** Dải xanh trên danh sách sau một lượt xoá vĩnh viễn (`?daXoaVinhVien=<mã>`). */
export function DaiDaXoaVinhVien({ loai }: { loai: 'hồ sơ' | 'khách hàng' }) {
  const ma = (() => {
    try {
      return new URLSearchParams(window.location.search).get('daXoaVinhVien');
    } catch {
      return null;
    }
  })();
  if (!ma) return null;
  return (
    <div className="dai-khach-da-xoa xanh" role="status">
      <p>
        <strong>
          Đã xoá vĩnh viễn {loai} {ma}.
        </strong>{' '}
        {loai === 'khách hàng' ? 'Khách hàng cùng mọi hồ sơ của khách' : 'Hồ sơ'} không còn trong hệ thống.
      </p>
    </div>
  );
}
