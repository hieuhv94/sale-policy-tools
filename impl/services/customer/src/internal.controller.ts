/**
 * API nội bộ của customer. `policy` cần loại khách hàng và kênh để tra ngưỡng
 * chiết khấu, và cần TDV phụ trách để kiểm phạm vi — không đọc thẳng schema cus.
 */
import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { KHACH_COT, KHACH_TU } from './dkkd/khach-sql.js';
import { tenHienThi } from './dkkd/ten-hien-thi.js';
import { DkkdService } from './dkkd/dkkd.service.js';
import { laIdDkkd } from './dkkd/dkkd.vao.js';
import { ServiceOnly, kemNguCanh } from '@csbh/http-kit';
import { Db } from './infra/db.js';
import { PolicyClient } from './infra/policy.client.js';
import { cauNo } from './customers/dieu-khoan.js';

@ServiceOnly()
@Controller('internal/customers')
export class CustomerInternalController {
  constructor(
    private readonly db: Db,
    private readonly policies: PolicyClient,
    private readonly dkkd: DkkdService,
  ) {}

  /**
   * Cấp quyền xem một khách hàng cho những người vừa được giao hồ sơ (`0031`).
   *
   * `policy` gọi ĐỒNG BỘ ngay sau khi ghi phân công. Không đi qua hàng đợi, và
   * đó là một quyết định:
   *
   *   - Quyền tới MUỘN là loại lỗi tệ nhất trong một phép kiểm quyền. Người vừa
   *     được giao hồ sơ mở màn hình khách hàng ra và nhận 403, rồi vài giây sau
   *     thì lại được — không ai tin một hệ thống hành xử như vậy, và không ai
   *     tra ra nguyên nhân.
   *   - Chiều gọi này ĐÃ TỒN TẠI: `policy.act()` vốn phải hỏi `customer` để lấy
   *     mã và tên khách nhét vào sự kiện. Nếu `customer` chết thì hành động ấy
   *     đã hỏng từ trước, nên đây không thêm một điểm hỏng mới nào.
   *
   * Ghi THÊM, không bao giờ xoá: Kế toán đã tiếp nhận một hồ sơ rồi hồ sơ đi
   * tiếp sang Sale Admin thì họ vẫn phải tra lại được khách hàng ấy.
   */
  @Post(':id/access')
  @HttpCode(200)
  async grant(@Param('id') id: string, @Body() body: { userIds?: unknown }) {
    const ids = Array.isArray(body?.userIds)
      ? body.userIds.filter((x): x is string => typeof x === 'string' && x.length > 0)
      : [];
    if (ids.length === 0) return { granted: 0 };
    await this.db.q(
      `INSERT INTO cus.customer_access (customer_id, user_id)
       SELECT $1::uuid, x FROM unnest($2::uuid[]) AS x
       ON CONFLICT DO NOTHING`,
      [id, ids],
    );
    return { granted: ids.length };
  }

  /**
   * `0323` — ai XEM được ảnh của một ĐKKD (`document` hỏi): TDV phụ trách + người có quyền qua `customer_access` của
   * MỌI khách gắn ĐKKD. Khai TRƯỚC `:id/nguoi-xem`.
   */
  @Get('dkkd/:id/nguoi-xem')
  async nguoiXemDkkd(@Param('id') id: string) {
    const co = await this.db.one(`SELECT 1 FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [laIdDkkd(id)]);
    if (!co) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
    const r = await this.db.q<{ u: string }>(
      `SELECT tdv_user_id AS u FROM cus.customer WHERE dkkd_id = $1
       UNION SELECT a.user_id FROM cus.customer_access a JOIN cus.customer c ON c.id = a.customer_id WHERE c.dkkd_id = $1`,
      [id],
    );
    return { userIds: r.map((x) => x.u) };
  }

  /** `0323` — ai SỬA được (tải/gỡ ảnh) một ĐKKD (`document` hỏi) — cùng luật `DkkdService.nguoiSuaDuoc`. */
  @Get('dkkd/:id/nguoi-sua')
  async nguoiSuaDkkd(@Param('id') id: string) {
    return { userIds: await this.dkkd.nguoiSuaDuoc(laIdDkkd(id)) };
  }

  /**
   * AI NHÌN THẤY khách hàng này — `document` hỏi để gác tệp hồ sơ pháp lý (`0148`).
   *
   * Trả về DANH SÁCH NGƯỜI, không trả lời có/không, và đó là một lựa chọn: phép
   * so cuối cùng (`phạm vi của tôi có giao với danh sách này không`) đã nằm sẵn
   * ở `document` cho nhánh hồ sơ, nên trả về danh sách giữ cho hai nhánh dùng
   * CHUNG một phép so. Trả về có/không thì `document` có hai hình dạng kiểm
   * quyền cho hai loại chủ sở hữu, và cái thứ hai không ai đọc lại nữa.
   *
   * Hai nguồn, đúng hai nguồn mà `assertInScope` của chính service này dùng:
   * TDV phụ trách, và bảng `cus.customer_access` — những người được `policy` cấp
   * quyền khi họ được giao một hồ sơ của khách này (`0031`).
   *
   * KHÔNG có Quản trị hệ thống ở đây, và không phải vì quên: phạm vi của họ là
   * RỖNG (`0031`), nên họ không bao giờ khớp một danh sách người. `document` xử
   * lý họ bằng một nhánh riêng, y như `assertInScope` bên này.
   */
  @Get(':id/nguoi-xem')
  async nguoiXem(@Param('id') id: string) {
    const kh = await this.db.one<{ tdv_user_id: string | null }>(
      `SELECT tdv_user_id FROM cus.customer WHERE id = $1`,
      [id],
    );
    if (!kh) throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND' });
    const them = await this.db.q<{ user_id: string }>(
      `SELECT user_id FROM cus.customer_access WHERE customer_id = $1`,
      [id],
    );
    return {
      userIds: [...new Set([kh.tdv_user_id, ...them.map((x) => x.user_id)])].filter(Boolean),
    };
  }

  /**
   * Khách hàng do TDV này phụ trách — đếm trước khi vô hiệu hoá tài khoản (`0032`).
   *
   * Tách khỏi lệnh chuyển thật để màn hình quản trị nói được con số TRƯỚC khi
   * bấm, cùng lý do với `xem-truoc` bên policy.
   */
  @Post('cua-tdv/:userId')
  @HttpCode(200)
  async cuaTdv(@Param('userId') userId: string) {
    // `0324` — màn hình bàn giao nói TÊN HIỂN THỊ.
    const rows = await this.db.q<{ code: string; ten: string; nguoi: string | null; csyt: string | null }>(
      `SELECT c.code, d.ten, c.nguoi_phu_trach_ma_hang AS nguoi, c.co_so_y_te AS csyt
         FROM ${KHACH_TU} WHERE c.tdv_user_id = $1 ORDER BY c.code`,
      [userId],
    );
    const ds = rows.map((r) => ({ code: r.code, name: tenHienThi({ ten: r.ten, nguoiPhuTrach: r.nguoi, coSoYTe: r.csyt }) }));
    return { count: ds.length, customers: ds.slice(0, 20) };
  }

  /**
   * Chuyển toàn bộ khách hàng của một TDV sang TDV khác (`0032`).
   *
   * Đi kèm việc chuyển giao hồ sơ lúc vô hiệu hoá tài khoản, và phải đi kèm chứ
   * không phải tuỳ chọn: `cus.customer.tdv_user_id` là thứ quyết định ai xem
   * được khách hàng, và **read-model báo cáo lấy phạm vi từ chính cột ấy**
   * (`sync.service.ts`). Chuyển hồ sơ mà bỏ lại khách hàng là để hai bên nói hai
   * chuyện khác nhau: hồ sơ đã sang người mới, còn dòng báo cáo của nó vẫn tính
   * cho người cũ.
   *
   * Chuyển **MỌI** khách hàng, kể cả khách chưa có hồ sơ nào. Đó chính là loại
   * khách dễ mồ côi nhất — không hồ sơ nào trỏ tới nên không đường nào khác với
   * tới chúng, và người duy nhất còn nhìn thấy thì vừa bị khoá tài khoản.
   */
  @Post('chuyen-tdv')
  @HttpCode(200)
  async chuyenTdv(@Body() body: {
    fromUserId?: unknown;
    toUserId?: unknown;
    actorId?: unknown;
    fromName?: unknown;
  }) {
    const from = String(body?.fromUserId ?? '');
    const to = String(body?.toUserId ?? '');
    const actor = String(body?.actorId ?? '') || null;
    const fromName = String(body?.fromName ?? '') || null;
    if (!from || !to || from === to) return { count: 0, customers: [] };

    /*
     * ĐỌC TRƯỚC, GỌI policy, RỒI MỚI GHI (`0085`) — và thứ tự này có lý do.
     *
     * Hồ sơ phải đi theo khách hàng, mà hai bên nằm ở hai service nên không có
     * transaction nào bọc được cả hai. Ghi `cus` trước rồi gọi `policy` thì một
     * lượt hỏng ở giữa để lại đúng cái lệch đang đi chữa: khách đã sang tay, hồ
     * sơ thì chưa. Gọi `policy` trước thì lượt bấm lại đọc lại đúng tập khách
     * ấy (vì `cus` chưa đổi), lời gọi thứ hai không khớp dòng nào — nó guard
     * bằng `tdv_user_id <> $to` — và câu ghi `cus` chạy nốt.
     */
    const dsKhach = await this.db.q<{ id: string; code: string; name: string }>(
      `SELECT c.id, c.code, d.ten AS name FROM ${KHACH_TU} WHERE c.tdv_user_id = $1 ORDER BY c.code`,
      [from],
    );
    if (dsKhach.length === 0) return { count: 0, customers: [] };
    await this.policies.theoKhachHang(dsKhach.map((x) => x.id), to, actor ?? to);

    return this.db.tx(async (c) => {
      const kq = await c.query<{ id: string; code: string; ten: string; nguoi: string | null; csyt: string | null }>(
        `UPDATE cus.customer c SET tdv_user_id = $2, updated_at = now()
           FROM cus.dang_ky_kinh_doanh d
          WHERE c.tdv_user_id = $1 AND d.id = c.dkkd_id
        RETURNING c.id, c.code, d.ten, c.nguoi_phu_trach_ma_hang AS nguoi, c.co_so_y_te AS csyt`,
        [from, to],
      );
      // `0324` — thư bàn giao nói TÊN HIỂN THỊ, ghép ở MỘT chỗ (`tenHienThi`).
      const r = {
        rows: kq.rows.map((x) => ({
          id: x.id,
          code: x.code,
          name: tenHienThi({ ten: x.ten, nguoiPhuTrach: x.nguoi, coSoYTe: x.csyt }),
        })),
      };
      // Một dòng nhật ký cho MỖI khách hàng, không phải một dòng gộp: người đi
      // tra sau này tra theo khách hàng, không tra theo lượt bàn giao.
      for (const x of r.rows) {
        await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1,$2::jsonb)`, [
          'customer.changed',
          JSON.stringify(kemNguCanh({
            entity: 'customer',
            id: x.id,
            actorId: actor,
            action: 'HANDOVER',
            before: { tdvUserId: from },
            after: { tdvUserId: to },
            at: new Date().toISOString(),
          })),
        ]);
      }

      /*
       * MỘT sự kiện nữa, chỉ để GỬI THƯ cho người nhận bàn giao (`0085`).
       *
       * Không dùng lại N dòng `customer.changed` ở trên: chúng là vết kiểm toán
       * cho từng khách, và biến chúng thành thư là gửi cho người ta 23 lá cho
       * một lần bàn giao. Thứ người nhận cần là MỘT câu — "bạn vừa được giao
       * chừng này khách, từ ai" — kèm danh sách để đối chiếu.
       *
       * `fromName` là ẢNH CHỤP tên người cũ, do `identity` đưa sang. Không tra
       * lại lúc gửi thư được: tài khoản kia bị vô hiệu hoá ngay sau lời gọi
       * này, mà `users/mail-targets` lọc bỏ tài khoản đã khoá — nên lúc thư
       * được dựng thì không còn đường nào hỏi ra tên nữa.
       */
      if (r.rows.length > 0) {
        await c.query(`INSERT INTO cus.outbox (routing_key, payload) VALUES ($1,$2::jsonb)`, [
          'customer.handover',
          JSON.stringify({
            entity: 'customer',
            action: 'HANDOVER',
            // Hai khoá này là thứ `notification` đòi có mới gửi thư: vai trò
            // người nhận, và id để tra địa chỉ.
            recipients: ['TDV'],
            tdvUserId: to,
            fromUserId: from,
            fromName,
            actorId: actor,
            count: r.rows.length,
            // Cắt bớt để một lần bàn giao 400 khách không đẻ ra một dòng outbox
            // khổng lồ; `count` vẫn nói đúng con số thật, và thân thư nói ra
            // phần bị cắt thay vì im lặng.
            customers: r.rows.slice(0, 100).map((x) => ({ code: x.code, name: x.name })),
            at: new Date().toISOString(),
          }),
        ]);
      }

      return { count: r.rows.length, customers: r.rows.map((x) => ({ code: x.code, name: x.name })) };
    });
  }

  @Get(':id')
  async byId(@Param('id') id: string) {
    // Sáu trường cuối thêm ở P6b cho bản CSBH A4 và cho việc trộn hợp đồng:
    // `document` không đọc được schema cus, mà bản A4 phải có địa chỉ, người đại
    // diện và công nợ (DOC-03).
    const row = await this.db.one<{
      id: string;
      code: string;
      name: string;
      customer_type: number;
      status: string;
      tdv_user_id: string;
      id_number: string | null;
      registered_address: string;
      province: string;
      street_ward: string;
      delivery_address: string | null;
      owner_name: string;
      owner_title: string | null;
      phone: string | null;
      debt_term: string;
      debt_note: string | null;
      nguoi_phu_trach_ma_hang: string | null;
      co_so_y_te: string | null;
      dkkd_id: string;
    }>(
      // `0322` — sáu trường pháp nhân đọc qua ĐKKD bằng bí danh CŨ (`KHACH_COT`): hình dạng trả về không đổi.
      `SELECT ${KHACH_COT}, c.status::text AS status FROM ${KHACH_TU} WHERE c.id = $1`,
      [id],
    );
    if (!row) throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND' });
    /*
     * THÔNG TIN GIAO HÀNG ĐÃ DUYỆT (`0300`) — thay cột gộp `delivery_address` (`0154`) làm nguồn của
     * "nơi nhận hàng" trên tờ CSBH và hợp đồng.
     *
     * CHỈ `DA_DUYET`, kể cả cái đang có đề xuất sửa/xoá chờ duyệt (bản cũ còn hiệu lực — chốt 15/11);
     * chờ duyệt và không duyệt thì không. Thứ tự: duyệt sớm trước, để lượt duyệt thêm một thông tin
     * mới không xáo thứ tự các dòng đã in.
     */
    const giaoHang = await this.db.q<{ dia_chi: string; ten_nguoi_nhan: string; sdt_nguoi_nhan: string }>(
      `SELECT dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan FROM cus.giao_hang
        WHERE customer_id = $1 AND trang_thai = 'DA_DUYET' AND da_xoa_luc IS NULL
        ORDER BY da_duyet_luc, tao_luc, id`,
      [id],
    );
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      customerType: row.customer_type,
      status: row.status,
      tdvUserId: row.tdv_user_id,
      idNumber: row.id_number,
      registeredAddress: row.registered_address,
      /*
       * HAI Ô NGUỒN của địa chỉ đăng ký (`0177`).
       *
       * `registeredAddress` ngay trên là cột DẪN XUẤT từ đúng hai ô này
       * (`0175`), và nó ở lại vì tầng văn bản in thẳng chuỗi ấy ra giấy. Hai ô
       * rời thêm vào đây vì từ `0177` `policy` chụp CHÚNG vào hồ sơ lúc gửi
       * duyệt: khối *Khách hàng* trên trang hồ sơ bày hai ô, và tách ngược chuỗi
       * gộp là suy ngược lên hình dạng của một cột dẫn xuất.
       */
      province: row.province,
      streetWard: row.street_ward,
      /*
       * `0300` — CÂU CHỮ đã dựng, mỗi thông tin giao hàng một dòng theo mẫu khách hàng chốt:
       * `Địa chỉ giao hàng - SĐT - tên người nhận`. Giữ tên trường cũ (lối `0138`/`0154`): `policy`
       * chụp chuỗi này vào `kh_noi_nhan_hang_snap`, `document` in nó — hai service không đổi logic.
       * `null` khi chưa có cái nào đã duyệt: tờ giấy để trống, THÔI rơi về địa chỉ đăng ký.
       */
      deliveryAddress:
        giaoHang.length === 0
          ? null
          : giaoHang.map((g) => `${g.dia_chi} - ${g.sdt_nguoi_nhan} - ${g.ten_nguoi_nhan}`).join('\n'),
      giaoHang: giaoHang.map((g) => ({
        diaChi: g.dia_chi,
        tenNguoiNhan: g.ten_nguoi_nhan,
        sdtNguoiNhan: g.sdt_nguoi_nhan,
      })),
      ownerName: row.owner_name,
      ownerTitle: row.owner_title,
      // `0128` — `policy` chụp nó vào hồ sơ lúc gửi duyệt, `document` in nó ra
      // bản CSBH. Thiếu ở đây thì hai bên đọc `undefined` và không có gì báo.
      phone: row.phone,
      /*
       * CÂU CHỮ đã dựng xong, không phải mã (`0138`).
       *
       * `policy` chụp chuỗi này vào `kh_cong_no_snap` lúc gửi duyệt và
       * `document` in nó ra tờ CSBH; cả hai chỉ thấy một chuỗi. Dựng câu ở đây
       * — trong service SỞ HỮU dữ liệu — là chỗ duy nhất biết ba phương án, nên
       * sửa câu chữ về sau không phải đi qua hai service khác.
       *
       * `0128` đã dạy đúng chỗ này một lần: hàm `SELECT` liệt kê từng cột, nên
       * thêm hay đổi một trường của khách hàng mà quên nó thì `policy` và
       * `document` nhận `undefined` — TypeScript im, và triệu chứng lộ ra ở chỗ
       * khác hẳn.
       */
      debt: cauNo(row.debt_term, row.debt_note),
      // `0297` — `policy` chụp hai ô này lúc gửi duyệt và chặn gửi khi thiếu; `document`
      // in chúng trên dòng *Tên khách hàng*. Bẫy `0128`: thiếu ở `SELECT` là `undefined`.
      nguoiPhuTrachMaHang: row.nguoi_phu_trach_ma_hang,
      coSoYTe: row.co_so_y_te,
      // `0322` — tên hiển thị (luật 3.8) dựng ở MỘT chỗ; mọi service hiển thị tên khách đọc khoá này (`0324`).
      tenHienThi: tenHienThi({ ten: row.name, nguoiPhuTrach: row.nguoi_phu_trach_ma_hang, coSoYTe: row.co_so_y_te }),
      dkkdId: row.dkkd_id,
    };
  }
}
