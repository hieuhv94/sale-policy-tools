import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles, money, str, uuid, validate, type AuthUser } from '@csbh/http-kit';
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
   * Hai dạng thân: `{ fileId }` (`0328` — tệp TẠM tải lên lúc hộp còn mở; giao diện dùng dạng này) hoặc
   * `{ fileName, objectKey, sizeBytes }` (tệp đã tải thẳng với chủ `DKKD` — bộ nạp demo, gọi API trực tiếp).
   */
  @Roles('TDV')
  @Post(':id/anh')
  @HttpCode(201)
  themAnh(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    const dkkdId = laIdDkkd(id);
    if (typeof body === 'object' && body !== null && 'fileId' in body) {
      const t = validate(body, { fileId: uuid() });
      return this.dkkd.themAnhTuTepTam(dkkdId, t.fileId.toLowerCase(), me);
    }
    const b = validate(body, { fileName: str(1, 300), objectKey: str(1, 500), sizeBytes: money() });
    return this.dkkd.themAnh(dkkdId, b, me);
  }

  @Roles('TDV')
  @Delete(':id/anh/:anhId')
  xoaAnh(@CurrentUser() me: AuthUser, @Param('id') id: string, @Param('anhId') anhId: string) {
    return this.dkkd.xoaAnh(laIdDkkd(id), laIdDkkd(anhId), me);
  }
}
