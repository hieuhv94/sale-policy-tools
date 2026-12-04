/**
 * `0325` — khối ĐĂNG KÝ KINH DOANH trong hộp *Lập khách hàng* (mockup duyệt 03/12/2026, khung *Lập 1–4*).
 *
 * MST TRƯỚC (luật 3.5): gõ đủ mã số thuế thì tra máy chủ — đã có thì gợi ý *Dùng đăng ký kinh doanh này*, chưa có thì
 * mở năm ô để tạo mới. Một ĐKKD đã gắn thì có *Sửa* (sửa cùng lượt Lưu, cho cả mọi khách dùng chung) và *Đổi* (về ô
 * MST rỗng).
 *
 * Khối KHÔNG tự lưu gì: trạng thái (`TrangThaiGan`) và sáu ô (`ODkkd`) do biểu mẫu cha giữ, vì chỉ cha dựng thân
 * `POST /customers` — ĐKKD và khách đi CÙNG một transaction ở máy chủ, không có lượt Lưu nào để lại nửa việc.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { layJson } from '../lib/api.js';
import { la404 } from '../lib/loi.js';
import { CHUC_DANH_DAI_DIEN, CHUC_DANH_KHAC } from '../lib/danh-muc.js';
import {
  chuanMst,
  loiMst,
  loiSdt,
  oRong,
  oTuDkkd,
  sauTra,
  taoTraMst,
  type Dkkd,
  type KhachDaXoa,
  type ODkkd,
  type TraMst,
  type TrangThaiGan,
} from '../lib/dkkd.js';
import { Truong } from './Chung.js';
import { AnhDkkdSoan, type KeHoachAnh } from './AnhDkkd.js';

/** Tra MST thật: `404` là câu trả lời *"chưa có"* (`0089`), mọi lỗi khác ném tiếp cho bộ tra báo *tra hỏng*. */
export const goiTraMst = (mst: string, signal?: AbortSignal): Promise<TraMst | null> =>
  layJson<TraMst>(`/customers/dkkd/tra-mst?mst=${encodeURIComponent(mst)}`, signal).catch((e: unknown) => {
    if (la404(e)) return null;
    throw e;
  });

/** Ô MST hiện giá trị đã có ở MỌI trạng thái trừ *đã gắn* (ĐKKD đã gắn bày MST trong phần tóm tắt). */
const mstCua = (t: TrangThaiGan): string | null => (t.loai === 'nhap' || t.loai === 'da-gan' ? null : t.mst);

export function KhoiDkkd({
  trang,
  doiTrang,
  o,
  doiO,
  keHoach,
  doiKeHoach,
  goi = goiTraMst,
}: {
  trang: TrangThaiGan;
  doiTrang: (t: TrangThaiGan) => void;
  o: ODkkd;
  doiO: (o: ODkkd) => void;
  /** `0326` — ảnh giấy ĐKKD thêm/gỡ CÙNG lượt Lưu (ĐKKD mới, hoặc đang sửa ĐKKD đã gắn). */
  keHoach: KeHoachAnh;
  doiKeHoach: (k: KeHoachAnh) => void;
  /** Chỉ bộ kiểm thay — mặc định gọi máy chủ. */
  goi?: (mst: string, signal: AbortSignal) => Promise<TraMst | null>;
}) {
  /*
   * MỘT bộ tra cho cả đời khối — nó giữ số thứ tự lượt và bộ hẹn giờ. Dựng lại mỗi lần vẽ là mất chốt chống đua
   * (Review Focus 2): lượt cũ thuộc bộ tra cũ, không gì so nó với lượt mới.
   */
  const bo = useMemo(() => taoTraMst(goi), [goi]);
  useEffect(() => () => bo.huy(), [bo]);
  /** `doiTrang` của lượt vẽ MỚI NHẤT — lượt tra về sau 400ms gọi qua đây, không qua bản đóng gói lúc gõ. */
  const doiTrangMoi = useRef(doiTrang);
  doiTrangMoi.current = doiTrang;
  const oMst = useRef<HTMLInputElement>(null);

  const goMst = (v: string) => {
    doiO({ ...o, maSoThue: v });
    // Thêm dấu cách hay dấu chấm không đổi MST chuẩn — không tra lại, không xoá khung đang hiện.
    if (chuanMst(v) === mstCua(trang) && loiMst(v) === null) return;
    const daHen = bo.tra(v, (kq, mst) => doiTrangMoi.current(sauTra(kq, mst)));
    doiTrang(daHen ? { loai: 'dang-tra', mst: chuanMst(v) } : { loai: 'nhap' });
  };

  const dung = (kq: TraMst) => {
    doiTrang({ loai: 'da-gan', dkkd: kq, sua: false });
    doiO(oTuDkkd(kq));
  };

  const doi = () => {
    bo.huy();
    datDaRoi(false);
    doiTrang({ loai: 'nhap' });
    doiO(oRong());
  };
  // Sau *Đổi* ô MST hiện lại và RỖNG — đưa con trỏ về đó, người dùng gõ ngay MST mới.
  const vuaDoi = useRef(false);
  useEffect(() => {
    if (vuaDoi.current && trang.loai === 'nhap') {
      vuaDoi.current = false;
      oMst.current?.focus();
    }
  }, [trang]);

  /*
   * Lỗi ĐỘ DÀI chỉ báo sau khi rời ô: đang gõ dở thì MST nào cũng thiếu chữ số, và một câu đỏ hiện từ phím đầu tiên
   * là báo lỗi trước khi người ta kịp làm gì. Lỗi KÝ TỰ LẠ (chữ cái) báo ngay — gõ thêm không chữa được nó.
   */
  const [daRoi, datDaRoi] = useState(false);
  const loiMa = loiMst(o.maSoThue);
  const loiO = loiMa !== null && (daRoi || /[^\d\s.\-]/.test(o.maSoThue)) ? loiMa : null;

  return (
    <section className="dkkd-nhom" aria-labelledby="dkkd-tieu-de">
      <div className="dkkd-nhom-dau">
        <h3 id="dkkd-tieu-de">Đăng ký kinh doanh</h3>
        <p>Nhập mã số thuế trước. Nếu đăng ký kinh doanh đã có trong hệ thống, bạn dùng lại luôn.</p>
      </div>

      {trang.loai !== 'da-gan' && (
        <div className="dkkd-o-mst">
          <Truong id="dkkd-mst" nhan="Mã số thuế" bắtBuộc {...(loiO ? { loi: loiO } : {})}>
            {(p) => (
              <input
                {...p}
                ref={oMst}
                className="o-nhap"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Ví dụ 0108456721"
                value={o.maSoThue}
                onChange={(e) => goMst(e.target.value)}
                onBlur={() => datDaRoi(true)}
              />
            )}
          </Truong>
          {/* Một vùng `aria-live` cho cả hai câu — trình đọc màn hình nghe được lúc tra xong mà không phải dò. */}
          <p className="dkkd-loi-ich" aria-live="polite">
            {trang.loai === 'nhap' && loiO === null && 'Gõ đủ mã số thuế, hệ thống tự kiểm tra.'}
            {trang.loai === 'dang-tra' && 'Đang kiểm tra mã số thuế…'}
          </p>
        </div>
      )}

      {trang.loai === 'da-co' && <GoiYDaCo kq={trang.kq} dung={() => dung(trang.kq)} />}

      {trang.loai === 'moi' && (
        <>
          <div className="dkkd-bao" role="note">
            {trang.traLoi ? (
              <p>
                Chưa kiểm tra được mã số thuế này (lỗi kết nối). Bạn vẫn khai tiếp được — lúc Lưu hệ thống kiểm tra
                lại, nếu đăng ký đã có thì biểu mẫu chuyển sang gợi ý dùng lại.
              </p>
            ) : (
              <p>
                Chưa có đăng ký kinh doanh nào với mã số thuế này. Khai thông tin bên dưới để <b>tạo mới</b>.
              </p>
            )}
          </div>
          <TruongDkkd o={o} doiO={doiO} coMst={false} />
          <AnhDkkdSoan keHoach={keHoach} doi={doiKeHoach} />
        </>
      )}

      {trang.loai === 'da-gan' && (
        <DaGan
          dkkd={trang.dkkd}
          sua={trang.sua}
          batSua={() => doiTrang({ ...trang, sua: true })}
          doi={() => {
            vuaDoi.current = true;
            doi();
          }}
          o={o}
          doiO={doiO}
          keHoach={keHoach}
          doiKeHoach={doiKeHoach}
        />
      )}
    </section>
  );
}

/**
 * Năm (hoặc sáu, `coMst`) ô của một ĐKKD — dùng chung cho nhánh *tạo mới*, nhánh *sửa* trong hộp lập khách và hộp
 * *Sửa đăng ký kinh doanh* ở trang khách hàng. Id ô mang tiền tố `tien` để hai biểu mẫu cùng mở không trùng id.
 */
export function TruongDkkd({
  o,
  doiO,
  coMst,
  tien = 'dkkd',
  goiYMst,
}: {
  o: ODkkd;
  doiO: (o: ODkkd) => void;
  coMst: boolean;
  tien?: string;
  /** Câu nhắc dưới ô MST (hộp *Sửa đăng ký kinh doanh*). */
  goiYMst?: string;
}) {
  const sua = (p: Partial<ODkkd>) => doiO({ ...o, ...p });
  const loiDt = loiSdt(o.dienThoai);
  const loiMa = coMst ? loiMst(o.maSoThue) : null;
  return (
    <>
      <Truong id={`${tien}-ten`} nhan="Tên Hộ kinh doanh/Tên Công ty" bắtBuộc>
        {(p) => <input {...p} className="o-nhap" value={o.ten} onChange={(e) => sua({ ten: e.target.value })} />}
      </Truong>
      <Truong id={`${tien}-so-nha`} nhan="Số nhà, Phường xã" chuThich="(theo đăng ký kinh doanh)" bắtBuộc>
        {(p) => (
          <input
            {...p}
            className="o-nhap"
            value={o.soNhaPhuongXa}
            onChange={(e) => sua({ soNhaPhuongXa: e.target.value })}
          />
        )}
      </Truong>
      <div className="dkkd-hai-cot">
        <Truong id={`${tien}-nguoi`} nhan="Người đại diện" bắtBuộc>
          {(p) => (
            <input
              {...p}
              className="o-nhap"
              value={o.nguoiDaiDien}
              onChange={(e) => sua({ nguoiDaiDien: e.target.value })}
            />
          )}
        </Truong>
        {/* Ô chọn cộng *Khác* tự gõ (`0223`); mục trống đứng đầu vì ô KHÔNG bắt buộc (bài học `0205`). */}
        <Truong id={`${tien}-chuc`} nhan="Chức danh người đại diện">
          {(p) => (
            <select
              {...p}
              className="o-nhap"
              value={o.chucChon}
              onChange={(e) => sua({ chucChon: e.target.value })}
            >
              <option value="">— Chọn chức danh —</option>
              {CHUC_DANH_DAI_DIEN.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={CHUC_DANH_KHAC}>Khác (tự nhập)</option>
            </select>
          )}
        </Truong>
      </div>
      {o.chucChon === CHUC_DANH_KHAC && (
        <Truong id={`${tien}-chuc-khac`} nhan="Ghi rõ chức danh" bắtBuộc>
          {(p) => (
            <input
              {...p}
              className="o-nhap"
              maxLength={120}
              value={o.chucKhac}
              onChange={(e) => sua({ chucKhac: e.target.value })}
            />
          )}
        </Truong>
      )}
      <div className="dkkd-hai-cot">
        <Truong id={`${tien}-sdt`} nhan="Số điện thoại" {...(loiDt ? { loi: loiDt } : {})}>
          {(p) => (
            <input
              {...p}
              className="o-nhap"
              type="tel"
              inputMode="tel"
              value={o.dienThoai}
              onChange={(e) => sua({ dienThoai: e.target.value })}
            />
          )}
        </Truong>
        {coMst && (
          <Truong id={`${tien}-mst`} nhan="Mã số thuế" bắtBuộc {...(loiMa ? { loi: loiMa } : {})}>
            {(p) => (
              <input
                {...p}
                className="o-nhap"
                inputMode="numeric"
                autoComplete="off"
                value={o.maSoThue}
                onChange={(e) => sua({ maSoThue: e.target.value })}
              />
            )}
          </Truong>
        )}
      </div>
      {coMst && goiYMst && <p className="ghi-chu">{goiYMst}</p>}
    </>
  );
}

/** Người đại diện kèm chức danh — một dòng, như tờ giấy ĐKKD. */
export const nguoiVaChuc = (d: Dkkd) => (d.chucDanh ? `${d.nguoiDaiDien} — ${d.chucDanh}` : d.nguoiDaiDien);

/**
 * Khung *"Đăng ký kinh doanh này đã có trong hệ thống"* — hộp lập khách (có nút *Dùng*) và hộp *Đổi* ở trang khách
 * hàng (không nút: nút đổi nằm ở chân hộp).
 */
export function GoiYDaCo({
  kq,
  dung,
  phu = 'Mã số thuế là duy nhất, nên khách hàng mới dùng lại đăng ký này chứ không tạo bản thứ hai.',
}: {
  kq: TraMst;
  dung?: () => void;
  phu?: string;
}) {
  return (
    <div className="dkkd-mat-phu" role="group" aria-labelledby="dkkd-da-co">
      <div className="dkkd-mat-phu-dau">
        <div>
          <b id="dkkd-da-co">Đăng ký kinh doanh này đã có trong hệ thống</b>
          <span className="phu">{phu}</span>
        </div>
      </div>
      <dl className="dkkd-xem-lai">
        <dt>Tên HKD/Công ty</dt>
        <dd>{kq.ten}</dd>
        <dt>Số nhà, Phường xã</dt>
        <dd>{kq.soNhaPhuongXa}</dd>
        <dt>Người đại diện</dt>
        <dd>{nguoiVaChuc(kq)}</dd>
        {kq.dienThoai && (
          <>
            <dt>Số điện thoại</dt>
            <dd>{kq.dienThoai}</dd>
          </>
        )}
        <dt>Đang dùng cho</dt>
        <dd>{kq.soKhach > 0 ? `${kq.soKhach} khách hàng` : 'Chưa khách hàng nào đang hợp tác'}</dd>
      </dl>
      {kq.khachDaXoa.length > 0 && <NhacKhachDaXoa ds={kq.khachDaXoa} />}
      {dung && (
        <div className="nhom-nut">
          <button type="button" className="nut nut-chinh" onClick={dung}>
            Dùng đăng ký kinh doanh này
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Dòng nhắc luật 3.14 — ĐKKD có khách ĐÃ XOÁ. Không chặn: chủ cũ mở điểm bán mới là việc hợp lệ; chỉ nói ra để TDV
 * không lập trùng một điểm bán cũ quay lại (khách ấy khôi phục được, lịch sử CSBH không tách đôi).
 */
export function NhacKhachDaXoa({ ds }: { ds: KhachDaXoa[] }) {
  const mot = ds.length === 1 ? ds[0]! : null;
  return (
    <p className="dkkd-nhac" role="note">
      ĐKKD này có {ds.length} khách đã xoá:{' '}
      {ds.map((k, i) => (
        <span key={k.ma}>
          {i > 0 && '; '}
          <b>{k.ma}</b> — {k.tenHienThi}
          {k.tdvTen ? `, do ${k.tdvTen} phụ trách` : ''}
        </span>
      ))}
      . Nếu đây là điểm bán cũ quay lại thì nhờ{' '}
      {mot?.tdvTen ? mot.tdvTen : 'người phụ trách khách ấy'} khôi phục thay vì lập mới.
    </p>
  );
}

function DaGan({
  dkkd,
  sua,
  batSua,
  doi,
  o,
  doiO,
  keHoach,
  doiKeHoach,
}: {
  dkkd: Dkkd & { soKhach?: number };
  sua: boolean;
  batSua: () => void;
  doi: () => void;
  o: ODkkd;
  doiO: (o: ODkkd) => void;
  keHoach: KeHoachAnh;
  doiKeHoach: (k: KeHoachAnh) => void;
}) {
  const so = dkkd.soKhach;
  return (
    <div className="dkkd-mat-phu" role="group" aria-labelledby="dkkd-da-gan">
      <div className="dkkd-mat-phu-dau">
        <div>
          <b id="dkkd-da-gan">{dkkd.ten}</b>
          <span className="phu">
            MST {dkkd.maSoThue ?? '—'}
            {so !== undefined && so > 0 ? ` · dùng chung cho ${so} khách hàng` : ''}
          </span>
        </div>
        <div className="nhom-nut nhom-nut-hang">
          <button type="button" className="nut" onClick={batSua} disabled={sua}>
            Sửa
          </button>
          <button type="button" className="nut" onClick={doi}>
            Đổi
          </button>
        </div>
      </div>
      {!sua && (
        <dl className="dkkd-xem-lai">
          <dt>Số nhà, Phường xã</dt>
          <dd>{dkkd.soNhaPhuongXa}</dd>
          <dt>Người đại diện</dt>
          <dd>{nguoiVaChuc(dkkd)}</dd>
          {dkkd.dienThoai && (
            <>
              <dt>Số điện thoại</dt>
              <dd>{dkkd.dienThoai}</dd>
            </>
          )}
        </dl>
      )}
      {sua && (
        <>
          {/* W5 — sửa ở đây là sửa cho MỌI khách dùng chung; nói ra con số TRƯỚC khi người ta gõ. */}
          <div className="dkkd-bao" role="note">
            <p>
              {so !== undefined && so > 0 ? (
                <>
                  Đăng ký này đang dùng cho <b>{so} khách hàng</b>. Bấm Lưu là sửa cho cả {so}; CSBH đã gửi duyệt giữ
                  nguyên thông tin cũ.
                </>
              ) : (
                <>Bấm Lưu là sửa đăng ký này cùng lúc lập khách hàng; CSBH đã gửi duyệt giữ nguyên thông tin cũ.</>
              )}
            </p>
          </div>
          <TruongDkkd o={o} doiO={doiO} coMst />
          <AnhDkkdSoan dkkdId={dkkd.id} keHoach={keHoach} doi={doiKeHoach} />
        </>
      )}
    </div>
  );
}
