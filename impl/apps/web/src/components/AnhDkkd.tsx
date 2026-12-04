/**
 * `0326` — ẢNH GIẤY ĐĂNG KÝ KINH DOANH (chốt 04/12/2026): *"ảnh giấy ĐKKD phải được thêm hoặc sửa CÙNG VỚI ĐKKD, không
 * phải trực tiếp từ trang thông tin khách hàng"*.
 *
 *   - `AnhDkkdXem` — trang khách hàng: CHỈ XEM và tải (không vùng tải lên, không dấu gỡ).
 *   - `AnhDkkdSoan` — trong hộp lập khách (ĐKKD mới, hoặc sửa ĐKKD đã gắn), hộp *Sửa đăng ký kinh doanh*, hộp *Đổi* (ĐKKD
 *     mới): chọn ảnh thêm, đánh dấu ảnh gỡ. Không gì đi lên máy chủ cho tới khi bấm nút lưu của hộp.
 *   - `luuAnhDkkd` — chạy NGAY SAU lượt lưu ĐKKD thành công: ĐKKD mới chưa có id trước lượt ấy, và người lập khách chỉ
 *     thành người SỬA ĐƯỢC ĐKKD khi khách đã lưu (luật §6). Ảnh hỏng thì ĐKKD và khách VẪN đã lưu — nên báo rõ tệp nào
 *     chưa lên, để người dùng thêm lại ở hộp *Sửa*, thay vì ném cả lượt lưu.
 */
import { useEffect, useState } from 'react';
import { LoiApi, dang, guiTep, layJson, taiVe, xoa } from '../lib/api.js';
import { ngayGio } from '../lib/format.js';
import { docLoi } from '../lib/loi.js';
import { useBaoLoi } from '../lib/bao-loi.js';
import { BaoLoi, DangTai } from './Chung.js';
import { TheTep } from './TheTep.js';
import { VungTaiLen } from './VungTaiLen.js';
import { XemTep } from './XemTep.js';

export type AnhDkkd = {
  id: string;
  fileName: string;
  objectKey: string;
  sizeBytes: string;
  uploadedByTen: string | null;
  uploadedAt: string;
};
type FileDto = { id: string; objectKey: string };

/** Ba loại tệp `document` nhận cho chủ `DKKD` (`files.service`, `0323`). */
export const LOAI_ANH_DKKD = 'image/jpeg,image/png,application/pdf';

/** Kế hoạch ảnh của MỘT lượt lưu: tệp mới chọn, và id ảnh đã có bị đánh dấu gỡ. */
export type KeHoachAnh = { them: File[]; go: string[] };
export const keHoachRong = (): KeHoachAnh => ({ them: [], go: [] });
export const coDoiAnh = (k: KeHoachAnh): boolean => k.them.length > 0 || k.go.length > 0;

const laAnh = (ten: string): boolean => /\.(png|jpe?g|gif|webp|bmp)$/i.test(ten);

/**
 * Danh sách ảnh của một ĐKKD; `dkkdId` vắng (ĐKKD chưa tạo) thì rỗng ngay. `lanNgoai` — số đếm của NGƯỜI GỌI: tăng là
 * đọc lại (`0327`: lưu hộp *Sửa* xong thì id ĐKKD KHÔNG đổi, nên chỉ phụ thuộc id là giữ danh sách cũ trên trang).
 */
function useDsAnh(dkkdId: string | undefined, lanNgoai = 0) {
  const [ds, datDs] = useState<AnhDkkd[] | null>(dkkdId ? null : []);
  const [loi, datLoi] = useState<unknown>(null);
  const [lan, datLan] = useState(0);
  useEffect(() => {
    if (!dkkdId) return;
    const huy = new AbortController();
    datLoi(null);
    layJson<AnhDkkd[]>(`/customers/dkkd/${dkkdId}/anh`, huy.signal)
      .then((r) => {
        // Kiểm hình dạng (lối `0162`): một khối phụ trả sai hình không được kéo sập cả trang.
        if (!Array.isArray(r)) throw new Error('Danh sách ảnh đăng ký kinh doanh trả về sai hình dạng');
        datDs(r);
      })
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [dkkdId, lan, lanNgoai]);
  return { ds, loi, taiLai: () => datLan((x) => x + 1) };
}

/** Ảnh thu nhỏ — chỉ tệp ẢNH; hỏng thì thẻ hiện đuôi tệp (trang trí, không báo lỗi — lối `HoSoPhapLy`). */
function useDuongAnh(dkkdId: string | undefined, ds: AnhDkkd[] | null) {
  const [duong, datDuong] = useState<Record<string, string>>({});
  useEffect(() => {
    const anh = (ds ?? []).filter((a) => laAnh(a.fileName));
    if (!dkkdId || anh.length === 0) return;
    const huy = new AbortController();
    void (async () => {
      try {
        const fs = await layJson<FileDto[]>(`/files?ownerKind=DKKD&ownerId=${dkkdId}`, huy.signal);
        for (const a of anh) {
          const f = fs.find((x) => x.objectKey === a.objectKey);
          if (!f || huy.signal.aborted) continue;
          const link = await layJson<{ url: string }>(`/files/${f.id}/link`, huy.signal);
          if (!huy.signal.aborted) datDuong((cu) => ({ ...cu, [a.id]: `${link.url}&xem=1` }));
        }
      } catch {
        // Hỏng thì thẻ hiện đuôi tệp. Ảnh thu nhỏ là thứ trang trí.
      }
    })();
    return () => huy.abort();
  }, [dkkdId, ds]);
  return duong;
}

/** Xem / tải một ảnh đã có — tra mã tệp bên `document` theo `objectKey` đúng lúc bấm. */
function useMoAnh(dkkdId: string | undefined) {
  const { bao } = useBaoLoi();
  const [dangChay, datDangChay] = useState<string | null>(null);
  const [dangXem, datDangXem] = useState<{ duong: string; duongTai: string; tenTep: string } | null>(null);
  const lamVoi = async (a: AnhDkkd, viec: (link: { url: string; fileName: string }) => Promise<void> | void) => {
    if (!dkkdId) return;
    datDangChay(a.id);
    try {
      const fs = await layJson<FileDto[]>(`/files?ownerKind=DKKD&ownerId=${dkkdId}`);
      const f = fs.find((x) => x.objectKey === a.objectKey);
      if (!f) throw new Error('Không tìm thấy tệp trên kho lưu trữ.');
      const link = await layJson<{ url: string; fileName: string }>(`/files/${f.id}/link`);
      await viec(link);
    } catch (e) {
      bao(e);
    } finally {
      datDangChay(null);
    }
  };
  const xem = (a: AnhDkkd) =>
    void lamVoi(a, (link) =>
      datDangXem({ duong: `${link.url}&xem=1`, duongTai: link.url, tenTep: link.fileName || a.fileName }),
    );
  const tai = (a: AnhDkkd) => void lamVoi(a, (link) => taiVe(link.url, link.fileName || a.fileName));
  const hopXem = dangXem && (
    <XemTep
      tieuDe={dangXem.tenTep}
      duong={dangXem.duong}
      duongTai={dangXem.duongTai}
      tenTep={dangXem.tenTep}
      dong={() => datDangXem(null)}
    />
  );
  return { dangChay, xem, tai, hopXem };
}

const phuCua = (a: AnhDkkd) => `${a.uploadedByTen ?? 'Không rõ người tải'} · ${ngayGio(a.uploadedAt)}`;

/** Trang khách hàng: ảnh CHỈ XEM. `nhacSua` — người sửa được ĐKKD thì nói chỗ thêm/gỡ ảnh. */
export function AnhDkkdXem({ dkkdId, nhacSua, lan = 0 }: { dkkdId: string; nhacSua: boolean; lan?: number }) {
  const { ds, loi, taiLai } = useDsAnh(dkkdId, lan);
  const duong = useDuongAnh(dkkdId, ds);
  const mo = useMoAnh(dkkdId);
  return (
    <div className="dkkd-anh">
      <h3>
        Ảnh giấy đăng ký kinh doanh
        {ds && ds.length > 0 && <span className="dem">{ds.length}</span>}
      </h3>
      {loi !== null && <BaoLoi loi={loi} thuLai={taiLai} />}
      {ds === null && loi === null && <DangTai />}
      {ds !== null && ds.length === 0 && <p className="trong">Chưa có ảnh giấy đăng ký kinh doanh.</p>}
      {ds !== null && ds.length > 0 && (
        <div className="luoi-tep">
          {ds.map((a) => (
            <TheTep
              key={a.id}
              tenTep={a.fileName}
              phu={phuCua(a)}
              duongXem={duong[a.id] ?? null}
              dangChay={mo.dangChay === a.id}
              choPhepGo={false}
              xem={() => mo.xem(a)}
              tai={() => mo.tai(a)}
              go={() => undefined}
            />
          ))}
        </div>
      )}
      {nhacSua && <p className="ghi-chu">Thêm hoặc gỡ ảnh trong hộp Sửa đăng ký kinh doanh.</p>}
      {mo.hopXem}
    </div>
  );
}

/**
 * Trong hộp: ảnh đã có (nếu ĐKKD đã tồn tại) với dấu gỡ, tệp mới chọn với nút *Bỏ*, và vùng thêm. Mọi thay đổi chỉ là
 * KẾ HOẠCH — `luuAnhDkkd` thực hiện sau lượt lưu của hộp.
 */
export function AnhDkkdSoan({
  dkkdId,
  keHoach,
  doi,
}: {
  dkkdId?: string | undefined;
  keHoach: KeHoachAnh;
  doi: (k: KeHoachAnh) => void;
}) {
  const { ds, loi, taiLai } = useDsAnh(dkkdId);
  const duong = useDuongAnh(dkkdId, ds);
  const mo = useMoAnh(dkkdId);
  const conLai = (ds ?? []).filter((a) => !keHoach.go.includes(a.id));
  const seGo = (ds ?? []).filter((a) => keHoach.go.includes(a.id));
  return (
    <div className="dkkd-anh dkkd-anh-soan">
      <h3>
        Ảnh giấy đăng ký kinh doanh <span className="chu-thich-anh">(không bắt buộc)</span>
      </h3>
      {loi !== null && <BaoLoi loi={loi} thuLai={taiLai} />}
      {ds === null && loi === null && <DangTai />}
      <div className="luoi-tep">
        {conLai.map((a) => (
          <TheTep
            key={a.id}
            tenTep={a.fileName}
            phu={phuCua(a)}
            duongXem={duong[a.id] ?? null}
            dangChay={mo.dangChay === a.id}
            choPhepGo
            xem={() => mo.xem(a)}
            tai={() => mo.tai(a)}
            go={() => doi({ ...keHoach, go: [...keHoach.go, a.id] })}
          />
        ))}
        <VungTaiLen
          nhan="Thêm ảnh"
          accept={LOAI_ANH_DKKD}
          chon={(f: File) => doi({ ...keHoach, them: [...keHoach.them, f] })}
        />
      </div>
      {(keHoach.them.length > 0 || seGo.length > 0) && (
        <ul className="dkkd-anh-cho" aria-label="Thay đổi ảnh khi lưu">
          {keHoach.them.map((f, i) => (
            <li key={`them-${i}-${f.name}`}>
              <span>
                Sẽ thêm: <b>{f.name}</b>
              </span>
              <button
                type="button"
                className="nut nut-nhe"
                onClick={() => doi({ ...keHoach, them: keHoach.them.filter((_, j) => j !== i) })}
              >
                Bỏ
              </button>
            </li>
          ))}
          {seGo.map((a) => (
            <li key={`go-${a.id}`}>
              <span>
                Sẽ gỡ: <b>{a.fileName}</b>
              </span>
              <button
                type="button"
                className="nut nut-nhe"
                onClick={() => doi({ ...keHoach, go: keHoach.go.filter((x) => x !== a.id) })}
              >
                Giữ lại
              </button>
            </li>
          ))}
        </ul>
      )}
      {mo.hopXem}
    </div>
  );
}

/**
 * Thực hiện kế hoạch ảnh cho một ĐKKD ĐÃ LƯU — tệp mới trước (hai bước như hồ sơ pháp lý: tải lên `document` chủ
 * `DKKD`, rồi gắn ở `customer`), gỡ sau. Trả câu báo của từng việc hỏng (rỗng = xong hết); không ném — lượt lưu chính
 * đã thành công, ném ở đây là nói sai rằng nó hỏng.
 */
export async function luuAnhDkkd(dkkdId: string, k: KeHoachAnh): Promise<string[]> {
  const hong: string[] = [];
  for (const f of k.them) {
    try {
      const form = new FormData();
      form.append('file', f);
      const tep = await guiTep<{ objectKey: string; sizeBytes: string }>(
        `/files?ownerKind=DKKD&ownerId=${dkkdId}&purpose=DKKD&fileName=${encodeURIComponent(f.name)}`,
        form,
      );
      await dang(`/customers/dkkd/${dkkdId}/anh`, { fileName: f.name, objectKey: tep.objectKey, sizeBytes: tep.sizeBytes });
    } catch (e) {
      hong.push(`Chưa thêm được ảnh ${f.name}: ${docLoi(e).cau}`);
    }
  }
  for (const id of k.go) {
    try {
      await xoa(`/customers/dkkd/${dkkdId}/anh/${id}`);
    } catch (e) {
      hong.push(`Chưa gỡ được một ảnh: ${docLoi(e).cau}`);
    }
  }
  return hong;
}

/**
 * Lỗi giao diện (`CUA_GIAO_DIEN`) cho ca *đã lưu ĐKKD nhưng ảnh chưa xong* — hộp lỗi nói rõ phần nào đã xong và phần
 * nào phải làm lại, thay vì câu chung chung.
 */
export const loiAnhChuaLuu = (hong: string[], daLuu: string): LoiApi =>
  new LoiApi(
    200,
    'DKKD_ANH_CHUA_LUU',
    `${daLuu} ${hong.join(' ')} Mở Sửa đăng ký kinh doanh ở trang khách hàng để làm lại phần ảnh.`,
  );
