import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getSessionFromCookies } from "@/lib/auth";
import { findOrderByCode } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập." },
      { status: 401 }
    );
  }

  const { code } = await context.params;
  const orderCode = Number(code);
  if (!Number.isFinite(orderCode)) {
    return NextResponse.json({ error: "Mã đơn không hợp lệ." }, { status: 400 });
  }

  const order = await findOrderByCode(orderCode);
  if (!order || order.user_id !== session.userId) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  let qrDataUrl: string | null = null;
  if (order.payos_qr_code && order.is_locked === 0) {
    qrDataUrl = await QRCode.toDataURL(order.payos_qr_code, {
      width: 320,
      margin: 2,
      color: { dark: "#0D2B22", light: "#FFFFFF" },
    });
  }

  return NextResponse.json({ order, qrDataUrl });
}

export async function PUT() {
  return NextResponse.json(
    { error: "Đơn hàng đã được khóa thanh toán, không thể chỉnh sửa." },
    { status: 403 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: "Đơn hàng đã được khóa thanh toán, không thể chỉnh sửa." },
    { status: 403 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Đơn hàng đã được khóa thanh toán, không thể xóa." },
    { status: 403 }
  );
}
