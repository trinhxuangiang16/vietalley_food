import { NextResponse } from "next/server";
import { createB2BInquiry } from "@/lib/db";
import { sendAdminSimpleEmail, sendTelegramAdminAlert } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      company_name?: string;
      contact_name?: string;
      phone?: string;
      email?: string;
      estimated_boxes?: number;
      target_delivery_date?: string;
      flavor_preference?: string;
      note?: string;
    };

    const companyName = body.company_name?.trim() || "";
    const contactName = body.contact_name?.trim() || "";
    const phone = body.phone?.trim() || "";
    const estimatedBoxes = Math.max(1, Math.floor(Number(body.estimated_boxes || 10)));

    if (!companyName || !contactName || phone.replace(/\D/g, "").length < 9) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ tên đơn vị, người liên hệ và số điện thoại." },
        { status: 400 }
      );
    }

    const inquiryId = await createB2BInquiry({
      company_name: companyName,
      contact_name: contactName,
      phone,
      email: body.email?.trim() || undefined,
      estimated_boxes: estimatedBoxes,
      target_delivery_date: body.target_delivery_date || undefined,
      flavor_preference: body.flavor_preference || undefined,
      note: body.note?.trim() || undefined,
    });

    await Promise.all([
      sendTelegramAdminAlert(
        `[YÊU CẦU PRE-ORDER QUÀ TẾT DOANH NGHIỆP #${inquiryId}]\n` +
          `Đơn vị: ${companyName}\n` +
          `Liên hệ: ${contactName} - ${phone} ${body.email ? `(${body.email})` : ""}\n` +
          `Số lượng dự kiến: ${estimatedBoxes} hộp 500g\n` +
          `Ngày muốn nhận: ${body.target_delivery_date || "Chưa chốt"}\n` +
          `Ghi chú: ${body.note || "Không có"}`
      ),
      sendAdminSimpleEmail(
        `[QUÀ TẾT DN #${inquiryId}] ${companyName} - ${estimatedBoxes} hộp 500g`,
        [
          `<strong>Đơn vị:</strong> ${companyName}`,
          `<strong>Người liên hệ:</strong> ${contactName} - ${phone} ${body.email ? `(${body.email})` : ""}`,
          `<strong>Số lượng dự kiến:</strong> ${estimatedBoxes} hộp 500g`,
          `<strong>Ngày muốn nhận:</strong> ${body.target_delivery_date || "Chưa chốt"}`,
          `<strong>Hương vị & độ khô:</strong> ${body.flavor_preference || "Chưa chọn"}`,
          `<strong>Ghi chú:</strong> ${body.note || "Không có"}`,
        ]
      ),
    ]);

    return NextResponse.json({ ok: true, id: inquiryId }, { status: 201 });
  } catch (err) {
    console.error("B2B inquiry error:", err);
    return NextResponse.json(
      { error: "Không thể gửi yêu cầu lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
