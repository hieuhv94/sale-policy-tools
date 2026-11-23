/**
 * `0314` — Quản trị XOÁ VĨNH VIỄN một hồ sơ CSBH (xem `XoaVinhVienService`).
 *
 * Vai trò viết BẰNG CHỮ (`@Roles('QUAN_TRI')`) ở từng route: SEC-13 đọc chuỗi trong ngoặc.
 */
import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { CurrentUser, Roles, str, validate, type AuthUser } from '@csbh/http-kit';
import { XoaVinhVienService } from './xoa-vinh-vien.service.js';

/** Id không phải uuid thì 404 — để nó tới Postgres là `22P02` thành 500. */
const laId = (id: string): string => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new NotFoundException({ code: 'POLICY_NOT_FOUND' });
  }
  return id;
};

@Controller('policies')
export class XoaVinhVienController {
  constructor(private readonly svc: XoaVinhVienService) {}

  /** Xem trước: thứ sẽ mất, và phiên bản mới hơn đang chặn (nếu có). */
  @Roles('QUAN_TRI')
  @Get(':id/xoa-vinh-vien')
  xemTruoc(@Param('id') id: string) {
    return this.svc.xemTruoc(laId(id));
  }

  @Roles('QUAN_TRI')
  @Post(':id/xoa-vinh-vien')
  @HttpCode(200)
  xoa(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    const b = validate(body ?? {}, { ma: str(0, 200) });
    return this.svc.xoa(laId(id), b.ma, me);
  }
}
