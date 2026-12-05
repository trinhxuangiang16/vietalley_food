import { NextResponse } from "next/server";
import {
  setSessionCookie,
  verifyFbPsidToken,
  verifyPassword,
} from "@/lib/auth";
import { findUserByEmail, linkUserFbPsid } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      fb_ref?: string;
    };

    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ email và mật khẩu." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu chưa chính xác." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu chưa chính xác." },
        { status: 401 }
      );
    }

    const fbPsid = verifyFbPsidToken(body.fb_ref);
    if (fbPsid) {
      await linkUserFbPsid(user.id, fbPsid);
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        address: user.address,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Không thể đăng nhập lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
