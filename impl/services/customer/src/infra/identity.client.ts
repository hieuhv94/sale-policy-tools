/**
 * Hai câu hỏi `customer` cần identity trả lời cho THÔNG TIN GIAO HÀNG (`0298`):
 *
 *   - `kiemNguoi` — người TDV vừa chọn duyệt có tồn tại, còn hoạt động, đúng vai trò không.
 *     Cùng đường `users/check` mà `policy` dùng lúc gửi duyệt CSBH (`0031`).
 *   - `ten` — họ tên để bày "TBP: …" / "Kế toán: …" trên dòng TTGH và trong thư.
 *
 * Không cache: cả hai chỉ chạy ở lượt GỬI và lượt mở danh sách TTGH của một khách — ít, và
 * một tài khoản vừa bị vô hiệu hoá phải bị từ chối NGAY, không sau 60 giây.
 */
import { Injectable } from '@nestjs/common';
import { identityUrl, mintServiceToken } from '@csbh/http-kit';

export type NguoiKiem = { role: string; isActive: boolean; fullName: string };

const svc = () => ({ 'X-Service-Token': mintServiceToken('customer'), 'content-type': 'application/json' });

@Injectable()
export class IdentityClient {
  async kiemNguoi(ids: string[]): Promise<Record<string, NguoiKiem>> {
    const r = await fetch(`${identityUrl()}/internal/users/check`, {
      method: 'POST',
      headers: svc(),
      body: JSON.stringify({ ids }),
    });
    if (!r.ok) throw new Error(`identity trả ${r.status} khi kiểm người duyệt`);
    return ((await r.json()) as { users: Record<string, NguoiKiem> }).users;
  }

  async ten(ids: string[]): Promise<Record<string, string>> {
    const duy = [...new Set(ids.filter(Boolean))];
    if (duy.length === 0) return {};
    const r = await fetch(`${identityUrl()}/internal/users/names`, {
      method: 'POST',
      headers: svc(),
      body: JSON.stringify({ userIds: duy }),
    });
    if (!r.ok) throw new Error(`identity trả ${r.status} khi tra tên`);
    return (await r.json()) as Record<string, string>;
  }
}
