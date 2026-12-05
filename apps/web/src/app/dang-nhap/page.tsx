"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock } from "@phosphor-icons/react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dat-hang";
  const fbRef = searchParams.get("ref") || undefined;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, fb_ref: fbRef }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Đăng nhập chưa thành công.");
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
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--botanical)]">
            <Lock size={15} weight="duotone" />
            Tài khoản VietAlley Food
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">
            Đăng nhập để đặt hàng
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Đăng nhập giúp ghi nhận giao dịch thanh toán và xem lịch sử đơn hàng của bạn bất cứ lúc nào.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-bold text-[var(--ink)]">
              Email
            </label>
            <input
              id="login-email"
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
            <label htmlFor="login-password" className="block text-xs font-bold text-[var(--ink)]">
              Mật khẩu
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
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
            {loading ? "Đang xác thực..." : "Đăng nhập"}
            <ArrowRight size={16} weight="bold" />
          </button>
        </form>

        <p className="text-xs text-center text-[var(--ink-muted)]">
          Chưa có tài khoản?{" "}
          <Link
            href={`/dang-ky?next=${encodeURIComponent(nextUrl)}${fbRef ? `&ref=${encodeURIComponent(fbRef)}` : ""}`}
            className="font-bold text-[var(--botanical)] hover:underline"
          >
            Đăng ký nhanh ngay
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-16 text-sm text-[var(--ink-muted)]">Đang tải biểu mẫu đăng nhập...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
