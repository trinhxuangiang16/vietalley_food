import { NextResponse } from "next/server";
import { recordUnsubscribeByToken } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();
  if (!token) {
    return new Response("Liên kết hủy nhận tin không hợp lệ.", { status: 400 });
  }

  await recordUnsubscribeByToken(token);
  const html = `<!doctype html>
  <html lang="vi">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Đã hủy nhận email - VietAlley Food</title></head>
  <body style="font-family:system-ui,sans-serif;background:#F4FAF6;color:#0E241C;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;">
    <div style="max-width:460px;background:#fff;border:1px solid #D3E4DA;border-radius:16px;padding:32px;text-align:center;">
      <h1 style="font-size:22px;color:#14634A;margin:0 0 12px;">Đã hủy đăng ký nhận email</h1>
      <p style="font-size:15px;line-height:1.6;color:#3A564C;margin:0;">
        Địa chỉ email của bạn đã được đưa vào danh sách chặn vĩnh viễn theo Nghị định 91/2020/NĐ-CP. VietAlley Food (HTX Sinh Kế Vĩnh Thuận) sẽ không gửi thêm email quảng bá tới địa chỉ này.
      </p>
    </div>
  </body>
  </html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
