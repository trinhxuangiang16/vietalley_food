import {
  formatVnd,
  getDrynessLabel,
  getFlavorLabel,
  getShippingLabel,
  getSiteUrl,
} from "./catalog";
import type { OrderRecord } from "./db";

async function sendEmailViaProvider(params: {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  from?: string;
}): Promise<boolean> {
  const provider = process.env.EMAIL_PROVIDER || "resend";
  const fromAddress =
    params.from ||
    process.env.EMAIL_FROM_ORDER ||
    "VietAlley Food <donhang@vietalleyfood.trinhxuangiang.me>";
  const replyTo = process.env.EMAIL_REPLY_TO || "nhabenangita@gmail.com";

  try {
    if (
      provider === "brevo" &&
      process.env.BREVO_API_KEY &&
      process.env.BREVO_API_KEY !== "optional-brevo-api-key"
    ) {
      const senderEmailMatch = fromAddress.match(/<([^>]+)>/);
      const senderEmail = senderEmailMatch
        ? senderEmailMatch[1]
        : "donhang@vietalleyfood.trinhxuangiang.me";

      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": process.env.BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: { name: "VietAlley Food", email: senderEmail },
          replyTo: { email: replyTo },
          to: [{ email: params.to, name: params.toName || params.to }],
          subject: params.subject,
          htmlContent: params.html,
        }),
      });
      return res.ok;
    }

    if (
      process.env.RESEND_API_KEY &&
      process.env.RESEND_API_KEY !== "your-resend-api-key"
    ) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          reply_to: replyTo,
          subject: params.subject,
          html: params.html,
        }),
      });
      return res.ok;
    }
  } catch {
    return false;
  }
  return false;
}

export function getAdminNotifyEmail(): string {
  return process.env.ADMIN_NOTIFY_EMAIL || "nhabenangita@gmail.com";
}

export async function sendFacebookMessengerPaymentReceipt(
  fbPsid: string,
  order: OrderRecord,
  txRef: string
): Promise<boolean> {
  const token = process.env.META_PAGE_ACCESS_TOKEN;
  if (!token || !fbPsid || token === "your-fb-page-access-token") return false;

  const historyUrl = `${getSiteUrl()}/lich-su-don-hang`;
  const text = [
    `Thanh toán thành công cho đơn ${order.display_code}.`,
    `Giao dịch đã được ghi nhận (${txRef}): ${formatVnd(order.paid_amount_vnd)}.`,
    order.cod_remaining_vnd > 0
      ? `Phần còn lại thanh toán khi nhận hàng: ${formatVnd(order.cod_remaining_vnd)}.`
      : `Đơn hàng đã thanh toán đủ 100%, không thu hộ COD khi giao.`,
    `HTX Sinh Kế Vĩnh Thuận bắt đầu chuẩn bị mẻ tôm thẻ mới và gửi đi trong vòng 4-6 ngày (trừ mùa mưa) qua ${getShippingLabel(order.shipping_method)}.`,
    `Xem chi tiết tại lịch sử đơn hàng (đơn đã khóa bảo mật sau thanh toán): ${historyUrl}`,
  ].join("\n");

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: { id: fbPsid },
          messaging_type: "MESSAGE_TAG",
          tag: "POST_PURCHASE_UPDATE",
          message: { text },
        }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendOrderConfirmationEmail(
  recipientEmail: string,
  order: OrderRecord,
  txRef: string
): Promise<boolean> {
  const historyUrl = `${getSiteUrl()}/lich-su-don-hang`;
  const subject = `Thanh toán thành công đơn ${order.display_code} - VietAlley Food`;

  const html = `
    <div style="font-family: Arial, sans-serif; color: #122620; max-width: 580px; margin: 0 auto; line-height: 1.6;">
      <h2 style="color: #14634A;">Thanh toán thành công - Giao dịch đã được ghi nhận</h2>
      <p>Chào <strong>${order.recipient_name}</strong>,</p>
      <p>Hệ thống VietAlley Food (nguồn sản phẩm từ HTX Sinh Kế Vĩnh Thuận, Kiên Giang) đã nhận đủ khoản thanh toán cho đơn hàng của bạn.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 6px 0; color: #4A635B;">Mã đơn hàng</td><td style="padding: 6px 0;"><strong>${order.display_code}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Mã giao dịch</td><td style="padding: 6px 0;">${txRef}</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Sản phẩm</td><td style="padding: 6px 0;">${order.quantity} hộp 500g (${getFlavorLabel(order.flavor_id)} / ${getDrynessLabel(order.dryness_id)}) + gói ăn thử miễn phí</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Đã thanh toán</td><td style="padding: 6px 0; color: #14634A;"><strong>${formatVnd(order.paid_amount_vnd)}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Còn lại khi nhận hàng</td><td style="padding: 6px 0;">${formatVnd(order.cod_remaining_vnd)}</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Giao hàng (Freeship)</td><td style="padding: 6px 0;">${getShippingLabel(order.shipping_method)} (nhận từ trong ngày đến dưới 2 ngày sau khi gửi)</td></tr>
      </table>
      <p>Vì tôm thẻ không chất bảo quản và có đơn mới làm, HTX sẽ hoàn tất đóng gói và gửi hàng trong vòng <strong>4-6 ngày (trừ mùa mưa)</strong>. Đơn hàng đã thanh toán được khóa tự động để đảm bảo đối soát chính xác.</p>
      <p><a href="${historyUrl}" style="display:inline-block;padding:10px 18px;background:#D94326;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">Xem lịch sử đơn hàng</a></p>
    </div>
  `;

  return sendEmailViaProvider({
    to: recipientEmail,
    toName: order.recipient_name,
    subject,
    html,
  });
}

export async function sendAdminOrderEmail(
  order: OrderRecord,
  txRef: string,
  customerEmail?: string | null,
  isPartialWarning = false
): Promise<boolean> {
  const adminEmail = getAdminNotifyEmail();
  const statusTag = isPartialWarning
    ? "[CẢNH BÁO CHUYỂN THIẾU]"
    : "[ĐƠN MỚI ĐÃ THANH TOÁN]";
  const subject = `${statusTag} ${order.display_code} - ${order.quantity} hộp 500g (${order.recipient_name})`;

  const html = `
    <div style="font-family: Arial, sans-serif; color: #122620; max-width: 600px; margin: 0 auto; line-height: 1.6;">
      <h2 style="color: ${isPartialWarning ? "#D94326" : "#14634A"};">${statusTag} ${order.display_code}</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 12px 0;">
        <tr><td style="padding: 6px 0; color: #4A635B;">Khách hàng</td><td style="padding: 6px 0;"><strong>${order.recipient_name}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">SĐT nhận hàng</td><td style="padding: 6px 0;"><strong>${order.recipient_phone}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Email tài khoản</td><td style="padding: 6px 0;">${customerEmail || "Không có"}</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Địa chỉ giao</td><td style="padding: 6px 0;">${order.shipping_address}</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Vận chuyển</td><td style="padding: 6px 0;"><strong>${getShippingLabel(order.shipping_method)}</strong> (Freeship)</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Quy cách</td><td style="padding: 6px 0;"><strong>${order.quantity} hộp 500g</strong> (${getFlavorLabel(order.flavor_id)} / ${getDrynessLabel(order.dryness_id)}) + ${order.quantity} gói ăn thử</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Tổng tiền hàng</td><td style="padding: 6px 0;">${formatVnd(order.total_amount_vnd)}</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Đã nhận qua QR</td><td style="padding: 6px 0; color: #14634A;"><strong>${formatVnd(order.paid_amount_vnd)}</strong> (Mã GD: ${txRef})</td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Thu hộ COD còn lại</td><td style="padding: 6px 0; color: #D94326;"><strong>${formatVnd(order.cod_remaining_vnd)}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #4A635B;">Ghi chú khách</td><td style="padding: 6px 0;">${order.customer_note || "Không có"}</td></tr>
      </table>
      <p style="font-size: 13px; color: #4A635B;">Hạn hoàn tất làm mẻ tôm thẻ mới tại HTX Sinh Kế Vĩnh Thuận: 4-6 ngày (trừ mùa mưa).</p>
    </div>
  `;

  return sendEmailViaProvider({
    to: adminEmail,
    toName: "Chủ shop VietAlley Food",
    subject,
    html,
  });
}

export async function sendAdminSimpleEmail(
  subject: string,
  lines: string[]
): Promise<boolean> {
  const adminEmail = getAdminNotifyEmail();
  const html = `<div style="font-family: Arial, sans-serif; color: #122620; line-height: 1.6;">${lines
    .map((line) => `<p style="margin: 6px 0;">${line}</p>`)
    .join("")}</div>`;

  return sendEmailViaProvider({
    to: adminEmail,
    toName: "Chủ shop VietAlley Food",
    subject,
    html,
  });
}

export async function sendTelegramAdminAlert(message: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId || token === "your-telegram-bot-token") return false;

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          disable_web_page_preview: true,
        }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
