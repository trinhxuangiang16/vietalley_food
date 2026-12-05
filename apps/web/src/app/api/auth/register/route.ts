import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie, verifyFbPsidToken } from "@/lib/auth";
import { createUser, findUserByEmail } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      full_name?: string;
      address?: string;
      fb_ref?: string;
    };

    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";
    const fullName = body.full_name?.trim() || "";
    const address = body.address?.trim() || "";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ email hợp lệ." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu cần tối thiểu 6 ký tự." },
        { status: 400 }
      );
    }
    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ và tên thật của bạn." },
        { status: 400 }
      );
    }
    if (address.length < 5) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ giao hàng đầy đủ." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "Email này đã được đăng ký. Vui lòng đăng nhập." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const fbPsid = verifyFbPsidToken(body.fb_ref);
    const user = await createUser({
      email,
      password_hash: passwordHash,
      full_name: fullName,
      address,
      fb_psid: fbPsid,
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          address: user.address,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Không thể đăng ký lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
