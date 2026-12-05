"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, UserPlus } from "@phosphor-icons/react";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dat-hang";
  const fbRef = searchParams.get("ref") || undefined;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          address,
          fb_ref: fbRef,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Đăng ký chưa thành công.");
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--botanical)]">
            <UserPlus size={15} weight="duotone" />
            Đăng ký tài khoản mua hàng
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">
            Tạo tài khoản trong 20 giây
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Chỉ cần email, mật khẩu, tên thật và địa chỉ nhận hàng mặc định.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-bold text-[var(--ink)]">
              Họ và tên thật
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Minh Anh"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-bold text-[var(--ink)]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tenban@email.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-bold text-[var(--ink)]">
              Mật khẩu (tối thiểu 6 ký tự)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-address" className="block text-xs font-bold text-[var(--ink)]">
              Địa chỉ nhận hàng
            </label>
            <textarea
              id="reg-address"
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-[var(--accent)] bg-[var(--coral-soft)] px-3 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
          >
            {loading ? "Đang tạo tài khoản..." : "Hoàn tất đăng ký"}
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>

        <p className="text-xs text-center text-[var(--ink-muted)]">
          Đã có tài khoản?{" "}
          <Link
            href={`/dang-nhap?next=${encodeURIComponent(nextUrl)}${fbRef ? `&ref=${encodeURIComponent(fbRef)}` : ""}`}
            className="font-bold text-[var(--botanical)] hover:underline"
          >
            Đăng nhập tại đây
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-16 text-sm text-[var(--ink-muted)]">Đang tải biểu mẫu đăng ký...</div>}>
      <RegisterFormInner />
    </Suspense>
  );
}
