/**
 * API báo cáo — CHỈ ĐỌC, trừ hai đường ghi vào trạng thái tạm của phiên làm
 * việc (bộ lọc đã lưu) và một đường tạo việc xuất file.
 *
 * KHÔNG có route nào tên `inbox`, và đó là một quyết định chứ không phải thiếu
 * sót. "Việc đang chờ tôi xử lý" đọc thẳng `pol.policy` ở service policy, vì
 * read-model trễ vài giây so với nguồn: một hồ sơ vừa được chuyển tới bàn của
 * người dùng mà chưa hiện trên trang chủ là lỗi nghiệp vụ, còn một báo cáo trễ
 * vài giây thì không (RPT-14). Test quét bảng định tuyến và đỏ ngay nếu ai thêm.
 */
import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post, Put, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser, docKy, docSoKy, Roles, type AuthUser } from '@csbh/http-kit';
import { ReportsService } from './reports.service.js';
import { ThongKeService } from './thong-ke.service.js';
import { FilterStore } from './filter-store.js';
import { cleanFilter, FILTER_KEYS, SO_TIEU_CHI, type Filter } from './filter.js';
import { EXPORT_MAX_ROWS, ExportsService } from '../exports/exports.service.js';
import { chuanCot, CotKhongHopLe } from '../exports/sheet.js';

/** Ai cũng xem được báo cáo — nhưng chỉ trong phạm vi dữ liệu của mình. */
const VIEWERS = ['TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO', 'QUAN_TRI'];

/** `true`, `1` hoặc `'1'`/`'true'` đều là bật — body JSON và query string nói hai kiểu. */
const laBat = (v: unknown): boolean => v === true || v === 1 || v === '1' || v === 'true';

/** Danh sách cột của lượt xuất (`0304`) — khoá lạ là 400 nói rõ khoá nào, không lặng lẽ bỏ. */
const cotTu = (v: unknown): string[] => {
  try {
    return chuanCot(v);
  } catch (e) {
    if (e instanceof CotKhongHopLe) {
      throw new BadRequestException({
        code: 'EXPORT_COLUMN_UNKNOWN',
        field: 'cot',
        message: `Không có cột "${e.khoa}" trong file xuất`,
      });
    }
    throw e;
  }
};

@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly thongke: ThongKeService,
    private readonly store: FilterStore,
    private readonly exports: ExportsService,
  ) {}

  @Roles(...VIEWERS)
  @Get('policies')
  async policies(
    @CurrentUser() me: AuthUser,
    @Query() q: Record<string, string>,
  ) {
    const filter = cleanFilter(q);
    const limit = q['limit'] === undefined ? 50 : Number(q['limit']);
    const page = await this.reports.list(me, filter, { limit, cursor: q['cursor'] });
    return { ...page, filter, appliedCriteria: Object.keys(filter).length };
  }

  @Roles(...VIEWERS)
  @Get('policies/count')
  async count(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    return { total: await this.reports.count(me, cleanFilter(q)) };
  }

  /**
   * Danh sách tên tham số lọc — nguồn để đối chiếu với biểu mẫu ở giao diện.
   *
   * `criteria` suy TỪ chính `FILTER_KEYS` chứ không viết tay con số (`0077`).
   * Bản trước ghi cứng `11`, và đó là một con số phải nhớ sửa mỗi lần thêm bớt
   * tiêu chí — thứ không ai nhớ, và sai thì nó nói dối về chính danh sách nó
   * vừa trả về ngay bên cạnh.
   */
  @Roles(...VIEWERS)
  @Get('filter-keys')
  filterKeys() {
    return { keys: FILTER_KEYS, criteria: SO_TIEU_CHI };
  }

  /** Ô chọn *TDV phụ trách* của bộ lọc — chỉ người có hồ sơ trong phạm vi (`0077`). */
  @Roles(...VIEWERS)
  @Get('handlers')
  handlers(@CurrentUser() me: AuthUser) {
    return this.reports.handlers(me);
  }

  /**
   * Ô chọn *Mã khách hàng* của bộ lọc (`0077`).
   *
   * Đứng ở reporting chứ không dùng `GET /customers?q=`: đường kia khớp tên, địa
   * chỉ và mã số thuế nhưng **không khớp MÃ**, lại phân biệt dấu. Xem
   * `ReportsService.customers`.
   */
  @Roles(...VIEWERS)
  @Get('customers')
  khachHang(@CurrentUser() me: AuthUser, @Query('q') q?: string) {
    return this.reports.customers(me, q ?? '');
  }

  @Roles(...VIEWERS)
  @Get('progress')
  progress(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    return this.reports.progress(me, cleanFilter(q));
  }

  @Roles(...VIEWERS)
  @Get('return-rate')
  returnRate(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    return this.reports.returnRate(me, cleanFilter(q));
  }

  @Roles(...VIEWERS)
  @Get('sla')
  sla(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    return this.reports.sla(me, cleanFilter(q));
  }

  // --- Thống kê hoạt động theo kỳ (`0093`) -----------------------------------
  //
  // KHÔNG nhận bộ lọc 9 tiêu chí, khác hẳn ba báo cáo ở trên.
  //
  // Trang *Thống kê* trả lời "công việc trong kỳ vừa rồi đi thế nào", và câu ấy
  // chỉ có nghĩa trên TOÀN BỘ phạm vi của người xem. Cho lọc theo một khách hàng
  // hay một nhóm sản phẩm rồi vẫn gọi kết quả là "hoạt động của quý 3" là mời
  // người ta so hai con số của hai tập hồ sơ khác nhau — mà trên màn hình thì
  // chúng nằm cạnh nhau, không có gì phân biệt.

  @Roles(...VIEWERS)
  @Get('thong-ke')
  thongKe(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    const ky = docKy(q['ky']);
    return this.thongke.chuoi(me, ky, docSoKy(q['soKy'], ky));
  }

  /**
   * Tách theo từng TDV — CHỈ Ban lãnh đạo và Trưởng bộ phận (`0094`).
   *
   * Không mở cho bốn vai trò kia, và không phải vì phạm vi: phạm vi đã tự lo
   * việc ấy — một TDV gọi vào thì chỉ thấy chính mình, vô hại. Lý do là NGHIỆP
   * VỤ: bảng này bày tên đồng nghiệp cạnh nhau kèm con số hiệu quả, và quyết
   * định 23/08 nói rõ chỉ hai vai trò ấy cần nó. Bày ra cho người không cần là
   * một quyết định về con người mà không ai yêu cầu.
   */
  @Roles('BAN_LANH_DAO', 'TBP')
  @Get('thong-ke/tdv')
  thongKeTdv(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    const ky = docKy(q['ky']);
    return this.thongke.theoTdv(me, ky, docSoKy(q['soKy'], ky));
  }

  @Roles(...VIEWERS)
  @Get('thong-ke/nhom')
  thongKeNhom(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    const ky = docKy(q['ky']);
    return this.thongke.theoNhom(me, ky, docSoKy(q['soKy'], ky));
  }

  // --- Bộ lọc đã lưu trong phiên (RPT-04) ------------------------------------

  @Roles(...VIEWERS)
  @Get('filters/:screen')
  async savedFilter(@CurrentUser() me: AuthUser, @Param('screen') screen: string) {
    const filter = await this.store.load(me, screen);
    return { screen, filter, appliedCriteria: Object.keys(filter).length };
  }

  @Roles(...VIEWERS)
  @Put('filters/:screen')
  async saveFilter(
    @CurrentUser() me: AuthUser,
    @Param('screen') screen: string,
    @Body() body: Record<string, unknown>,
  ) {
    const filter = await this.store.save(me, screen, body ?? {});
    return { screen, filter, appliedCriteria: Object.keys(filter).length };
  }

  /**
   * *Xóa bộ lọc*. Trả về danh sách đầy đủ TRONG PHẠM VI người dùng, không phải
   * toàn hệ thống — xoá bộ lọc là bỏ mọi tiêu chí, không phải bỏ luôn phạm vi
   * (RPT-03).
   */
  @Roles(...VIEWERS)
  @Post('filters/:screen/clear')
  @HttpCode(200)
  async clearFilter(@CurrentUser() me: AuthUser, @Param('screen') screen: string) {
    await this.store.clear(me, screen);
    return { screen, filter: {} as Filter, appliedCriteria: 0 };
  }

  // --- Xuất Excel chạy nền (RPT-07, RPT-08) ---------------------------------

  // `0313` — Quản trị xem toàn bộ danh sách nhưng KHÔNG xuất Excel (Q10). Vai trò viết BẰNG CHỮ: SEC-13 đọc chuỗi.
  @Roles('TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO')
  @Post('exports')
  @HttpCode(202)
  request(@CurrentUser() me: AuthUser, @Body() body: Record<string, unknown>) {
    // `tatCaSanPham` (`0283`) không phải một tiêu chí lọc nên không đi qua `cleanFilter`: nó chỉ nói file
    // giữ MỌI dòng của hồ sơ khớp hay chỉ các dòng khớp tiêu chí sản phẩm.
    // `cot` (`0304`) cũng thế: nó chọn CỘT của file, không lọc dòng nào.
    return this.exports.request(me, cleanFilter(body ?? {}), {
      tatCa: laBat(body?.['tatCaSanPham']),
      cot: cotTu(body?.['cot']),
    });
  }

  /**
   * Bản xem trước của lượt xuất — khai TRƯỚC `exports/:jobId` để `preview` không bị đọc thành một mã việc.
   */
  // `0313` — Quản trị xem toàn bộ danh sách nhưng KHÔNG xuất Excel (Q10). Vai trò viết BẰNG CHỮ: SEC-13 đọc chuỗi.
  @Roles('TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO')
  @Get('exports/preview')
  xemTruoc(@CurrentUser() me: AuthUser, @Query() q: Record<string, string>) {
    /*
     * Trần `limit` = trần của FILE (`0304`): màn xem trước bày MỌI dòng file sẽ có, không còn 50 dòng đầu. Gói
     * trả về vẫn nhỏ nhờ hai thứ: mỗi dòng chỉ mang các cột đã chọn (`cot`), và Caddy nén `gzip`/`zstd`.
     */
    const limit = q['limit'] === undefined ? 50 : Number(q['limit']);
    if (!Number.isInteger(limit) || limit < 1 || limit > EXPORT_MAX_ROWS) {
      throw new BadRequestException({
        code: 'VALIDATION_FAILED',
        field: 'limit',
        message: `limit phải là số nguyên trong khoảng 1..${EXPORT_MAX_ROWS}`,
      });
    }
    const cot = cotTu(q['cot']);
    return this.reports
      .xemTruocXuat(me, cleanFilter(q), { tatCa: laBat(q['tatCaSanPham']), limit: Math.min(limit, this.exports.tran), tran: this.exports.tran, cot })
      .then((r) => ({ ...r, tran: this.exports.tran }));
  }

  // `0313` — Quản trị xem toàn bộ danh sách nhưng KHÔNG xuất Excel (Q10). Vai trò viết BẰNG CHỮ: SEC-13 đọc chuỗi.
  @Roles('TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO')
  @Get('exports/:jobId')
  exportStatus(@CurrentUser() me: AuthUser, @Param('jobId') jobId: string) {
    return this.exports.status(jobId, me);
  }

  // `0313` — Quản trị xem toàn bộ danh sách nhưng KHÔNG xuất Excel (Q10). Vai trò viết BẰNG CHỮ: SEC-13 đọc chuỗi.
  @Roles('TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO')
  @Get('exports/:jobId/file')
  async exportFile(
    @CurrentUser() me: AuthUser,
    @Param('jobId') jobId: string,
    @Res() res: Response,
  ): Promise<void> {
    const f = await this.exports.file(jobId, me);
    // Đặt header trong thân hàm chứ không bằng `@Header`: khi đã nhận `@Res`,
    // Nest giao hẳn phản hồi cho mình và không áp các decorator header nữa.
    res.setHeader(
      'content-type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    /*
     * Bản lùi ASCII mang ĐÚNG cái tên thật, không phải `export.xlsx` (`0079`).
     *
     * Từ `0078` tên file là `CSBH_20260821_121417.xlsx` — chỉ có chữ, số và gạch
     * dưới, tức là đã thuần ASCII. Nên hai dạng trong header nói cùng một điều,
     * và không còn khe nào để một trình duyệt hay một thư viện đọc nhầm sang cái
     * tên chung chung.
     *
     * Vẫn giữ `filename*` dạng RFC 5987: nó là dạng ĐÚNG, và ngày nào tên file
     * mang dấu tiếng Việt thì nó đã sẵn ở đó. Đó cũng chính là chỗ `0079` vừa
     * sửa ở phía giao diện — biểu thức đọc header khớp nhầm bản lùi.
     */
    res.setHeader(
      'content-disposition',
      `attachment; filename="${f.name}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    );
    res.end(f.content);
  }
}
