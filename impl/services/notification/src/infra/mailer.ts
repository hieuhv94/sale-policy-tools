/**
 * Gửi thư: định tuyến an toàn theo môi trường, và header gộp luồng.
 *
 * Việc gộp thư CSBH của một KHÁCH HÀNG vào MỘT luồng (muc 9.1, `0332`; `0307` gộp theo hồ sơ) cần HAI thứ:
 * header — mọi thư của luồng trỏ `In-Reply-To`/`References` về một gốc chung sinh
 * từ khoá luồng (`khoaLuongHoSo`, `khoaLuongGiaoHang`), nên chúng nối thành chuỗi dù không thư nào là trả lời thư nào
 * (NTF-04) — VÀ tiêu đề giống hệt nhau (`subjectFor`, `chuDeGiaoHang`, chốt ở thư đầu — `tieuDeLuong`). Bản cũ viết *"không làm
 * được bằng cách đặt tiêu đề giống nhau"* và dừng ở đó: đúng với Thunderbird, sai
 * với Gmail, nơi header thôi là CHƯA ĐỦ.
 */
import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { loadMailConfig, thuocMienThu, tuyChonSmtp, type MailConfig } from './config.js';

export type OutgoingMail = {
  eventId: string;
  to: string[];
  subject: string;
  text: string;
  threadKey: string;
};

const DOMAIN = 'nutricare.test';

@Injectable()
export class Mailer {
  private readonly log = new Logger(Mailer.name);
  readonly cfg: MailConfig;
  private readonly tx: Transporter;

  constructor() {
    // Chốt an toàn chạy ở constructor: cấu hình nguy hiểm thì service KHÔNG
    // khởi động nổi, thay vì chạy êm rồi gửi thư nhầm chỗ (NTF-16).
    this.cfg = loadMailConfig();
    this.tx = createTransport(tuyChonSmtp(this.cfg));
  }

  /** Gốc luồng (`0332`: `kh.<id khách>` cho thư CSBH, `gh.<id khách>` cho thư giao hàng). Không phải id thư thật, chỉ là mỏ neo cố định. */
  static threadRoot(threadKey: string): string {
    return `<csbh.thread.${threadKey}@${DOMAIN}>`;
  }

  /**
   * Ở production, thư ra ngoài tên miền công ty bị loại.
   *
   * Không phải chống rò rỉ — người dùng nội bộ đều có địa chỉ công ty. Đây là
   * chống một tài khoản bị nhập nhầm địa chỉ cá nhân rồi nhận toàn bộ thông báo
   * nghiệp vụ vào hộp thư ngoài mà không ai để ý.
   */
  allowed(to: string[]): string[] {
    return to.filter((a) => thuocMienThu(a, this.cfg.allowlist));
  }

  async send(m: OutgoingMail): Promise<{ messageId: string; to: string[] }> {
    const messageId = `<csbh.${m.eventId}@${DOMAIN}>`;
    const root = Mailer.threadRoot(m.threadKey);
    const recipients = this.allowed(m.to);
    if (recipients.length === 0) {
      throw new Error('không còn người nhận nào sau khi lọc theo MAIL_ALLOWLIST');
    }

    // Staging: dồn hết về hộp thư QA, nhưng người nhận GỐC vẫn tra được ở header
    // — không có nó thì nghiệm thu không kiểm được "ai đáng lẽ nhận thư này" (NTF-19).
    const redirected = this.cfg.redirectAll !== undefined;
    const envelopeTo = redirected ? [this.cfg.redirectAll as string] : recipients;

    await this.tx.sendMail({
      from: this.cfg.from,
      to: envelopeTo,
      subject: m.subject,
      text: m.text,
      messageId,
      inReplyTo: root,
      references: root,
      headers: redirected ? { 'X-Original-To': recipients.join(', ') } : {},
    });

    this.log.log(`gửi "${m.subject}" tới ${envelopeTo.join(', ')}`);
    return { messageId, to: recipients };
  }
}
