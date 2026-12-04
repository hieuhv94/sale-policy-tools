import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles, uuid, validate, type AuthUser } from '@csbh/http-kit';
import { DkkdService } from './dkkd.service.js';
import { docDkkdVao, docPhienBan, laIdDkkd } from './dkkd.vao.js';

/**
 * `0322`–`0323` — ĐĂNG KÝ KINH DOANH. Đường dưới `/customers/dkkd/…` nên gateway chuyển sang `customer` như mọi đường
 * `/customers` (không phải sửa bảng định tuyến). Đăng ký TRƯỚC `CustomersController` ở module.
 */
@Controller('customers/dkkd')
export class DkkdController {
  constructor(private readonly dkkd: DkkdService) {}

  /**
   * TRA MST (luật 3.5, 3.14) — ô MST của hộp lập/đổi gọi sau mỗi lượt gõ đủ số. Chỉ TDV (người lập khách). KHAI TRƯỚC
   * mọi `@Get(':id…')` của controller này (bẫy `0175`).
   */
  @Roles('TDV')
  @Get('tra-mst')
  traMst(@Query('mst') mst?: string) {
    return this.dkkd.traMst(String(mst ?? ''));
  }

  /**
   * Sửa ĐKKD dùng chung (luật 3.6, 3.13). `@Roles('TDV')` là cửa ngoài; người sửa được — TDV phụ trách một khách
   * ĐANG HỢP TÁC gắn ĐKKD — kiểm trong service sau khi khoá dòng.
   */
  @Roles('TDV')
  @Patch(':id')
  sua(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    const dkkdId = laIdDkkd(id);
    const v = docDkkdVao(body, 'dkkd');
    const phienBan = docPhienBan((body as Record<string, unknown> | null)?.['phienBan']);
    return this.dkkd.sua(dkkdId, v, phienBan, me);
  }

  /** `0323` — ảnh giấy ĐKKD. Đọc: ai đọc được một khách gắn (404 nếu không); thêm/gỡ: người sửa được ĐKKD. */
  @Get(':id/anh')
  dsAnh(@CurrentUser() me: AuthUser, @Param('id') id: string) {
    return this.dkkd.dsAnh(laIdDkkd(id), me);
  }

  /**
   * Gắn ảnh: thân `{ fileId }` — tệp TẠM của chính người gọi (`0328`). Dạng thân `{ fileName, objectKey, sizeBytes }`
   * GỠ ở `0329` (khoá kho do người gọi gửi lên xoá được tệp người khác — xem `themAnhTuTepTam`).
   */
  @Roles('TDV')
  @Post(':id/anh')
  @HttpCode(201)
  themAnh(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    const t = validate(body, { fileId: uuid() });
    return this.dkkd.themAnhTuTepTam(laIdDkkd(id), t.fileId.toLowerCase(), me);
  }

  @Roles('TDV')
  @Delete(':id/anh/:anhId')
  xoaAnh(@CurrentUser() me: AuthUser, @Param('id') id: string, @Param('anhId') anhId: string) {
    return this.dkkd.xoaAnh(laIdDkkd(id), laIdDkkd(anhId), me);
  }
}
