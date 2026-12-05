import { NextResponse } from "next/server";
import { getSessionFromCookies, verifyFbPsidToken } from "@/lib/auth";
import {
  calculatePaymentPlan,
  DrynessId,
  FlavorId,
  getDrynessLabel,
  getEditionForConfig,
  getFlavorLabel,
  ShippingMethodId,
} from "@/lib/catalog";
import { createOrder, findUserById, listOrdersForUser } from "@/lib/db";
import { createLockedPaymentLink } from "@/lib/payos";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để xem lịch sử đơn hàng." },
      { status: 401 }
    );
  }
  const orders = await listOrdersForUser(session.userId);
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập hoặc đăng ký tài khoản để đặt hàng." },
        { status: 401 }
      );
    }

    const user = await findUserById(session.userId);
    if (!user) {
      return NextResponse.json(
        { error: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      flavor_id?: FlavorId;
      dryness_id?: DrynessId;
      quantity?: number;
      shipping_method?: ShippingMethodId;
      payment_mode?: string;
      recipient_name?: string;
      recipient_phone?: string;
      shipping_address?: string;
      customer_note?: string;
      fb_ref?: string;
      utm_source?: string;
      utm_campaign?: string;
    };

    const flavor: FlavorId = body.flavor_id === "savory" ? "savory" : "natural";
    const dryness: DrynessId =
      body.dryness_id === "extra_dry" ? "extra_dry" : "standard";
    const shippingMethod: ShippingMethodId =
      body.shipping_method === "phuong_trang" ? "phuong_trang" : "cod_courier";
    const quantity = Math.max(1, Math.min(50, Math.floor(Number(body.quantity || 1))));

    const recipientName = (body.recipient_name || user.full_name).trim();
    const recipientPhone = (body.recipient_phone || "").trim();
    const shippingAddress = (body.shipping_address || user.address).trim();

    if (!recipientPhone || recipientPhone.replace(/\D/g, "").length < 9) {
      return NextResponse.json(
        { error: "Vui lòng nhập số điện thoại nhận hàng hợp lệ để shipper liên hệ." },
        { status: 400 }
      );
    }
    if (shippingAddress.length < 5) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ giao hàng đầy đủ." },
        { status: 400 }
      );
    }

    // Server-authoritative pricing & locked deposit rules
    const edition = getEditionForConfig(flavor, dryness);
    const unitPriceVnd = edition.price_vnd;
    const totalAmountVnd = unitPriceVnd * quantity;
    const plan = calculatePaymentPlan(totalAmountVnd, body.payment_mode);

    // Unique positive integer orderCode for PayOS (max safe int)
    const orderCode = Number(
      `${String(Date.now()).slice(-8)}${Math.floor(10 + Math.random() * 89)}`
    );
    const displayCode = `VAF${orderCode}`;
    const fbPsid = verifyFbPsidToken(body.fb_ref) || user.fb_psid || null;

    const payLink = await createLockedPaymentLink({
      orderCode,
      amountVnd: plan.requiredPayVnd,
      description: `${displayCode}`,
      buyerName: recipientName,
      buyerEmail: user.email,
      buyerPhone: recipientPhone,
      buyerAddress: shippingAddress,
      itemName: `${edition.name} (${getFlavorLabel(flavor)} - ${getDrynessLabel(dryness)})`,
      quantity,
    });

    const order = await createOrder({
      order_code: orderCode,
      display_code: displayCode,
      user_id: user.id,
      recipient_name: recipientName,
      recipient_phone: recipientPhone,
      shipping_address: shippingAddress,
      shipping_method: shippingMethod,
      edition_id: edition.id,
      flavor_id: flavor,
      dryness_id: dryness,
      quantity,
      unit_price_vnd: unitPriceVnd,
      total_amount_vnd: totalAmountVnd,
      payment_mode: plan.selectedMode,
      required_pay_vnd: plan.requiredPayVnd,
      cod_remaining_vnd: plan.codRemainingVnd,
      payos_checkout_url: payLink.checkoutUrl,
      payos_qr_code: payLink.qrCodeRaw,
      payos_payment_link_id: payLink.paymentLinkId,
      fb_psid: fbPsid,
      utm_source: body.utm_source || null,
      utm_campaign: body.utm_campaign || null,
      customer_note: body.customer_note?.trim() || null,
    });

    return NextResponse.json(
      {
        order,
        payment: {
          provider: payLink.provider,
          checkoutUrl: payLink.checkoutUrl,
          qrDataUrl: payLink.qrDataUrl,
          requiredPayVnd: plan.requiredPayVnd,
          codRemainingVnd: plan.codRemainingVnd,
          selectedMode: plan.selectedMode,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: "Không thể tạo mã thanh toán lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}

export async function PUT() {
  return NextResponse.json(
    { error: "Đơn hàng sau khi tạo không hỗ trợ chỉnh sửa trực tiếp." },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Đơn hàng không hỗ trợ xóa trực tiếp." },
    { status: 405 }
  );
}
