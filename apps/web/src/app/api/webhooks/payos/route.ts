import { NextResponse } from "next/server";
import { formatVnd, getDrynessLabel, getFlavorLabel, getShippingLabel } from "@/lib/catalog";
import {
  findUserById,
  markTransactionNotifications,
  recordVerifiedPayment,
} from "@/lib/db";
import {
  sendAdminOrderEmail,
  sendFacebookMessengerPaymentReceipt,
  sendOrderConfirmationEmail,
  sendTelegramAdminAlert,
} from "@/lib/notifications";
import { isPayOSConfigured, verifyPayOSWebhookSignature } from "@/lib/payos";

interface PayOSWebhookBody {
  code?: string;
  desc?: string;
  success?: boolean;
  signature?: string;
  demoSimulate?: boolean;
  data?: {
    orderCode: number;
    amount: number;
    reference?: string;
    counterAccountName?: string;
    counterAccountNumber?: string;
    [key: string]: unknown;
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PayOSWebhookBody;

    // Allow PayOS webhook URL connectivity test ping (orderCode = 123)
    if (body.data?.orderCode === 123 && !body.demoSimulate) {
      return NextResponse.json({ success: true, message: "PayOS webhook ready" });
    }

    const isLocalDemoSimulation =
      Boolean(body.demoSimulate) &&
      !isPayOSConfigured() &&
      process.env.NODE_ENV !== "production";

    if (!body.data || !body.data.orderCode || !body.data.amount) {
      return NextResponse.json(
        { error: "Thiếu dữ liệu giao dịch." },
        { status: 400 }
      );
    }

    if (!isLocalDemoSimulation) {
      if (!body.signature) {
        return NextResponse.json({ error: "Thiếu chữ ký PayOS." }, { status: 401 });
      }
      const validSig = verifyPayOSWebhookSignature(body.data, body.signature);
      if (!validSig) {
        return NextResponse.json(
          { error: "Chữ ký PayOS không hợp lệ." },
          { status: 401 }
        );
      }
      if (body.code !== "00" && body.success !== true) {
        return NextResponse.json({ received: true, ignored: true });
      }
    }

    const txRef =
      body.data.reference ||
      `TX${body.data.orderCode}_${Date.now().toString().slice(-6)}`;

    const result = await recordVerifiedPayment({
      orderCode: Number(body.data.orderCode),
      gateway: "payos",
      gatewayReference: txRef,
      amountVnd: Number(body.data.amount),
      counterAccountName: body.data.counterAccountName || null,
      counterAccountNumber: body.data.counterAccountNumber || null,
      rawPayload: body as unknown as Record<string, unknown>,
      verifiedSignature: !isLocalDemoSimulation,
    });

    if (!result.order) {
      return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
    }

    if (result.alreadyProcessed) {
      return NextResponse.json({ success: true, duplicate: true });
    }

    const order = result.order;
    const user = await findUserById(order.user_id);

    if (!result.sufficient) {
      await Promise.all([
        sendTelegramAdminAlert(
          `[CẢNH BÁO CHUYỂN THIẾU] Đơn ${order.display_code}\n` +
            `Khách: ${order.recipient_name} (${order.recipient_phone})\n` +
            `Yêu cầu thanh toán: ${formatVnd(order.required_pay_vnd)}\n` +
            `Đã nhận: ${formatVnd(order.paid_amount_vnd)} (Mã GD: ${txRef})`
        ),
        sendAdminOrderEmail(order, txRef, user?.email, true),
      ]);
      return NextResponse.json({ success: true, status: "PARTIAL_PAYMENT" });
    }

    // Dispatch parallel notifications: FB Messenger + Customer Email + Admin Gmail + Telegram Admin
    const [fbSent, emailSent, adminEmailSent, tgSent] = await Promise.all([
      order.fb_psid
        ? sendFacebookMessengerPaymentReceipt(order.fb_psid, order, txRef)
        : Promise.resolve(false),
      user?.email
        ? sendOrderConfirmationEmail(user.email, order, txRef)
        : Promise.resolve(false),
      sendAdminOrderEmail(order, txRef, user?.email, false),
      sendTelegramAdminAlert(
        `[ĐƠN ĐÃ THANH TOÁN] ${order.display_code}\n` +
          `Khách: ${order.recipient_name} - ${order.recipient_phone}\n` +
          `Địa chỉ: ${order.shipping_address}\n` +
          `Sản phẩm: ${order.quantity} hộp 500g (${getFlavorLabel(order.flavor_id)} / ${getDrynessLabel(order.dryness_id)}) + gói ăn thử\n` +
          `Đã nhận: ${formatVnd(order.paid_amount_vnd)} | COD còn lại: ${formatVnd(order.cod_remaining_vnd)}\n` +
          `Vận chuyển: ${getShippingLabel(order.shipping_method)}\n` +
          `Mã GD: ${txRef} | Hạn gửi mẻ mới: 4-6 ngày (trừ mùa mưa)`
      ),
    ]);

    await markTransactionNotifications(txRef, {
      fb: fbSent,
      email: emailSent || adminEmailSent,
      telegram: tgSent,
    });

    return NextResponse.json({
      success: true,
      orderCode: order.order_code,
      paymentStatus: order.payment_status,
      isLocked: order.is_locked === 1,
      notifications: {
        fe: true,
        fb: fbSent,
        email: emailSent,
        adminEmail: adminEmailSent,
        telegram: tgSent,
      },
    });
  } catch (err) {
    console.error("PayOS webhook error:", err);
    return NextResponse.json(
      { error: "Lỗi xử lý webhook thanh toán." },
      { status: 500 }
    );
  }
}
