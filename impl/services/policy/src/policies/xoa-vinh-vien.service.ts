/**
 * QUẢN TRỊ XOÁ VĨNH VIỄN hồ sơ CSBH (`0314`, chốt 23/11/2026 — `agents/KE-HOACH-XOA-VINH-VIEN.md` Q1–Q15).
 *
 * Việc DỌN DỮ LIỆU THỬ, không phải một bước của luồng duyệt: xoá HẲN dòng hồ sơ cùng mọi bảng con (`ON DELETE CASCADE`
 * ở mọi bảng `pol.*` con — đo bằng `pg_constraint` lúc viết), rồi phát MỘT sự kiện `policy.purged` để `document`,
 * `notification`, `reporting` dọn phần của chúng (`0314` Task 3). Không xoá dòng nhật ký nào (Q12): `audit` ghi thêm
 * đúng một dòng `PURGED` từ chính sự kiện ấy.
 *
 * Ba luật, mỗi luật một chỗ:
 *   - CHỈ phiên bản mới nhất (Q6): hồ sơ có bản khác `supersedes_id` trỏ tới thì 409 — xoá nó trước thì bản mới mất phần
 *     so sánh *Bổ sung / Chỉnh sửa / Tỷ lệ CK cũ*. Đường xoá theo KHÁCH (`0315`) không áp luật này: cả chuỗi đi cùng lúc.
 *   - CSBH cũ KHÔNG sống lại (Q5): bản trước giữ `HET_HIEU_LUC`; chỉ gỡ con trỏ ngược `superseded_by_id` (khoá ngoại
 *     không dây chuyền — thiếu bước này lượt xoá chết 500).
 *   - Gõ lại mã PHÂN BIỆT hoa thường (Q15) — `xacNhanGoLai(..., { phanBietHoaThuong: true })`.
 *
 * Khoá `pol.forbid_delete_rejected` (cấm xoá hồ sơ `DA_XOA`) mở bằng cờ phiên `csbh.xoa_vinh_vien`, `SET LOCAL` trong
 * `xoaMotHoSo` — lối DUY NHẤT qua khoá ấy (migration `0143`).
 */
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { xacNhanGoLai, type AuthUser } from '@csbh/http-kit';
import { Db } from '../infra/db.js';
import { emit } from '../infra/emit.js';
import { Clients } from '../infra/clients.js';

type DongHoSo = {
  id: string;
  code: string;
  status: string;
  version_no: number;
  customer_id: string;
  supersedes_id: string | null;
  kh_ma_snap: string | null;
};

export type BanMoiHon = { id: string; code: string; versionNo: number; status: string };

/** Mọi bảng `pol.*` mang `policy_id` — đều xoá dây chuyền theo `pol.policy`. Ca quét lược đồ đối chiếu danh sách này. */
export const BANG_XOA_HO_SO: readonly { bang: string; khoa: string }[] = [
  { bang: 'pol.policy', khoa: 'id' },
  { bang: 'pol.policy_line', khoa: 'policy_id' },
  { bang: 'pol.policy_event', khoa: 'policy_id' },
  { bang: 'pol.policy_attachment', khoa: 'policy_id' },
  { bang: 'pol.policy_impact', khoa: 'policy_id' },
  { bang: 'pol.sla_reminder', khoa: 'policy_id' },
  { bang: 'pol.binh_luan', khoa: 'policy_id' },
];

@Injectable()
export class XoaVinhVienService {
  constructor(
    private readonly db: Db,
    private readonly clients: Clients,
  ) {}

  private async dong(c: PoolClient, id: string, khoa = false): Promise<DongHoSo> {
    const r = (
      await c.query<DongHoSo>(
        `SELECT id, code, status::text AS status, version_no, customer_id, supersedes_id, kh_ma_snap
           FROM pol.policy WHERE id = $1${khoa ? ' FOR UPDATE' : ''}`,
        [id],
      )
    ).rows[0];
    if (!r) throw new NotFoundException({ code: 'POLICY_NOT_FOUND' });
    return r;
  }

  private async moiHon(c: PoolClient, id: string): Promise<BanMoiHon[]> {
    return (
      await c.query<BanMoiHon>(
        `SELECT id, code, version_no AS "versionNo", status::text AS status
           FROM pol.policy WHERE supersedes_id = $1 ORDER BY version_no`,
        [id],
      )
    ).rows;
  }

  /** Mã + tên khách để BÀY và để ghi vào sự kiện. Khách đã mất (không thể khi còn khoá ngoại) thì để trống. */
  private async khach(p: DongHoSo): Promise<{ id: string; code: string; name: string }> {
    const k = await this.clients.customer(p.customer_id).catch(() => null);
    // `0329` — tên HIỂN THỊ (luật 3.8), như mọi chỗ khác bày khách hàng; lượt soát toàn nhánh ĐKKD tìm ra chỗ sót này.
    return { id: p.customer_id, code: k?.code ?? p.kh_ma_snap ?? '', name: k?.tenHienThi ?? '' };
  }

  async xemTruoc(id: string) {
    const doc = await this.db.tx(async (c) => {
      const p = await this.dong(c, id);
      const dem = async (bang: string) =>
        Number((await c.query<{ n: string }>(`SELECT count(*) AS n FROM ${bang} WHERE policy_id = $1`, [id])).rows[0]!.n);
      const thayThe = p.supersedes_id
        ? ((await c.query<{ id: string; code: string }>(`SELECT id, code FROM pol.policy WHERE id = $1`, [p.supersedes_id]))
            .rows[0] ?? null)
        : null;
      return {
        p,
        thayThe,
        moiHon: await this.moiHon(c, id),
        soDong: await dem('pol.policy_line'),
        soTep: await dem('pol.policy_attachment'),
        soBinhLuan: await dem('pol.binh_luan'),
      };
    });
    const { p, ...con } = doc;
    return { id: p.id, code: p.code, status: p.status, versionNo: p.version_no, khachHang: await this.khach(p), ...con };
  }

  async xoa(id: string, ma: string | undefined, me: AuthUser) {
    const kh = await this.khach(await this.db.tx((c) => this.dong(c, id)));
    return this.db.tx(async (c) => {
      // Khoá dòng TRƯỚC mọi phép kiểm, và giữ khoá suốt lượt xoá tệp: lượt thao tác luồng / `sla-worker` chen vào sẽ
      // đợi rồi thấy hồ sơ đã mất (404). Bản đầu (`0314`) kiểm rồi xoá tệp NGOÀI khoá, rồi mới khoá và kiểm lại — một
      // phiên bản mới chen vào giữa thì lượt xoá trả 409 mà tệp của một hồ sơ còn sống đã mất (soát cuối, I-1).
      const p = await this.dong(c, id, true);
      xacNhanGoLai(ma, p.code, { field: 'ma', viec: 'xoá vĩnh viễn hồ sơ', phanBietHoaThuong: true });
      await this.chanNeuCoBanMoiHon(await this.moiHon(c, id));
      // Tệp ở `document` đi TRƯỚC dòng hồ sơ (xem `Clients.xoaTepVinhVien`); lỗi thì transaction lăn ngược, hồ sơ còn.
      await this.clients.xoaTepVinhVien('POLICY', id);
      return this.xoaMotHoSo(c, id, me.id, kh.code);
    });
  }

  private async chanNeuCoBanMoiHon(moi: BanMoiHon[]): Promise<void> {
    if (moi.length === 0) return;
    throw new ConflictException({
      code: 'POLICY_HAS_NEWER_VERSION',
      message: `Còn phiên bản mới hơn dựa trên hồ sơ này (${moi.map((x) => x.code).join(', ')}). Xoá vĩnh viễn phiên bản ấy trước.`,
      moiHon: moi,
    });
  }

  /** Mọi hồ sơ của một khách, MỚI NHẤT trước — phần xem trước của lượt xoá vĩnh viễn khách hàng (`0315`). */
  async danhSachTheoKhach(customerId: string): Promise<BanMoiHon[]> {
    return this.db.q<BanMoiHon>(
      `SELECT id, code, version_no AS "versionNo", status::text AS status
         FROM pol.policy WHERE customer_id = $1 ORDER BY version_no DESC, created_at DESC`,
      [customerId],
    );
  }

  /**
   * XOÁ VĨNH VIỄN MỌI hồ sơ của một khách (`0315`) — `customer` gọi TRƯỚC khi xoá dòng khách (khoá ngoại
   * `pol.policy.customer_id → cus.customer`). Không áp Q6: cả chuỗi đi cùng lúc, nên không bản nào mất phần so sánh.
   * Tệp của từng hồ sơ dọn TRƯỚC (fail closed), rồi MỘT transaction xoá các hồ sơ theo `version_no` GIẢM DẦN — bản
   * mới trỏ `supersedes_id` vào bản cũ, xoá bản cũ trước là vấp khoá ngoại. Làm lại được: không còn hồ sơ nào thì
   * trả danh sách rỗng.
   */
  async xoaTheoKhach(customerId: string, actorId: string, customerCode: string) {
    // Khoá mọi hồ sơ của khách TRƯỚC khi xoá tệp, cùng một transaction (soát cuối, I-1 — như `xoa`).
    const ds = await this.db.tx(async (c) => {
      const khoa = (
        await c.query<BanMoiHon>(
          `SELECT id, code, version_no AS "versionNo", status::text AS status
             FROM pol.policy WHERE customer_id = $1 ORDER BY version_no DESC, created_at DESC FOR UPDATE`,
          [customerId],
        )
      ).rows;
      for (const h of khoa) await this.clients.xoaTepVinhVien('POLICY', h.id);
      for (const h of khoa) await this.xoaMotHoSo(c, h.id, actorId, customerCode);
      return khoa;
    });
    return { hoSo: ds.map((h) => ({ id: h.id, code: h.code })) };
  }

  /**
   * Xoá MỘT hồ sơ trong transaction truyền vào. KHÔNG kiểm Q6 và KHÔNG so mã — đường xoá theo khách (`0315`) gọi thẳng
   * vào đây cho từng phiên bản, mới nhất trước.
   */
  async xoaMotHoSo(c: PoolClient, policyId: string, actorId: string, customerCode: string) {
    const p = (
      await c.query<{ code: string; customer_id: string }>(`SELECT code, customer_id FROM pol.policy WHERE id = $1`, [policyId])
    ).rows[0];
    if (!p) throw new NotFoundException({ code: 'POLICY_NOT_FOUND' });
    // Cờ phiên cho trigger `forbid_delete_rejected` (`0143`); `true` = chỉ trong transaction này (như `SET LOCAL`).
    await c.query(`SELECT set_config('csbh.xoa_vinh_vien', $1, true)`, [policyId]);
    await c.query(`UPDATE pol.policy SET superseded_by_id = NULL WHERE superseded_by_id = $1`, [policyId]);
    // Sự kiện CHƯA GỬI của hồ sơ GIỮ NGUYÊN (soát cuối, M-4): chúng là nguồn của dòng nhật ký (Q12 — nhật ký giữ
    // nguyên). Relay gửi theo thứ tự nên `policy.purged` luôn tới SAU chúng: `reporting` tra lại thấy hồ sơ đã mất,
    // `notification` dọn thông báo khi `purged` tới. Bản đầu xoá chúng — hàng đợi dồn là nhật ký thiếu thao tác cuối.
    await c.query(`DELETE FROM pol.policy WHERE id = $1`, [policyId]);
    // Chỉ MÃ — không `before`/`after`: dòng nhật ký của lượt xoá không mang nội dung của dữ liệu thử (Q3).
    await emit(c, 'policy.purged', {
      entity: 'policy',
      id: policyId,
      policyId,
      customerId: p.customer_id,
      policyCode: p.code,
      customerCode,
      action: 'PURGED',
      actorId,
      at: new Date().toISOString(),
    });
    return { ok: true as const, id: policyId, code: p.code, customerId: p.customer_id };
  }
}
