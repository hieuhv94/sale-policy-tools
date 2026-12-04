/**
 * API nội bộ của `document` cho tệp — `policy` gọi, người dùng không (`0148`).
 *
 * Đúng MỘT việc: nhân bản tệp *Giấy tờ hồ sơ* sang một hồ sơ khác, dùng khi
 * Trình dược viên lập phiên bản CSBH mới.
 */
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { danhSach, oneOf, opt, ServiceOnly, str, uuid, validate } from '@csbh/http-kit';
import { FilesService } from './files.service.js';

@ServiceOnly()
@Controller('internal/files')
export class FilesInternalController {
  constructor(private readonly files: FilesService) {}

  /**
   * Nhân bản tệp `HO_SO` của một hồ sơ sang hồ sơ khác.
   *
   * VÌ SAO `policy` KHÔNG TỰ LÀM ĐƯỢC: bảng `doc.stored_file` là của service
   * này, và `csbh_pol` không có quyền ghi vào lược đồ `doc` (AD-02). `policy`
   * chép được con trỏ của chính nó (`pol.policy_attachment`), nhưng con trỏ ấy
   * trỏ vào một tệp mà `document` vẫn ghi là của hồ sơ CŨ — và lượt kiểm quyền
   * lúc tải xuống đọc đúng cột `owner_id` ấy. Kết quả sẽ là một dòng tệp hiện
   * trên màn hình mà bấm vào thì 403: đúng cái hỏng mà lượt này sinh ra để chữa,
   * chỉ đổi hình dạng.
   *
   * CHỈ `HO_SO`, KHÔNG chép `SCAN`. Bản scan là tờ giấy đã ký của phiên bản CŨ;
   * mang nó sang bản mới thì `SA_HANDOVER` đi qua được chốt `SCAN_REQUIRED`
   * (WF-14) bằng chữ ký của một bản khác — không ai scan gì cả mà hệ thống tin
   * là đã có bản cứng. Đó là một lỗ hổng, không phải một tiện ích.
   */
  @Post('sao-chep')
  @HttpCode(200)
  async saoChep(@Body() body: { from?: unknown; to?: unknown; objectKeys?: unknown }) {
    const from = typeof body?.from === 'string' ? body.from : '';
    const to = typeof body?.to === 'string' ? body.to : '';
    const khoa = Array.isArray(body?.objectKeys)
      ? body.objectKeys.filter((x): x is string => typeof x === 'string' && x.length > 0)
      : [];
    if (!from || !to || khoa.length === 0) return { tep: [] };
    return { tep: await this.files.saoChepGiayToHoSo(from, to, khoa) };
  }

  /**
   * Gỡ hẳn một tệp — gọi khi con trỏ ở service kia vừa bị xoá (`0149`).
   *
   * VÌ SAO ĐƯỜNG NÀY PHẢI CÓ. `DELETE /files/:id` mở cho người dùng, và chú
   * thích ở `workflow.detach` nêu đúng lý do không gọi nó từ `policy`: vai trò
   * được gỡ đính kèm không nhất thiết là vai trò được xoá tệp.
   *
   * Nhưng lập luận ấy đã CŨ. Từ `0069`, gỡ `HO_SO` chỉ TDV làm được và gỡ `SCAN`
   * chỉ Sale Admin — đúng hai vai trò trong danh sách xoá tệp. Câu chú thích kia
   * tả thế giới trước `0069`, nơi mọi vai trò gỡ được; nó đúng lúc viết ra và
   * thành sai ngay chặng sau, không ai đọc lại.
   *
   * Đường nội bộ chứ không dùng lại đường của người dùng: đây là hệ quả tự động
   * của một thao tác đã được cho phép ở service kia, không phải một lượt xoá do
   * ai đó bấm — nên nó không đi qua chốt vai trò lần thứ hai.
   */
  @Post('go-bo')
  @HttpCode(200)
  async goBo(@Body() body: unknown) {
    // `0329` — chủ BẮT BUỘC: thiếu thì 400, không lặng lẽ gỡ theo khoá trần (xem `goBoTheoKhoa`). `nguoiTai` chỉ đường
    // TỪ CHỐI gửi (tệp vừa tải lên phải là của chính người bấm); vắng/null = gỡ hợp lệ, ai tải cũng được.
    const b = validate(body, {
      objectKey: str(1, 500),
      lyDo: opt(str(1, 300)),
      ownerKind: oneOf('POLICY', 'CUSTOMER', 'DKKD'),
      ownerId: uuid(),
      nguoiTai: opt(uuid()),
    });
    return {
      removed: await this.files.goBoTheoKhoa(b.objectKey, b.lyDo ?? 'gỡ khỏi hồ sơ', {
        kind: b.ownerKind,
        id: b.ownerId.toLowerCase(),
        ...(b.nguoiTai ? { nguoiTai: b.nguoiTai.toLowerCase() } : {}),
      }),
    };
  }

  /**
   * `0314`/`0315` — xoá vĩnh viễn mọi tệp của một hồ sơ / một khách. `policy` và `customer` gọi TRƯỚC khi xoá dòng của
   * chúng: lỗi ở đây thì lượt xoá dừng hẳn và Quản trị bấm lại được — đi qua sự kiện thì dòng đã mất, tệp còn sót, và
   * không còn nút nào để bấm lại.
   */
  @Post('xoa-vinh-vien')
  @HttpCode(200)
  xoaVinhVien(@Body() body: unknown) {
    // `0323` — `DKKD`: ĐKKD hết khách bị xoá kéo theo ảnh của nó (fail closed ở phía `customer`).
    const b = validate(body, { ownerKind: oneOf('POLICY', 'CUSTOMER', 'DKKD'), ownerId: uuid() });
    return this.files.xoaVinhVienTheoChu(b.ownerKind, b.ownerId.toLowerCase());
  }

  /** `0263` — `policy` hỏi một lô tệp là gì trước khi gắn vào bình luận. */
  @Post('thong-tin')
  @HttpCode(200)
  async thongTin(@Body() body: unknown) {
    const b = validate(body, { ids: danhSach(uuid(), 50) });
    return { tep: await this.files.thongTin(b.ids.map((x) => x.toLowerCase())) };
  }

  /** `0328` — `customer` chuyển chủ tệp tạm sang ĐKKD lúc người dùng bấm Lưu (đã kiểm quyền sửa ĐKKD ở `customer`). */
  @Post('nhan-tep-tam')
  @HttpCode(200)
  nhanTepTam(@Body() body: unknown) {
    const b = validate(body, { fileId: uuid(), nguoiTai: uuid(), dkkdId: uuid() });
    return this.files.nhanTepTam(b.fileId.toLowerCase(), b.nguoiTai.toLowerCase(), b.dkkdId.toLowerCase());
  }

  /** `0328` — lượt dọn tệp tạm quá 24 giờ của `sla-worker`. */
  @Post('don-tep-tam')
  @HttpCode(200)
  donTepTam(@Body() body: unknown) {
    const sau = (body ?? {}) as { sau?: { moc?: unknown; id?: unknown } | null };
    const c =
      sau.sau && typeof sau.sau.moc === 'string' && typeof sau.sau.id === 'string' && /^[0-9a-f-]{36}$/i.test(sau.sau.id)
        ? { moc: sau.sau.moc, id: sau.sau.id }
        : null;
    return this.files.donTepTam(c);
  }

  /** `0263` — lượt dọn tệp bình luận của `sla-worker` (yêu cầu 7). */
  @Post('don-tep-binh-luan')
  @HttpCode(200)
  donTepBinhLuan(@Body() body: unknown) {
    const sau = (body ?? {}) as { sau?: { moc?: unknown; id?: unknown } | null };
    const c =
      sau.sau && typeof sau.sau.moc === 'string' && typeof sau.sau.id === 'string' && /^[0-9a-f-]{36}$/i.test(sau.sau.id)
        ? { moc: sau.sau.moc, id: sau.sau.id }
        : null;
    return this.files.donTepBinhLuan(c);
  }
}
