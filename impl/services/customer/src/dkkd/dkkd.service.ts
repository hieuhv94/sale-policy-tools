import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ScopeClient } from '../infra/scope.client.js';
import type { PoolClient } from 'pg';
import { PG, kemNguCanh, type AuthUser } from '@csbh/http-kit';
import { Db } from '../infra/db.js';
import { IdentityClient } from '../infra/identity.client.js';
import { DocumentClient } from '../infra/document.client.js';
import type { DkkdVao } from './dkkd.vao.js';
import { chuanMst, tenHienThi } from './ten-hien-thi.js';

/** Tên chỉ mục MST duy nhất ở cấp ĐKKD (`0147`). Bắt `23505` theo TÊN, không chỉ theo mã lỗi (`0197`). */
export const UQ_DKKD_MST = 'uq_dkkd_mst';

type DongDkkd = {
  id: string;
  ten: string;
  so_nha_phuong_xa: string;
  nguoi_dai_dien: string;
  chuc_danh: string | null;
  dien_thoai: string | null;
  ma_so_thue: string | null;
  phien_ban: number;
  sua_luc: Date;
  sua_boi: string;
};

/** Tóm tắt một ĐKKD — khoá giao diện đọc (`Dkkd` ở `apps/web/src/lib/dkkd.ts`). */
export const tomTatDkkd = (d: DongDkkd) => ({
  id: d.id,
  ten: d.ten,
  soNhaPhuongXa: d.so_nha_phuong_xa,
  nguoiDaiDien: d.nguoi_dai_dien,
  chucDanh: d.chuc_danh,
  dienThoai: d.dien_thoai,
  maSoThue: d.ma_so_thue,
  phienBan: d.phien_ban,
});

/**
 * `0322` — ĐĂNG KÝ KINH DOANH: tạo, đọc. Sửa · đổi · xoá · ảnh thêm ở `0323`.
 *
 * ĐKKD không có đường lập riêng: nó sinh ra trong CÙNG transaction với lượt lập (hoặc đổi) khách hàng — một
 * lượt *Lưu* không được để lại nửa việc (phản mục tiêu của bản thiết kế).
 */
@Injectable()
export class DkkdService {
  constructor(
    private readonly db: Db,
    private readonly identity: IdentityClient,
    private readonly documents: DocumentClient,
    private readonly scope: ScopeClient,
  ) {}

  // --- Ảnh giấy ĐKKD (`0323`, luật 3.1) -------------------------------------------------------------------------

  /**
   * Đọc được ĐKKD (và ảnh của nó) nếu đọc được ÍT NHẤT MỘT khách gắn — cùng hai nguồn quyền của `assertInScope`
   * (`customers.service`): TDV phụ trách trong phạm vi, hoặc `customer_access`. Quản trị luôn được. Không được thì
   * 404, không 403 (lối `0299`).
   */
  private async assertDocDuoc(dkkdId: string, me: AuthUser): Promise<void> {
    if (me.role === 'QUAN_TRI' && (await this.theoId(dkkdId))) return;
    const ids = await this.scope.userIdsFor(me);
    const r = await this.db.one(
      `SELECT 1 FROM cus.customer c
        WHERE c.dkkd_id = $1
          AND (c.tdv_user_id = ANY($2::uuid[])
               OR EXISTS (SELECT 1 FROM cus.customer_access a WHERE a.customer_id = c.id AND a.user_id = ANY($2::uuid[])))
        LIMIT 1`,
      [dkkdId, ids],
    );
    if (!r) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
  }

  private async assertSuaDuoc(dkkdId: string, me: AuthUser): Promise<void> {
    if (!(await this.theoId(dkkdId))) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
    if (!(await this.nguoiSuaDuoc(dkkdId)).includes(me.id)) {
      throw new ForbiddenException({
        code: 'NOT_DKKD_EDITOR',
        message: 'Chỉ trình dược viên phụ trách một khách hàng đang dùng đăng ký kinh doanh này mới thêm, gỡ ảnh được.',
      });
    }
  }

  async dsAnh(dkkdId: string, me: AuthUser) {
    await this.assertDocDuoc(dkkdId, me);
    const rows = await this.db.q<{ id: string; file_name: string; object_key: string; size_bytes: string; uploaded_by: string; uploaded_at: Date }>(
      `SELECT id, file_name, object_key, size_bytes::text, uploaded_by, uploaded_at
         FROM cus.dkkd_anh WHERE dkkd_id = $1 ORDER BY uploaded_at DESC, id`,
      [dkkdId],
    );
    const ten = rows.length === 0 ? {} : await this.identity.ten([...new Set(rows.map((r) => r.uploaded_by))]).catch(() => ({}));
    return rows.map((r) => ({
      id: r.id,
      fileName: r.file_name,
      objectKey: r.object_key,
      sizeBytes: r.size_bytes,
      uploadedBy: r.uploaded_by,
      uploadedByTen: (ten as Record<string, string | undefined>)[r.uploaded_by] ?? null,
      uploadedAt: r.uploaded_at,
    }));
  }

  /**
   * `0328` — gắn ảnh từ một TỆP TẠM (tải lên lúc hộp còn mở, chủ `TAM` = người tải). Đường gắn ảnh DUY NHẤT từ `0329`:
   * dạng thân cũ `{ fileName, objectKey, sizeBytes }` gỡ — khoá kho ở đó do người gọi gửi lên, và cả lượt gắn khoá của
   * tệp người khác (rồi gỡ ảnh ấy) lẫn lượt bị từ chối (rồi `goBoTep`) đều xoá được tệp không thuộc ĐKKD này.
   *
   * Thứ tự: kiểm quyền sửa ĐKKD (không tác dụng phụ) → `document` chuyển chủ tệp sang ĐKKD (chỉ tệp tạm CỦA người này)
   * → dòng ảnh + sự kiện CÙNG một transaction (`0329`: tới đó là hai câu tự commit — sự kiện hỏng thì dòng ảnh đã nằm
   * lại trỏ vào một tệp sắp bị gỡ). Transaction hỏng thì gỡ tệp — giờ nó mang chủ ĐKKD này, `go-bo` gỡ đúng nó.
   */
  async themAnhTuTepTam(dkkdId: string, fileId: string, me: AuthUser) {
    await this.assertSuaDuoc(dkkdId, me);
    const tep = await this.documents.nhanTepTam(fileId, me.id, dkkdId);
    try {
      const id = await this.db.tx(async (c) => {
        const r = await c.query<{ id: string }>(
          `INSERT INTO cus.dkkd_anh (dkkd_id, file_name, object_key, size_bytes, uploaded_by)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [dkkdId, tep.fileName, tep.objectKey, tep.sizeBytes, me.id],
        );
        await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
          'dkkd.anh',
          JSON.stringify(
            kemNguCanh({
              entity: 'dkkd',
              id: dkkdId,
              dkkdId,
              action: 'ANH_THEM',
              actorId: me.id,
              after: { fileName: tep.fileName },
              at: new Date().toISOString(),
            }),
          ),
        ]);
        return r.rows[0]!.id;
      });
      return { id, fileName: tep.fileName, objectKey: tep.objectKey, sizeBytes: tep.sizeBytes };
    } catch (e) {
      await this.documents.goBoTep(tep.objectKey, 'gắn ảnh đăng ký kinh doanh hỏng', { kind: 'DKKD', id: dkkdId, nguoiTai: me.id });
      throw e;
    }
  }

  async xoaAnh(dkkdId: string, anhId: string, me: AuthUser) {
    await this.assertSuaDuoc(dkkdId, me);
    const r = await this.db.q<{ object_key: string; file_name: string }>(
      `DELETE FROM cus.dkkd_anh WHERE id = $1 AND dkkd_id = $2 RETURNING object_key, file_name`,
      [anhId, dkkdId],
    );
    if (r.length === 0) throw new NotFoundException({ code: 'DOCUMENT_NOT_FOUND' });
    await this.db.q(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
      'dkkd.anh',
      JSON.stringify(kemNguCanh({ entity: 'dkkd', id: dkkdId, dkkdId, action: 'ANH_GO', actorId: me.id, before: { fileName: r[0]!.file_name }, at: new Date().toISOString() })),
    ]);
    // Gỡ tệp SAU khi dòng đã đi (nuốt lỗi như hồ sơ pháp lý — `goBoTep`): tệp sót lại chỉ tốn chỗ, không lộ ra đâu.
    await this.documents.goBoTep(r[0]!.object_key, 'gỡ ảnh đăng ký kinh doanh', { kind: 'DKKD', id: dkkdId, nguoiTai: null });
    return { ok: true };
  }

  /**
   * ĐKKD TỰ MẤT khi khách cuối cùng rời nó (luật 3.11) — gọi TRONG transaction vừa làm một khách rời ĐKKD (đổi ĐKKD,
   * xoá hẳn, xoá vĩnh viễn). Trả `true` nếu đã xoá.
   *
   * Khoá dòng ĐKKD `FOR UPDATE` TRƯỚC khi đếm: lượt gắn khách mới giữ `FOR SHARE` (`khoaDeGan`), nên hoặc lượt gắn
   * commit trước và lượt đếm thấy khách mới (giữ ĐKKD), hoặc ĐKKD mất trước và lượt gắn nhận 404 — không bao giờ
   * một khách trỏ tới ĐKKD đã xoá (C10). Đếm MỌI trạng thái: khách đã xoá thường vẫn giữ ĐKKD (luật 3.11).
   *
   * Ảnh xoá trên kho TRƯỚC dòng và FAIL CLOSED (`0317`): kho lỗi thì cả transaction lăn ngược — khách chưa rời,
   * bấm lại là xong (C3).
   */
  async xoaNeuHetKhach(c: PoolClient, dkkdId: string, me: AuthUser | null): Promise<boolean> {
    const d = (await c.query<DongDkkd>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE id = $1 FOR UPDATE`, [dkkdId])).rows[0];
    if (!d) return false;
    const con = await c.query(`SELECT 1 FROM cus.customer WHERE dkkd_id = $1 LIMIT 1`, [dkkdId]);
    if ((con.rowCount ?? 0) > 0) return false;
    await this.documents.xoaTepDkkd(dkkdId);
    await c.query(`DELETE FROM cus.dkkd_anh WHERE dkkd_id = $1`, [dkkdId]);
    await c.query(`DELETE FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [dkkdId]);
    await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
      'dkkd.purged',
      JSON.stringify(
        kemNguCanh({
          entity: 'dkkd',
          id: dkkdId,
          dkkdId,
          customerIds: [],
          action: 'PURGED',
          actorId: me?.id ?? null,
          before: tomTatDkkd(d),
          at: new Date().toISOString(),
        }),
      ),
    ]);
    return true;
  }

  async theoId(id: string): Promise<DongDkkd | null> {
    return (await this.db.one<DongDkkd>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [id])) ?? null;
  }

  async theoMst(mst: string): Promise<DongDkkd | null> {
    return (await this.db.one<DongDkkd>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE ma_so_thue = $1`, [mst])) ?? null;
  }

  /**
   * TRA MST (luật 3.5) — khớp ĐÚNG bản chuẩn, không tiền tố, không gần đúng: tra theo tên hay một phần MST là đường
   * dò pháp nhân của khách TDV khác.
   *
   * Không trả tên hay mã khách ĐANG HỢP TÁC nào — chỉ `soKhach`. NGOẠI LỆ DUY NHẤT là `khachDaXoa` cho dòng nhắc của
   * luật 3.14 (*"nếu là điểm bán cũ quay lại thì nhờ <TDV> khôi phục"*) — cùng mức lộ mà câu báo
   * `CUSTOMER_ID_NUMBER_RETIRED` đã có từ `0311`. Tên TDV tra hỏng thì `null`, không chặn lượt tra (lối `0311`).
   */
  async traMst(mstGo: string) {
    // `0329` — chữ cái hay ký tự lạ là gõ SAI, không lặng lẽ bỏ đi rồi tra (cùng luật đường GHI, `docDkkdVao`): bỏ đi
    // thì `01a08456721` khớp ĐKKD `0108456721` và trả về tên, người đại diện, số điện thoại của nó.
    if (/[^\d\s.\-]/.test(mstGo)) {
      throw new BadRequestException({
        code: 'DKKD_MST_INVALID',
        field: 'mst',
        message: 'Mã số thuế chỉ gồm chữ số (được có dấu cách, dấu chấm, gạch nối).',
      });
    }
    const mst = chuanMst(mstGo);
    if (mst === '') {
      throw new BadRequestException({ code: 'DKKD_MST_REQUIRED', field: 'mst', message: 'Phải điền Mã số thuế.' });
    }
    const d = await this.theoMst(mst);
    if (!d) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
    const khach = await this.db.q<{
      code: string;
      status: string;
      tdv_user_id: string;
      nguoi_phu_trach_ma_hang: string | null;
      co_so_y_te: string | null;
    }>(
      `SELECT code, status::text AS status, tdv_user_id, nguoi_phu_trach_ma_hang, co_so_y_te
         FROM cus.customer WHERE dkkd_id = $1 ORDER BY code`,
      [d.id],
    );
    const daXoa = khach.filter((k) => k.status === 'NGUNG_HOP_TAC');
    const ten: Record<string, string | undefined> =
      daXoa.length === 0
        ? {}
        : await this.identity.ten([...new Set(daXoa.map((k) => k.tdv_user_id))]).catch(() => ({}));
    return {
      ...tomTatDkkd(d),
      soKhach: khach.length - daXoa.length,
      khachDaXoa: daXoa.map((k) => ({
        ma: k.code,
        tenHienThi: tenHienThi({ ten: d.ten, nguoiPhuTrach: k.nguoi_phu_trach_ma_hang, coSoYTe: k.co_so_y_te }),
        tdvTen: ten[k.tdv_user_id] ?? null,
      })),
    };
  }

  /** `409 DKKD_MST_DUPLICATE` kèm tóm tắt ĐKKD đang giữ MST — giao diện chuyển sang gợi ý *Dùng ĐKKD này*. */
  private trungMst(d: DongDkkd): ConflictException {
    return new ConflictException({
      code: 'DKKD_MST_DUPLICATE',
      message: `Mã số thuế ${d.ma_so_thue} đã có đăng ký kinh doanh: ${d.ten}.`,
      field: 'dkkd.maSoThue',
      dkkd: tomTatDkkd(d),
    });
  }

  /**
   * Tạo một ĐKKD TRONG transaction của người gọi; trả id.
   *
   * Hỏi trước (câu trả lời có tên ĐKKD) VÀ bắt `23505` theo tên `uq_dkkd_mst` — hai lượt tạo cùng MST song song
   * (bấm đúp, hai TDV) đều qua được phép hỏi trước, chỉ chỉ mục chặn được lượt sau. Lượt thua đọc ĐKKD thắng qua
   * kết nối KHÁC (`this.db`): transaction của nó đã hỏng sau lỗi, mà dòng thắng đã commit nên thấy được.
   */
  async taoTrongGiaoDich(c: PoolClient, v: DkkdVao, me: AuthUser): Promise<string> {
    const co = await c.query<DongDkkd>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE ma_so_thue = $1`, [v.maSoThue]);
    if (co.rows[0]) throw this.trungMst(co.rows[0]);
    try {
      const r = await c.query<{ id: string }>(
        `INSERT INTO cus.dang_ky_kinh_doanh
           (ten, so_nha_phuong_xa, nguoi_dai_dien, chuc_danh, dien_thoai, ma_so_thue, tao_boi, sua_boi)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
         RETURNING id`,
        [v.ten, v.soNhaPhuongXa, v.nguoiDaiDien, v.chucDanh, v.dienThoai, v.maSoThue, me.id],
      );
      const id = r.rows[0]!.id;
      await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
        'dkkd.created',
        JSON.stringify(
          kemNguCanh({ entity: 'dkkd', id, dkkdId: id, action: 'CREATED', actorId: me.id, after: v, at: new Date().toISOString() }),
        ),
      ]);
      return id;
    } catch (e) {
      const loi = e as { code?: string; constraint?: string } | null;
      if (loi?.code === PG.uniqueViolation && loi.constraint === UQ_DKKD_MST) {
        const thang = await this.theoMst(v.maSoThue);
        if (thang) throw this.trungMst(thang);
      }
      throw e;
    }
  }

  /**
   * Gắn một ĐKKD ĐÃ CÓ: khoá CHIA SẺ dòng ĐKKD trong transaction của người gọi rồi kiểm còn tồn tại — một lượt
   * xoá ĐKKD hết khách (khoá `FOR UPDATE`, `0323`) phải chờ lượt gắn này hoặc lượt gắn thấy nó đã mất.
   */
  async khoaDeGan(c: PoolClient, id: string): Promise<void> {
    const r = await c.query(`SELECT 1 FROM cus.dang_ky_kinh_doanh WHERE id = $1 FOR SHARE`, [id]);
    if (r.rowCount === 0) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
  }

  /**
   * Người SỬA ĐƯỢC một ĐKKD (§6 của bản thiết kế): TDV phụ trách ÍT NHẤT MỘT khách ĐANG HỢP TÁC gắn với nó.
   *
   * DẪN XUẤT, không lưu thành cột: đổi TDV phụ trách (`0031`), bàn giao lúc vô hiệu hoá tài khoản (`0085`), xoá
   * hay khôi phục khách đều tự chuyển quyền theo — không đường nào phải nhớ cập nhật thêm một bảng quyền. Chỉ còn
   * khách đã xoá thì không (cùng lẽ `0312`: khách đã xoá không sửa được thông tin).
   */
  async nguoiSuaDuoc(dkkdId: string, c?: PoolClient): Promise<string[]> {
    const sql = `SELECT DISTINCT tdv_user_id FROM cus.customer WHERE dkkd_id = $1 AND status = 'DANG_HOP_TAC'`;
    const rows = c
      ? (await c.query<{ tdv_user_id: string }>(sql, [dkkdId])).rows
      : await this.db.q<{ tdv_user_id: string }>(sql, [dkkdId]);
    return rows.map((r) => r.tdv_user_id);
  }

  /** `PATCH /customers/dkkd/:id` — một transaction riêng. */
  async sua(id: string, v: DkkdVao, phienBan: number, me: AuthUser) {
    await this.db.tx((c) => this.suaTrongGiaoDich(c, id, v, phienBan, me));
    const d = await this.theoId(id);
    return { ...tomTatDkkd(d!), suaLuc: d!.sua_luc, suaBoi: d!.sua_boi };
  }

  /**
   * Sửa sáu trường của một ĐKKD DÙNG CHUNG (luật 3.6, 3.13) trong transaction của người gọi.
   *
   * Thứ tự kiểm có chủ ý: khoá dòng (`FOR UPDATE`) → 404 → QUYỀN (403 mạnh hơn mọi câu trả lời khác) → không đổi gì
   * thì xong, không tăng phiên bản → PHIÊN BẢN lệch thì 409 kèm bản hiện tại (người lưu sau thấy bảng so sánh,
   * không ghi đè lặng lẽ) → MST trùng ĐKKD khác thì 409.
   *
   * `boQuaQuyen` chỉ cho lượt LẬP KHÁCH gắn-và-sửa (`dkkd: { id, sua }`, A8): người lập chính là TDV phụ trách
   * khách sắp gắn, nên họ là người sửa được ngay khi lượt ấy commit.
   */
  async suaTrongGiaoDich(
    c: PoolClient,
    id: string,
    v: DkkdVao,
    phienBan: number,
    me: AuthUser,
    o: { boQuaQuyen?: boolean } = {},
  ): Promise<void> {
    const cu = (await c.query<DongDkkd>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE id = $1 FOR UPDATE`, [id])).rows[0];
    if (!cu) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
    if (!o.boQuaQuyen && !(await this.nguoiSuaDuoc(id, c)).includes(me.id)) {
      throw new ForbiddenException({
        code: 'NOT_DKKD_EDITOR',
        message: 'Chỉ trình dược viên phụ trách một khách hàng đang dùng đăng ký kinh doanh này mới sửa được.',
      });
    }
    const doi =
      cu.ten !== v.ten ||
      cu.so_nha_phuong_xa !== v.soNhaPhuongXa ||
      cu.nguoi_dai_dien !== v.nguoiDaiDien ||
      cu.chuc_danh !== v.chucDanh ||
      cu.dien_thoai !== v.dienThoai ||
      cu.ma_so_thue !== v.maSoThue;
    if (!doi) return;
    if (cu.phien_ban !== phienBan) {
      const ten = await this.identity
        .ten([cu.sua_boi])
        .then((m) => m[cu.sua_boi] ?? null)
        .catch(() => null);
      throw new ConflictException({
        code: 'DKKD_CONCURRENT_UPDATE',
        message: `${ten ?? 'Người khác'} vừa lưu thay đổi cho đăng ký kinh doanh này. Tải bản mới rồi sửa tiếp.`,
        hienTai: { ...tomTatDkkd(cu), suaLuc: cu.sua_luc, suaBoiTen: ten },
      });
    }
    if (cu.ma_so_thue !== v.maSoThue) {
      const khac = (
        await c.query<DongDkkd>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE ma_so_thue = $1 AND id <> $2`, [v.maSoThue, id])
      ).rows[0];
      if (khac) throw this.trungMst(khac);
    }
    await c
      .query(
        `UPDATE cus.dang_ky_kinh_doanh
            SET ten = $3, so_nha_phuong_xa = $4, nguoi_dai_dien = $5, chuc_danh = $6, dien_thoai = $7, ma_so_thue = $8,
                phien_ban = phien_ban + 1, sua_luc = now(), sua_boi = $9
          WHERE id = $1 AND phien_ban = $2`,
        [id, phienBan, v.ten, v.soNhaPhuongXa, v.nguoiDaiDien, v.chucDanh, v.dienThoai, v.maSoThue, me.id],
      )
      .catch(async (e: unknown) => {
        const loi = e as { code?: string; constraint?: string } | null;
        if (loi?.code === PG.uniqueViolation && loi.constraint === UQ_DKKD_MST) {
          const thang = await this.theoMst(v.maSoThue);
          if (thang) throw this.trungMst(thang);
        }
        throw e;
      });
    /*
     * MỘT sự kiện, mang MỌI khách gắn (kể cả đã xoá): `reporting` nghe `dkkd.#` và đồng bộ lại từng khách — tên
     * HKD, MST, địa chỉ của hồ sơ thuộc CẢ những TDV khác đổi theo (B10). Nhật ký nghe `#` nên lượt sửa có đúng
     * một dòng (B11), không phải N dòng `customer.changed`.
     */
    const khach = (await c.query<{ id: string }>(`SELECT id FROM cus.customer WHERE dkkd_id = $1`, [id])).rows;
    await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
      'dkkd.changed',
      JSON.stringify(
        kemNguCanh({
          entity: 'dkkd',
          id,
          dkkdId: id,
          customerIds: khach.map((k) => k.id),
          action: 'UPDATED',
          actorId: me.id,
          before: tomTatDkkd(cu),
          after: { ...v, id, phienBan: cu.phien_ban + 1 },
          at: new Date().toISOString(),
        }),
      ),
    ]);
  }

  /**
   * Khối `dkkd` của `GET /customers/:id`. Chỉ SỐ LƯỢNG khách dùng chung — không tên, không mã khách của TDV khác
   * (§6 của bản thiết kế). `soKhachTdvKhac` tính so với TDV phụ trách CHÍNH khách đang xem.
   */
  async khoiCuaKhach(khach: { dkkd_id: string; tdv_user_id: string }, me: AuthUser) {
    const d = await this.theoId(khach.dkkd_id);
    if (!d) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
    const dem = await this.db.one<{ so: string; khac: string }>(
      `SELECT count(*) AS so, count(*) FILTER (WHERE tdv_user_id <> $2) AS khac
         FROM cus.customer WHERE dkkd_id = $1 AND status = 'DANG_HOP_TAC'`,
      [d.id, khach.tdv_user_id],
    );
    const ten = await this.identity
      .ten([d.sua_boi])
      .then((m) => m[d.sua_boi] ?? null)
      .catch(() => null);
    return {
      ...tomTatDkkd(d),
      soKhach: Number(dem?.so ?? 0),
      soKhachTdvKhac: Number(dem?.khac ?? 0),
      suaLuc: d.sua_luc,
      suaBoiTen: ten,
      // Cờ của MÁY CHỦ — giao diện không tự suy quyền từ vai trò (F6).
      suaDuoc: (await this.nguoiSuaDuoc(d.id)).includes(me.id),
    };
  }
}
