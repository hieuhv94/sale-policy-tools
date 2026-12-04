/**
 * THÔNG TIN GIAO HÀNG (`0298`) — đọc, gửi duyệt, duyệt, không duyệt, xoá.
 *
 * Luật thuần (bước kế, ai được duyệt, ai nhận thông báo) ở `luong.ts`; tệp này chỉ đọc/ghi CSDL
 * và gọi đúng các hàm ấy. Lược đồ và lý do hai bảng: `db/migrations/0139_thong_tin_giao_hang.sql`.
 *
 * MỌI LƯỢT GHI một transaction, và sự kiện thông báo ghi vào `cus.outbox` TRONG cùng transaction
 * (nếp của cả hệ thống): lượt duyệt hỏng giữa chừng thì không thư nào bay đi.
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { kemNguCanh, paged, PG, pgCode, type AuthUser, type Page } from '@csbh/http-kit';
import { Db } from '../infra/db.js';
import { tenHienThi } from '../dkkd/ten-hien-thi.js';
import { IdentityClient } from '../infra/identity.client.js';
import { CustomersService } from '../customers/customers.service.js';
import {
  buocDuyet,
  duocDuyet,
  nguoiNhan,
  type HanhDongDuyet,
  type LoaiYc,
  type SuKien,
  type TrangThaiGh,
  type Vai,
} from './luong.js';

/** Tên chỉ mục "một yêu cầu đang chờ mỗi TTGH" — bắt `23505` theo TÊN (bài học `0197`). */
export const UQ_MOT_YEU_CAU_CHO = 'uq_giao_hang_mot_yeu_cau_cho';

export type NoiDungGh = { diaChi: string; tenNguoiNhan: string; sdtNguoiNhan: string };
export type GuiDuyet = { tbpUserId: string; keToanUserId: string; ghiChu?: string | undefined };

type DongGh = {
  id: string;
  customer_id: string;
  dia_chi: string;
  ten_nguoi_nhan: string;
  sdt_nguoi_nhan: string;
  trang_thai: TrangThaiGh;
  da_duyet_luc: Date | null;
  tao_luc: Date;
};
type DongYc = {
  id: string;
  giao_hang_id: string;
  loai: LoaiYc;
  trang_thai: TrangThaiGh;
  dia_chi_moi: string | null;
  ten_nguoi_nhan_moi: string | null;
  sdt_nguoi_nhan_moi: string | null;
  ghi_chu: string | null;
  tdv_user_id: string;
  tbp_user_id: string;
  ke_toan_user_id: string;
  gui_luc: Date;
  tbp_luc: Date | null;
};
type Khach = { id: string; code: string; name: string; tdv_user_id: string; status: string; ten_hien_thi: string };

type Q = { query: <T = unknown>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }> };

@Injectable()
export class GiaoHangService {
  constructor(
    private readonly db: Db,
    private readonly identity: IdentityClient,
    private readonly customers: CustomersService,
  ) {}

  // --- Đọc -----------------------------------------------------------------

  /**
   * Danh sách TTGH của một khách, kèm yêu cầu đang chờ (nếu có).
   *
   * Thứ tự (khách hàng duyệt mockup 15/11): dòng CÓ VIỆC lên trước — không duyệt, rồi đang chờ —
   * sau đó đã duyệt theo ngày duyệt mới nhất. `coTheDuyet` tính theo NGƯỜI ĐỌC, để giao diện không
   * phải suy lại luật duyệt (một bản chép thứ hai của `duocDuyet` sẽ trôi).
   */
  async danhSach(customerId: string, me: AuthUser) {
    await this.customers.byId(customerId, me); // 404 / 403 theo phạm vi khách hàng
    const kh = await this.khach(customerId);
    const ghs = await this.db.q<DongGh & { yc: DongYc | null }>(
      `SELECT g.*, to_jsonb(y) AS yc
         FROM cus.giao_hang g
         LEFT JOIN cus.giao_hang_yeu_cau y
                ON y.giao_hang_id = g.id AND y.trang_thai IN ('CHO_TBP', 'CHO_KT')
        WHERE g.customer_id = $1 AND g.da_xoa_luc IS NULL
        ORDER BY CASE WHEN g.trang_thai = 'KHONG_DUYET' THEN 0
                      WHEN y.id IS NOT NULL THEN 1 ELSE 2 END,
                 g.da_duyet_luc DESC NULLS LAST, g.tao_luc DESC, g.id`,
      [customerId],
    );
    const ten = await this.identity.ten(
      ghs.flatMap((g) => (g.yc ? [g.yc.tdv_user_id, g.yc.tbp_user_id, g.yc.ke_toan_user_id] : [])),
    );
    return {
      laTdvPhuTrach: kh.tdv_user_id === me.id && me.role === 'TDV',
      items: ghs.map((g) => ({
        id: g.id,
        diaChi: g.dia_chi,
        tenNguoiNhan: g.ten_nguoi_nhan,
        sdtNguoiNhan: g.sdt_nguoi_nhan,
        trangThai: g.trang_thai,
        daDuyetLuc: g.da_duyet_luc,
        taoLuc: g.tao_luc,
        yeuCau: g.yc
          ? {
              id: g.yc.id,
              loai: g.yc.loai,
              trangThai: g.yc.trang_thai,
              ...(g.yc.loai === 'SUA'
                ? {
                    deXuat: {
                      diaChi: g.yc.dia_chi_moi,
                      tenNguoiNhan: g.yc.ten_nguoi_nhan_moi,
                      sdtNguoiNhan: g.yc.sdt_nguoi_nhan_moi,
                    },
                  }
                : {}),
              ghiChu: g.yc.ghi_chu,
              guiLuc: g.yc.gui_luc,
              tbpLuc: g.yc.tbp_luc,
              nguoiGui: ten[g.yc.tdv_user_id] ?? null,
              tbp: { id: g.yc.tbp_user_id, ten: ten[g.yc.tbp_user_id] ?? null },
              keToan: { id: g.yc.ke_toan_user_id, ten: ten[g.yc.ke_toan_user_id] ?? null },
              coTheDuyet:
                (g.yc.trang_thai === 'CHO_TBP' &&
                  duocDuyet('TBP_DUYET', { tbpUserId: g.yc.tbp_user_id, keToanUserId: g.yc.ke_toan_user_id }, me)) ||
                (g.yc.trang_thai === 'CHO_KT' &&
                  duocDuyet('KT_DUYET', { tbpUserId: g.yc.tbp_user_id, keToanUserId: g.yc.ke_toan_user_id }, me)),
            }
          : null,
      })),
    };
  }

  /**
   * Hộp *Việc của tôi — Thông tin giao hàng* (luật 13 của kế hoạch).
   *
   *   - TDV: mọi TTGH của khách MÌNH PHỤ TRÁCH đang có yêu cầu chờ, cộng mọi TTGH `KHONG_DUYET`.
   *   - TBP / Kế toán: yêu cầu đang chờ CHÍNH MÌNH, đúng bước.
   *   - Vai trò khác: rỗng.
   */
  async viec(me: AuthUser, page: Page) {
    if (!['TDV', 'TBP', 'KE_TOAN'].includes(me.role)) return paged([], page);
    const rows = await this.db.q<Record<string, unknown> & { total_count: string }>(
      `SELECT g.id, g.customer_id AS "customerId", c.code AS "customerCode", d.ten AS "tenHkd",
              c.nguoi_phu_trach_ma_hang AS "nguoiPhuTrach", c.co_so_y_te AS "coSoYTe",
              g.dia_chi AS "diaChi", g.ten_nguoi_nhan AS "tenNguoiNhan", g.sdt_nguoi_nhan AS "sdtNguoiNhan",
              g.trang_thai AS "trangThaiGh",
              y.id AS "yeuCauId", y.loai, y.trang_thai AS "trangThaiYc", y.gui_luc AS "guiLuc",
              y.dia_chi_moi AS "diaChiMoi", y.ten_nguoi_nhan_moi AS "tenNguoiNhanMoi",
              y.sdt_nguoi_nhan_moi AS "sdtNguoiNhanMoi",
              g.cap_nhat_luc AS "capNhatLuc",
              count(*) OVER() AS total_count
         FROM cus.giao_hang g
         JOIN cus.customer c ON c.id = g.customer_id
         JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id
         LEFT JOIN cus.giao_hang_yeu_cau y
                ON y.giao_hang_id = g.id AND y.trang_thai IN ('CHO_TBP', 'CHO_KT')
        WHERE g.da_xoa_luc IS NULL
          AND CASE $1::text
                WHEN 'TDV' THEN c.tdv_user_id = $2 AND (y.id IS NOT NULL OR g.trang_thai = 'KHONG_DUYET')
                WHEN 'TBP' THEN y.trang_thai = 'CHO_TBP' AND y.tbp_user_id = $2
                ELSE y.trang_thai = 'CHO_KT' AND y.ke_toan_user_id = $2
              END
        ORDER BY CASE WHEN g.trang_thai = 'KHONG_DUYET' THEN 0 ELSE 1 END,
                 coalesce(y.gui_luc, g.cap_nhat_luc) DESC, g.id
        LIMIT $3 OFFSET $4`,
      [me.role, me.id, page.limit, page.offset],
    );
    // `0324` — tên HIỂN THỊ ghép ở MỘT chỗ (`tenHienThi`), không ghép lại bằng SQL.
    const hienThi = rows.map(({ tenHkd, nguoiPhuTrach, coSoYTe, ...r }) => ({
      ...r,
      customerName: tenHienThi({
        ten: String(tenHkd),
        nguoiPhuTrach: (nguoiPhuTrach as string | null) ?? null,
        coSoYTe: (coSoYTe as string | null) ?? null,
      }),
    }));
    return paged(hienThi, page);
  }

  // --- Ghi của TDV ----------------------------------------------------------

  /** THÊM một TTGH — tạo ở `CHO_TBP` cùng yêu cầu `THEM`. */
  async them(customerId: string, nd: NoiDungGh, gd: GuiDuyet, me: AuthUser) {
    const kh = await this.khachCuaTdv(customerId, me);
    await this.kiemNguoiDuyet(gd);
    const id = await this.db.tx(async (c) => {
      const gh = (
        await c.query<{ id: string }>(
          `INSERT INTO cus.giao_hang (customer_id, dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, trang_thai)
           VALUES ($1, $2, $3, $4, 'CHO_TBP') RETURNING id`,
          [customerId, nd.diaChi, nd.tenNguoiNhan, nd.sdtNguoiNhan],
        )
      ).rows[0]!.id;
      const yc = await this.taoYeuCau(c, gh, 'THEM', null, gd, me);
      await this.capQuyen(c, customerId, gd);
      await this.bao(c, 'GUI', 'THEM', kh, { ...nd, giaoHangId: gh, yeuCauId: yc }, gd, me);
      return gh;
    });
    return this.mot(customerId, id, me);
  }

  /**
   * SỬA một TTGH.
   *
   *   - `DA_DUYET`, không có yêu cầu chờ → yêu cầu `SUA` mang ba giá trị đề xuất; ba cột của TTGH
   *     KHÔNG đổi (bản cũ còn hiệu lực). Không đổi gì so với bản đang áp dụng → `400 GIAO_HANG_UNCHANGED`.
   *   - `KHONG_DUYET` (thêm mới bị từ chối) → SỬA RỒI GỬI LẠI (khách hàng chốt 15/11): ghi thẳng ba
   *     cột, TTGH về `CHO_TBP`, yêu cầu mới loại `THEM` — đi lại từ TBP như một thông tin mới.
   *   - đang chờ → `409 GIAO_HANG_LOCKED`.
   */
  async sua(customerId: string, ghId: string, nd: NoiDungGh, gd: GuiDuyet, me: AuthUser) {
    const kh = await this.khachCuaTdv(customerId, me);
    const gh = await this.ghCuaKhach(customerId, ghId);
    await this.khongDangCho(gh.id);
    if (gh.trang_thai === 'DA_DUYET') {
      if (gh.dia_chi === nd.diaChi && gh.ten_nguoi_nhan === nd.tenNguoiNhan && gh.sdt_nguoi_nhan === nd.sdtNguoiNhan) {
        throw new BadRequestException({
          code: 'GIAO_HANG_UNCHANGED',
          message: 'Thông tin giao hàng chưa thay đổi gì so với bản đang áp dụng.',
        });
      }
    } else if (gh.trang_thai !== 'KHONG_DUYET') {
      throw this.loiTrangThai();
    }
    await this.kiemNguoiDuyet(gd);
    await this.db.tx(async (c) => {
      let loai: LoaiYc;
      if (gh.trang_thai === 'DA_DUYET') {
        loai = 'SUA';
        await this.taoYeuCau(c, gh.id, 'SUA', nd, gd, me);
      } else {
        loai = 'THEM';
        await c.query(
          `UPDATE cus.giao_hang SET dia_chi = $2, ten_nguoi_nhan = $3, sdt_nguoi_nhan = $4,
                  trang_thai = 'CHO_TBP', cap_nhat_luc = now() WHERE id = $1`,
          [gh.id, nd.diaChi, nd.tenNguoiNhan, nd.sdtNguoiNhan],
        );
        await this.taoYeuCau(c, gh.id, 'THEM', null, gd, me);
      }
      await this.capQuyen(c, customerId, gd);
      await this.bao(
        c,
        'GUI',
        loai,
        kh,
        { ...nd, giaoHangId: gh.id, ...(loai === 'SUA' ? { cu: noiDung(gh) } : {}) },
        gd,
        me,
      );
    });
    return this.mot(customerId, gh.id, me);
  }

  /**
   * XOÁ một TTGH.
   *
   *   - `KHONG_DUYET` → xoá NGAY, không cần duyệt, không thông báo ai (khách hàng chốt). Vẫn ghi
   *     một sự kiện không người nhận để nhật ký có vết.
   *   - `DA_DUYET`, không có yêu cầu chờ → yêu cầu `XOA`, cần `gd`. TTGH còn hiệu lực tới khi Kế
   *     toán duyệt.
   *   - đang chờ → `409 GIAO_HANG_LOCKED`.
   */
  async xoa(customerId: string, ghId: string, gd: GuiDuyet | null, me: AuthUser) {
    const kh = await this.khachCuaTdv(customerId, me, { choPhepNgung: true });
    const gh = await this.ghCuaKhach(customerId, ghId);
    await this.khongDangCho(gh.id);
    if (gh.trang_thai === 'KHONG_DUYET') {
      await this.db.tx(async (c) => {
        await c.query(`UPDATE cus.giao_hang SET da_xoa_luc = now(), cap_nhat_luc = now() WHERE id = $1`, [gh.id]);
        await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
          'giao_hang.xoa_khong_duyet',
          JSON.stringify(
            kemNguCanh({ entity: 'giao_hang', id: gh.id, customerId, actorId: me.id, action: 'GIAO_HANG_XOA_KHONG_DUYET', before: noiDung(gh), at: new Date().toISOString() }),
          ),
        ]);
      });
      return { ok: true, daXoa: true };
    }
    if (gh.trang_thai !== 'DA_DUYET') throw this.loiTrangThai();
    if (!gd) {
      throw new BadRequestException({
        code: 'VALIDATION_FAILED',
        field: 'tbpUserId',
        message: 'Chọn Trưởng bộ phận và Kế toán duyệt việc xoá.',
      });
    }
    if (kh.status !== 'DANG_HOP_TAC') throw this.loiNgung();
    await this.kiemNguoiDuyet(gd);
    await this.db.tx(async (c) => {
      await this.taoYeuCau(c, gh.id, 'XOA', null, gd, me);
      await this.capQuyen(c, customerId, gd);
      await this.bao(c, 'GUI', 'XOA', kh, { ...noiDung(gh), giaoHangId: gh.id }, gd, me);
    });
    return { ok: true, daXoa: false, ...(await this.mot(customerId, gh.id, me)) };
  }

  // --- Duyệt ----------------------------------------------------------------

  /**
   * TBP hoặc Kế toán duyệt / không duyệt một yêu cầu.
   *
   * `FOR UPDATE` trên yêu cầu: hai lượt bấm song song (hai tab) cùng đọc `CHO_TBP` thì lượt thứ
   * hai chờ, đọc lại `CHO_KT` và bị `buocDuyet` từ chối — không duyệt hai lần, không hai lá thư.
   */
  async duyet(ycId: string, dongY: boolean, ghiChu: string | undefined, me: AuthUser) {
    const kq = await this.db.tx(async (c) => {
      const yc = (await c.query<DongYc>(`SELECT * FROM cus.giao_hang_yeu_cau WHERE id = $1 FOR UPDATE`, [ycId]))
        .rows[0];
      if (!yc) throw new NotFoundException({ code: 'GIAO_HANG_NOT_FOUND' });
      const gh = (await c.query<DongGh>(`SELECT * FROM cus.giao_hang WHERE id = $1 FOR UPDATE`, [yc.giao_hang_id]))
        .rows[0]!;
      const cuaTbp = yc.trang_thai === 'CHO_TBP';
      const hd: HanhDongDuyet = cuaTbp ? (dongY ? 'TBP_DUYET' : 'TBP_KHONG') : dongY ? 'KT_DUYET' : 'KT_KHONG';
      const nguoi = { tbpUserId: yc.tbp_user_id, keToanUserId: yc.ke_toan_user_id };
      // Hỏi QUYỀN trước trạng thái: người không liên quan không được biết yêu cầu đang ở bước nào.
      const laNguoiDuyet = duocDuyet('TBP_DUYET', nguoi, me) || duocDuyet('KT_DUYET', nguoi, me);
      if (!laNguoiDuyet) {
        throw new ForbiddenException({
          code: 'GIAO_HANG_NOT_APPROVER',
          message: 'Bạn không phải người được chọn duyệt yêu cầu này.',
        });
      }
      const buoc = DANG_CHO_YC.includes(yc.trang_thai) && duocDuyet(hd, nguoi, me) ? buocDuyet(yc.loai, yc.trang_thai, hd) : null;
      if (!buoc) throw this.loiTrangThai();

      await c.query(
        `UPDATE cus.giao_hang_yeu_cau
            SET trang_thai = $2::cus.giao_hang_tt,
                tbp_luc = CASE WHEN $3 THEN now() ELSE tbp_luc END,
                kt_luc  = CASE WHEN $3 THEN kt_luc ELSE now() END,
                ghi_chu_khong_duyet = $4
          WHERE id = $1`,
        [yc.id, buoc.yc, cuaTbp, dongY ? null : (ghiChu ?? null)],
      );
      if (buoc.gh === 'XOA') {
        await c.query(`UPDATE cus.giao_hang SET da_xoa_luc = now(), cap_nhat_luc = now() WHERE id = $1`, [gh.id]);
      } else if (buoc.gh !== 'GIU') {
        await c.query(
          `UPDATE cus.giao_hang
              SET trang_thai = $2::cus.giao_hang_tt,
                  dia_chi = CASE WHEN $3 THEN $4 ELSE dia_chi END,
                  ten_nguoi_nhan = CASE WHEN $3 THEN $5 ELSE ten_nguoi_nhan END,
                  sdt_nguoi_nhan = CASE WHEN $3 THEN $6 ELSE sdt_nguoi_nhan END,
                  da_duyet_luc = CASE WHEN $2::cus.giao_hang_tt = 'DA_DUYET' THEN now() ELSE da_duyet_luc END,
                  cap_nhat_luc = now()
            WHERE id = $1`,
          [gh.id, buoc.gh, buoc.apDungDeXuat, yc.dia_chi_moi, yc.ten_nguoi_nhan_moi, yc.sdt_nguoi_nhan_moi],
        );
      }
      const kh = await this.khach(gh.customer_id, c);
      await this.bao(
        c,
        hd,
        yc.loai,
        kh,
        {
          ...(yc.loai === 'SUA'
            ? { diaChi: yc.dia_chi_moi!, tenNguoiNhan: yc.ten_nguoi_nhan_moi!, sdtNguoiNhan: yc.sdt_nguoi_nhan_moi!, cu: noiDung(gh) }
            : noiDung(gh)),
          giaoHangId: gh.id,
          yeuCauId: yc.id,
          ...(dongY || !ghiChu ? {} : { ghiChuKhongDuyet: ghiChu }),
        },
        { tbpUserId: yc.tbp_user_id, keToanUserId: yc.ke_toan_user_id, ghiChu: yc.ghi_chu ?? undefined },
        me,
      );
      return { customerId: gh.customer_id, ghId: gh.id, xoa: buoc.gh === 'XOA' };
    });
    return kq.xoa ? { ok: true, daXoa: true } : this.mot(kq.customerId, kq.ghId, me);
  }

  // --- Phần dùng chung -------------------------------------------------------

  private async mot(customerId: string, ghId: string, me: AuthUser) {
    const ds = await this.danhSach(customerId, me);
    return ds.items.find((x) => x.id === ghId) ?? null;
  }

  private async khach(id: string, c?: Q): Promise<Khach> {
    // `0322` — tên HKD ở ĐKKD.
    const sql = `SELECT c.id, c.code, d.ten AS name, c.tdv_user_id, c.status::text AS status,
                        c.nguoi_phu_trach_ma_hang, c.co_so_y_te
                   FROM cus.customer c JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id WHERE c.id = $1`;
    type Dong = Omit<Khach, 'ten_hien_thi'> & { nguoi_phu_trach_ma_hang: string | null; co_so_y_te: string | null };
    const r = c ? (await c.query<Dong>(sql, [id])).rows[0] : await this.db.one<Dong>(sql, [id]);
    if (!r) throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND' });
    // `0324` — thư giao hàng nói TÊN HIỂN THỊ.
    return { ...r, ten_hien_thi: tenHienThi({ ten: r.name, nguoiPhuTrach: r.nguoi_phu_trach_ma_hang, coSoYTe: r.co_so_y_te }) };
  }

  /** Chỉ TDV PHỤ TRÁCH thêm/sửa/xoá TTGH (luật `0227` của thông tin khách hàng). */
  private async khachCuaTdv(customerId: string, me: AuthUser, o: { choPhepNgung?: boolean } = {}) {
    await this.customers.byId(customerId, me);
    const kh = await this.khach(customerId);
    if (me.role !== 'TDV' || kh.tdv_user_id !== me.id) {
      throw new ForbiddenException({
        code: 'NOT_OWNING_TDV',
        message: 'Chỉ Trình dược viên phụ trách khách hàng này mới làm được việc này.',
      });
    }
    // Khách đã ngừng hợp tác: không gửi thêm yêu cầu nào; xoá một TTGH không duyệt thì vẫn được.
    if (!o.choPhepNgung && kh.status !== 'DANG_HOP_TAC') throw this.loiNgung();
    return kh;
  }

  private async ghCuaKhach(customerId: string, ghId: string): Promise<DongGh> {
    const gh = await this.db.one<DongGh>(
      `SELECT * FROM cus.giao_hang WHERE id = $1 AND customer_id = $2 AND da_xoa_luc IS NULL`,
      [ghId, customerId],
    );
    if (!gh) throw new NotFoundException({ code: 'GIAO_HANG_NOT_FOUND' });
    return gh;
  }

  private async khongDangCho(ghId: string): Promise<void> {
    const cho = await this.db.one(
      `SELECT 1 FROM cus.giao_hang_yeu_cau WHERE giao_hang_id = $1 AND trang_thai IN ('CHO_TBP', 'CHO_KT')`,
      [ghId],
    );
    if (cho) throw this.loiKhoa();
  }

  /** Người TDV chọn: tồn tại, còn hoạt động, đúng vai trò (cùng mã lỗi lượt gửi duyệt CSBH). */
  private async kiemNguoiDuyet(gd: GuiDuyet): Promise<void> {
    const users = await this.identity.kiemNguoi([gd.tbpUserId, gd.keToanUserId]);
    const o = [
      { id: gd.tbpUserId, truong: 'tbpUserId', vai: 'TBP', nhan: 'Trưởng bộ phận duyệt' },
      { id: gd.keToanUserId, truong: 'keToanUserId', vai: 'KE_TOAN', nhan: 'Kế toán duyệt' },
    ];
    for (const x of o) {
      const u = users[x.id];
      if (!u || !u.isActive) {
        throw new UnprocessableEntityException({
          code: 'ASSIGNEE_INACTIVE',
          field: x.truong,
          message: `Tài khoản chọn cho ô "${x.nhan}" không còn hoạt động. Chọn người khác.`,
        });
      }
      if (u.role !== x.vai) {
        throw new UnprocessableEntityException({
          code: 'ASSIGNEE_WRONG_ROLE',
          field: x.truong,
          message: `Ô "${x.nhan}" phải chọn tài khoản ${x.vai}, người vừa chọn là ${u.role}.`,
        });
      }
    }
  }

  private async taoYeuCau(c: Q, ghId: string, loai: LoaiYc, deXuat: NoiDungGh | null, gd: GuiDuyet, me: AuthUser) {
    try {
      return (
        await c.query<{ id: string }>(
          `INSERT INTO cus.giao_hang_yeu_cau
             (giao_hang_id, loai, trang_thai, dia_chi_moi, ten_nguoi_nhan_moi, sdt_nguoi_nhan_moi,
              ghi_chu, tdv_user_id, tbp_user_id, ke_toan_user_id)
           VALUES ($1, $2, 'CHO_TBP', $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
          [
            ghId,
            loai,
            deXuat?.diaChi ?? null,
            deXuat?.tenNguoiNhan ?? null,
            deXuat?.sdtNguoiNhan ?? null,
            gd.ghiChu ?? null,
            me.id,
            gd.tbpUserId,
            gd.keToanUserId,
          ],
        )
      ).rows[0]!.id;
    } catch (e) {
      // Hai lượt gửi song song cho cùng một TTGH: phép kiểm `khongDangCho` cùng thấy "chưa có",
      // chỉ mục phần duy nhất là chốt thật.
      const loi = e as { constraint?: string };
      if (pgCode(e) === PG.uniqueViolation && loi.constraint === UQ_MOT_YEU_CAU_CHO) throw this.loiKhoa();
      throw e;
    }
  }

  /** TBP/KT được chọn tự có quyền mở trang khách hàng ấy (luật 9) — cùng bảng `0031`. */
  private async capQuyen(c: Q, customerId: string, gd: GuiDuyet) {
    await c.query(
      `INSERT INTO cus.customer_access (customer_id, user_id)
       SELECT $1::uuid, x FROM unnest($2::uuid[]) AS x
       ON CONFLICT DO NOTHING`,
      [customerId, [gd.tbpUserId, gd.keToanUserId]],
    );
  }

  /**
   * Sự kiện `giao_hang.<sự kiện>` mang SẴN hai tập id (VIỆC / TIN) — `notification` chỉ phát.
   *
   * TDV ở đây là TDV PHỤ TRÁCH HIỆN TẠI của khách, không phải người đã gửi: đổi TDV phụ trách thì
   * yêu cầu đang chờ đi theo khách (luật 10), và kết quả duyệt phải tới người đang cầm khách.
   * Người vừa bấm không nhận thư về việc chính mình làm.
   */
  private async bao(
    c: Q,
    su: SuKien,
    loai: LoaiYc,
    kh: Khach,
    nd: NoiDungGh & { giaoHangId: string; yeuCauId?: string; cu?: NoiDungGh; ghiChuKhongDuyet?: string },
    gd: GuiDuyet,
    me: AuthUser,
  ) {
    const idCua: Record<Vai, string> = { TDV: kh.tdv_user_id, TBP: gd.tbpUserId, KT: gd.keToanUserId };
    const n = nguoiNhan(su, loai);
    const loc = (vs: Vai[]) => [...new Set(vs.map((v) => idCua[v]))].filter((id) => id !== me.id);
    const viec = loc(n.viec);
    const tin = loc(n.tin).filter((id) => !viec.includes(id));
    const ten = await this.identity.ten([gd.tbpUserId, gd.keToanUserId, kh.tdv_user_id, me.id]);
    await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
      `giao_hang.${su.toLowerCase()}`,
      JSON.stringify(
        kemNguCanh({
          entity: 'giao_hang',
          id: nd.giaoHangId,
          customerId: kh.id,
          customerCode: kh.code,
          customerName: kh.ten_hien_thi,
          actorId: me.id,
          action: `GIAO_HANG_${su}`,
          suKien: su,
          loai,
          viec,
          tin,
          diaChi: nd.diaChi,
          tenNguoiNhan: nd.tenNguoiNhan,
          sdtNguoiNhan: nd.sdtNguoiNhan,
          ...(nd.cu ? { cu: nd.cu } : {}),
          ghiChu: gd.ghiChu ?? null,
          ...(nd.ghiChuKhongDuyet ? { ghiChuKhongDuyet: nd.ghiChuKhongDuyet } : {}),
          tenNguoiLam: ten[me.id] ?? null,
          tenTbp: ten[gd.tbpUserId] ?? null,
          tenKeToan: ten[gd.keToanUserId] ?? null,
          at: new Date().toISOString(),
        }),
      ),
    ]);
  }

  private loiKhoa() {
    return new ConflictException({
      code: 'GIAO_HANG_LOCKED',
      message: 'Thông tin giao hàng đang chờ duyệt, chưa sửa hay xoá được.',
    });
  }
  private loiTrangThai() {
    return new ConflictException({
      code: 'GIAO_HANG_INVALID_STATE',
      message: 'Thông tin giao hàng vừa đổi trạng thái. Tải lại trang để xem trạng thái mới.',
    });
  }
  private loiNgung() {
    return new ConflictException({ code: 'CUSTOMER_RETIRED', message: 'Khách hàng đã ngừng hợp tác.' });
  }
}

const DANG_CHO_YC: readonly TrangThaiGh[] = ['CHO_TBP', 'CHO_KT'];

const noiDung = (g: DongGh): NoiDungGh => ({
  diaChi: g.dia_chi,
  tenNguoiNhan: g.ten_nguoi_nhan,
  sdtNguoiNhan: g.sdt_nguoi_nhan,
});
