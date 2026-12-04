/**
 * QUẢN TRỊ XOÁ VĨNH VIỄN một khách hàng cùng MỌI hồ sơ CSBH của khách (`0315`, chốt 23/11/2026 —
 * `agents/KE-HOACH-XOA-VINH-VIEN.md` Q7). Dọn dữ liệu thử, không phải *Xoá* của TDV (`0034`, giữ bản ghi).
 *
 * THỨ TỰ, mỗi bước làm lại được, lỗi bước nào thì DỪNG ở đó (fail closed):
 *   1. gõ lại mã khách — phân biệt hoa thường (Q15);
 *   2. `policy` xoá mọi hồ sơ của khách (tệp hồ sơ dọn bên trong, `0314`) — khoá ngoại `pol.policy.customer_id` buộc
 *      hồ sơ đi TRƯỚC khách;
 *   3. `document` xoá tệp hồ sơ pháp lý của khách;
 *   4. MỘT transaction: `DELETE cus.customer` (sự kiện chưa gửi của khách GIỮ — nguồn của nhật ký) (mọi bảng `cus.*` con xoá dây chuyền
 *      — đo bằng `pg_constraint`), phát `customer.purged` (chỉ mã — không `before`/`after`, Q3).
 * Hỏng ở bước 4 thì khách còn với 0 hồ sơ — bấm lại thì bước 2, 3 không còn gì để làm và bước 4 chạy nốt.
 *
 * Nhật ký không mất dòng nào (Q12); mã khách và mã số thuế được trả lại vì dòng biến mất.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { kemNguCanh, xacNhanGoLai, type AuthUser } from '@csbh/http-kit';
import { Db } from '../infra/db.js';
import { PolicyClient } from '../infra/policy.client.js';
import { DocumentClient } from '../infra/document.client.js';
import { DkkdService } from '../dkkd/dkkd.service.js';
import { tenHienThi } from '../dkkd/ten-hien-thi.js';

type DongKhach = {
  id: string;
  code: string;
  name: string;
  status: string;
  dkkd_id: string;
  nguoi_phu_trach_ma_hang: string | null;
  co_so_y_te: string | null;
};

@Injectable()
export class XoaVinhVienKhachService {
  constructor(
    private readonly db: Db,
    private readonly policies: PolicyClient,
    private readonly documents: DocumentClient,
    private readonly dkkd: DkkdService,
  ) {}

  private async dong(id: string): Promise<DongKhach> {
    const r = await this.db.one<DongKhach>(
      // `0322` — tên HKD ở ĐKKD.
      `SELECT c.id, c.code, d.ten AS name, c.status::text AS status, c.dkkd_id, c.nguoi_phu_trach_ma_hang, c.co_so_y_te
         FROM cus.customer c JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id WHERE c.id = $1`,
      [id],
    );
    if (!r) throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND' });
    return r;
  }

  private async dem(bang: string, id: string): Promise<number> {
    return Number((await this.db.one<{ n: string }>(`SELECT count(*) AS n FROM ${bang} WHERE customer_id = $1`, [id]))?.n ?? 0);
  }

  async xemTruoc(id: string) {
    const k = await this.dong(id);
    const { hoSo } = await this.policies.hoSoDayDu(id);
    return {
      id: k.id,
      code: k.code,
      // `0324` — hộp *Xoá vĩnh viễn* nói TÊN HIỂN THỊ.
      name: tenHienThi({ ten: k.name, nguoiPhuTrach: k.nguoi_phu_trach_ma_hang, coSoYTe: k.co_so_y_te }),
      status: k.status,
      hoSo,
      soTepPhapLy: await this.dem('cus.customer_document', id),
      soGiaoHang: await this.dem('cus.giao_hang', id),
    };
  }

  async xoa(id: string, ma: string | undefined, me: AuthUser) {
    const k = await this.dong(id);
    xacNhanGoLai(ma, k.code, { field: 'ma', viec: 'xoá vĩnh viễn khách hàng', phanBietHoaThuong: true });
    const { hoSo } = await this.policies.xoaVinhVienTheoKhach(id, me.id, k.code);
    await this.documents.xoaTepVinhVien(id);
    await this.db.tx(async (c) => {
      // Sự kiện CHƯA GỬI của khách GIỮ NGUYÊN (soát cuối, M-4): chúng là nguồn của dòng nhật ký (Q12), và relay gửi
      // theo `seq` nên `customer.purged` luôn tới sau chúng.
      await c.query(`DELETE FROM cus.customer WHERE id = $1`, [id]);
      // `0323` — khách cuối cùng của ĐKKD thì ĐKKD (và ảnh) mất theo, cùng transaction, fail closed (D4).
      await this.dkkd.xoaNeuHetKhach(c, k.dkkd_id, me);
      await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1,$2::jsonb)`, [
        'customer.purged',
        JSON.stringify(
          kemNguCanh({
            entity: 'customer',
            id,
            customerId: id,
            customerCode: k.code,
            policyIds: hoSo.map((h) => h.id),
            action: 'PURGED',
            actorId: me.id,
            at: new Date().toISOString(),
          }),
        ),
      ]);
    });
    return { ok: true as const, id, code: k.code, soHoSo: hoSo.length };
  }
}
