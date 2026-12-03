import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { AppModule } from './app.module.js';

export async function createTestApp(): Promise<INestApplication> {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = mod.createNestApplication();
  await app.init();
  return app;
}
export { CustomerOutbox } from './infra/outbox.relay.js';
export { CustomersService, UQ_MA_KHACH } from './customers/customers.service.js';
// `0298` — thông tin giao hàng: luật thuần cho ca kiểm thuần, tên chỉ mục cho ca hỏi `pg_indexes`.
export { buocDuyet, duocDuyet, nguoiNhan, chuanDiaChi, DANG_CHO, LOAI_YC, TRANG_THAI_GH } from './giao-hang/luong.js';
export { UQ_MOT_YEU_CAU_CHO } from './giao-hang/giao-hang.service.js';
export { XoaVinhVienKhachService } from './customers/xoa-vinh-vien.service.js';
// `0322` — đăng ký kinh doanh: biểu thức tìm (ca `EXPLAIN`), tên chỉ mục MST (ca `pg_indexes`).
export { dieuKienTuKhoa } from './dkkd/khach-sql.js';
export { DkkdService, UQ_DKKD_MST } from './dkkd/dkkd.service.js';
export { DocumentClient } from './infra/document.client.js';
