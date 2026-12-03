/**
 * Lời gọi từ `customer` sang `document` (`0149`).
 *
 * Đúng MỘT việc: gỡ hẳn một tệp khỏi kho khi con trỏ ở `cus.customer_document`
 * vừa bị xoá, hoặc khi lượt ghi con trỏ bị từ chối.
 *
 * VÌ SAO CHIỀU GỌI NÀY PHẢI CÓ. Tệp sống ở hai kho — `doc.stored_file` cộng
 * MinIO nói *"tệp này tồn tại"*, `cus.customer_document` nói *"khách hàng này
 * có tệp ấy"* — và tới `0149` không có gì buộc hai kho khớp nhau. Xoá con trỏ
 * mà không nói gì cho `document` thì tệp nằm lại vĩnh viễn.
 *
 * Chú thích ở `removeDocument` từng bảo `sys.run_retention()` dọn hộ. Không:
 * hàm ấy chỉ đụng `idn.refresh_token`, `idn.activation_token` và ba bảng
 * `outbox` — đọc `0008_scale_retention.sql` là thấy. Một câu nghe hợp lý mà
 * chưa bao giờ đúng, và nó giữ cho chỗ hở này không bị nghi ngờ suốt tám mươi
 * chặng.
 */
import { Injectable, Logger } from '@nestjs/common';
import { mintServiceToken } from '@csbh/http-kit';

const documentUrl = () => process.env.DOCUMENT_URL ?? 'http://document:3005';

@Injectable()
export class DocumentClient {
  private readonly log = new Logger(DocumentClient.name);

  /**
   * Gỡ hẳn một tệp theo khoá kho.
   *
   * NUỐT LỖI, cùng lý do đã viết ở `Clients.goBoTep` bên `policy`: việc người
   * dùng yêu cầu đã xong và đã commit, còn đường lùi khi hỏng đúng bằng hành vi
   * trước `0149` — tệp nằm lại kho, không mất dữ liệu, chỉ tốn chỗ chứa.
   */
  /**
   * `0315` — xoá vĩnh viễn mọi tệp hồ sơ pháp lý của một khách. FAIL CLOSED, ngược với `goBoTep` dưới đây: lỗi thì
   * ném, và dòng khách KHÔNG bị xoá — còn dòng thì Quản trị còn nút để bấm lại.
   */
  async xoaTepVinhVien(customerId: string): Promise<void> {
    const res = await fetch(`${documentUrl()}/internal/files/xoa-vinh-vien`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Service-Token': mintServiceToken('customer') },
      body: JSON.stringify({ ownerKind: 'CUSTOMER', ownerId: customerId }),
    });
    if (!res.ok) throw new Error(`document trả ${res.status} khi xoá vĩnh viễn tệp của khách ${customerId}`);
  }

  /** `0323` — xoá vĩnh viễn mọi ảnh của một ĐKKD hết khách. FAIL CLOSED như `xoaTepVinhVien`. */
  async xoaTepDkkd(dkkdId: string): Promise<void> {
    const res = await fetch(`${documentUrl()}/internal/files/xoa-vinh-vien`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Service-Token': mintServiceToken('customer') },
      body: JSON.stringify({ ownerKind: 'DKKD', ownerId: dkkdId }),
    });
    if (!res.ok) throw new Error(`document trả ${res.status} khi xoá ảnh của ĐKKD ${dkkdId}`);
  }

  async goBoTep(objectKey: string, lyDo: string): Promise<void> {
    try {
      const res = await fetch(`${documentUrl()}/internal/files/go-bo`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Service-Token': mintServiceToken('customer'),
        },
        body: JSON.stringify({ objectKey, lyDo }),
        /*
         * CHẶN GIỜ, vì đây là việc DỌN chứ không phải việc người dùng đợi.
         *
         * Lượt gọi này nằm trên đường TRẢ LỜI của một thao tác đã xong — gỡ tệp
         * đã commit, hoặc lượt đính kèm vừa bị từ chối và lỗi đã sẵn sàng ném ra.
         * `document` chết hoặc treo thì không có lý do gì để người dùng ngồi chờ
         * hết thời gian mặc định của `fetch`.
         *
         * Đo được ở `0150`: một ca kiểm thử hai mươi lượt đính kèm hỏng trong
         * môi trường không có `document` chạy quá 30 giây rồi bị cắt — mỗi lượt
         * từ chối kéo theo một lời gọi treo.
         */
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) throw new Error(`document trả ${res.status}`);
    } catch (e) {
      this.log.error(`không gỡ được tệp ${objectKey} khỏi kho: ${String(e)}`);
    }
  }
}
