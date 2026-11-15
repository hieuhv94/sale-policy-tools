/**
 * Đường của THÔNG TIN GIAO HÀNG (`0298`).
 *
 * Hai tiền tố, cả hai dưới `customers/` để gateway định tuyến sẵn sang `customer`:
 *   - `customers/:id/giao-hang…` — theo một khách (danh sách, thêm, sửa, xoá);
 *   - `customers/giao-hang/…`     — không theo khách (duyệt một yêu cầu, hộp việc).
 *
 * Controller này PHẢI ĐĂNG KÝ TRƯỚC `CustomersController` ở `app.module`: `GET customers/:id` của
 * controller kia khớp luôn `customers/giao-hang` nếu nó đứng trước (Nest khớp theo thứ tự khai
 * báo — bẫy đã ghi ở `kiem-tra-mst`, `0175`).
 *
 * `@Roles` ở cửa chỉ là chốt thô: ai thêm/sửa/xoá (TDV phụ trách) và ai duyệt (đúng người được
 * chọn) là luật của service.
 */
import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, opt, pageOf, Roles, str, uuid, validate, type AuthUser } from '@csbh/http-kit';
import { GiaoHangService, type GuiDuyet, type NoiDungGh } from './giao-hang.service.js';
import { soDienThoai } from '../customers/so-dien-thoai.js';
import { chuanDiaChi } from './luong.js';

const NOI_DUNG = {
  diaChi: str(1, 500),
  tenNguoiNhan: str(1, 200),
  sdtNguoiNhan: soDienThoai(),
};
const NGUOI_DUYET = {
  tbpUserId: uuid(),
  keToanUserId: uuid(),
  ghiChu: opt(str(1, 1000)),
};

const noiDung = (b: { diaChi: string; tenNguoiNhan: string; sdtNguoiNhan: string }): NoiDungGh => ({
  diaChi: chuanDiaChi(b.diaChi),
  tenNguoiNhan: b.tenNguoiNhan.replace(/\s+/g, ' ').trim(),
  sdtNguoiNhan: b.sdtNguoiNhan,
});
const guiDuyet = (b: { tbpUserId: string; keToanUserId: string; ghiChu: string | undefined }): GuiDuyet => ({
  tbpUserId: b.tbpUserId,
  keToanUserId: b.keToanUserId,
  ...(b.ghiChu ? { ghiChu: b.ghiChu } : {}),
});

/**
 * Id trên ĐƯỜNG DẪN phải là uuid — nếu không Postgres ném `22P02` và người gọi nhận 500 cho một
 * chuỗi tự gõ sai (`0058`). Id sai hình dạng thì đúng là "không có thứ ấy": 404.
 */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const id404 = (v: string, code: string): string => {
  if (!UUID.test(v)) throw new NotFoundException({ code });
  return v;
};

@Controller('customers')
export class GiaoHangController {
  constructor(private readonly gh: GiaoHangService) {}

  /** Hộp *Việc của tôi — Thông tin giao hàng*. Khai trước mọi đường `:id`. */
  @Get('giao-hang/viec')
  viec(@CurrentUser() me: AuthUser, @Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.gh.viec(me, pageOf({ limit, offset }));
  }

  @Roles('TBP', 'KE_TOAN')
  @Post('giao-hang/yeu-cau/:ycId/duyet')
  @HttpCode(200)
  duyet(@CurrentUser() me: AuthUser, @Param('ycId') ycId: string) {
    return this.gh.duyet(id404(ycId, 'GIAO_HANG_NOT_FOUND'), true, undefined, me);
  }

  @Roles('TBP', 'KE_TOAN')
  @Post('giao-hang/yeu-cau/:ycId/khong-duyet')
  @HttpCode(200)
  khongDuyet(@CurrentUser() me: AuthUser, @Param('ycId') ycId: string, @Body() body: unknown) {
    const b = validate(body ?? {}, { ghiChu: opt(str(1, 1000)) });
    return this.gh.duyet(id404(ycId, 'GIAO_HANG_NOT_FOUND'), false, b.ghiChu, me);
  }

  @Get(':id/giao-hang')
  danhSach(@CurrentUser() me: AuthUser, @Param('id') id: string) {
    return this.gh.danhSach(id404(id, 'CUSTOMER_NOT_FOUND'), me);
  }

  @Roles('TDV')
  @Post(':id/giao-hang')
  @HttpCode(201)
  them(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    const b = validate(body, { ...NOI_DUNG, ...NGUOI_DUYET });
    return this.gh.them(id404(id, 'CUSTOMER_NOT_FOUND'), noiDung(b), guiDuyet(b), me);
  }

  @Roles('TDV')
  @Post(':id/giao-hang/:ghId/sua')
  @HttpCode(200)
  sua(@CurrentUser() me: AuthUser, @Param('id') id: string, @Param('ghId') ghId: string, @Body() body: unknown) {
    const b = validate(body, { ...NOI_DUNG, ...NGUOI_DUYET });
    return this.gh.sua(id404(id, 'CUSTOMER_NOT_FOUND'), id404(ghId, 'GIAO_HANG_NOT_FOUND'), noiDung(b), guiDuyet(b), me);
  }

  /**
   * Xoá: thân có người duyệt khi TTGH đã duyệt (gửi yêu cầu xoá); thân rỗng khi TTGH không duyệt
   * (xoá ngay). Service quyết theo trạng thái, không theo thân — thân thừa thì bỏ qua.
   */
  @Roles('TDV')
  @Post(':id/giao-hang/:ghId/xoa')
  @HttpCode(200)
  xoa(@CurrentUser() me: AuthUser, @Param('id') id: string, @Param('ghId') ghId: string, @Body() body: unknown) {
    const b = validate(body ?? {}, {
      tbpUserId: opt(uuid()),
      keToanUserId: opt(uuid()),
      ghiChu: opt(str(1, 1000)),
    });
    const gd =
      b.tbpUserId && b.keToanUserId
        ? guiDuyet({ tbpUserId: b.tbpUserId, keToanUserId: b.keToanUserId, ghiChu: b.ghiChu })
        : null;
    return this.gh.xoa(id404(id, 'CUSTOMER_NOT_FOUND'), id404(ghId, 'GIAO_HANG_NOT_FOUND'), gd, me);
  }
}
