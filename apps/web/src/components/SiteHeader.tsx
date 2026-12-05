"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import {
  Leaf,
  List,
  Moon,
  ShoppingBag,
  SignOut,
  Sun,
  User,
  X,
} from "@phosphor-icons/react";

interface UserSummary {
  id: number;
  email: string;
  full_name: string;
}

const NAV_ITEMS = [
  { href: "/#san-pham", match: "/", label: "Sản phẩm" },
  { href: "/#huong-vi", match: "/#huong-vi", label: "Hai dòng vị" },
  { href: "/qua-tet-doanh-nghiep", match: "/qua-tet-doanh-nghiep", label: "Quà Tết DN" },
  { href: "/blog", match: "/blog", label: "Cẩm nang" },
  { href: "/lich-su-don-hang", match: "/lich-su-don-hang", label: "Lịch sử đơn" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  const [user, setUser] = useState<UserSummary | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);

  const isHome = pathname === "/";

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 24);
  });

  useEffect(() => {
    setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { user?: UserSummary | null }) => {
        setUser(data.user || null);
      })
      .catch(() => {});
  }, [pathname]);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("vf_theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("vf_theme", "light");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.refresh();
  }

  const activeNavHref =
    NAV_ITEMS.find((item) => item.match !== "/" && pathname.startsWith(item.match))
      ?.href || (isHome ? "/#san-pham" : null);

  const floatingBar = scrolled || !isHome;

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 pointer-events-none">
        <div
          className={`transition-all duration-300 ${
            floatingBar
              ? "px-2.5 sm:px-5 lg:px-8 pt-2.5"
              : "px-3 sm:px-6 lg:px-10 xl:px-14 pt-3 sm:pt-4"
          }`}
        >
          <div
            className={`pointer-events-auto w-full h-14 md:h-[60px] flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 ${
              floatingBar
                ? "glass-panel rounded-full px-3 sm:px-5"
                : "bg-transparent px-0"
            }`}
          >
            {/* LEFT: Two-tone Brand Lockup */}
            <Link
              href="/"
              className="flex items-center gap-2 sm:gap-2.5 shrink-0 group focus:outline-none"
            >
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--botanical)] text-white flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(20,99,74,0.45)] group-hover:scale-105 transition-transform">
                <Leaf size={17} weight="duotone" />
              </span>
              <div className="leading-none">
                <span className="flex items-baseline gap-1 text-sm sm:text-[15px] font-extrabold tracking-tight uppercase">
                  <span className="text-[var(--ink)]">VietAlley</span>
                  <span className="text-[var(--accent)]">Food</span>
                </span>
                <span className="hidden sm:block text-[10px] font-semibold tracking-[0.06em] uppercase text-[var(--ink-muted)] mt-0.5">
                  HTX Sinh Kế Vĩnh Thuận
                </span>
              </div>
            </Link>

            {/* CENTER: Floating Glass Nav Capsule with Sliding Active/Hover Pill */}
            <nav
              aria-label="Điều hướng chính"
              onMouseLeave={() => setHoveredNav(null)}
              className={`hidden lg:flex items-center gap-0.5 rounded-full p-1 transition-all duration-300 ${
                floatingBar
                  ? "bg-[var(--surface-tint)]/60"
                  : "glass-panel"
              }`}
            >
              {NAV_ITEMS.map((item) => {
                const isHighlighted =
                  hoveredNav === item.href ||
                  (!hoveredNav && activeNavHref === item.href);
                const isCurrent = activeNavHref === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => setHoveredNav(item.href)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs xl:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                      isCurrent
                        ? "text-[var(--ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {isHighlighted && (
                      <motion.span
                        layoutId="header-nav-pill"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 360, damping: 30 }
                        }
                        className="absolute inset-0 rounded-full bg-[var(--surface-elevated)] shadow-sm ring-1 ring-[var(--border)]/70 -z-10"
                      />
                    )}
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* RIGHT: Cohesive Glass Utility Cluster + Tactile Coral CTA */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
                }
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-panel text-[var(--ink)] flex items-center justify-center hover:border-[var(--botanical)] transition-all active:scale-95 cursor-pointer"
              >
                {isDark ? (
                  <Sun size={15} weight="bold" />
                ) : (
                  <Moon size={15} weight="bold" />
                )}
              </button>

              {user ? (
                <div className="hidden sm:flex items-center gap-1.5">
                  <Link
                    href="/lich-su-don-hang"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-panel text-xs font-bold text-[var(--ink)] hover:border-[var(--botanical)] transition-colors whitespace-nowrap"
                  >
                    <User size={14} weight="duotone" className="text-[var(--botanical)]" />
                    <span className="max-w-[104px] truncate">{user.full_name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Đăng xuất"
                    aria-label="Đăng xuất"
                    className="w-8 h-8 rounded-full glass-panel text-[var(--ink-muted)] hover:text-[var(--accent)] flex items-center justify-center cursor-pointer"
                  >
                    <SignOut size={14} weight="bold" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/dang-nhap"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full glass-panel text-xs font-bold text-[var(--ink)] hover:border-[var(--botanical)] transition-colors whitespace-nowrap"
                >
                  <User size={14} weight="duotone" className="text-[var(--botanical)]" />
                  Đăng nhập
                </Link>
              )}

              <Link
                href="/dat-hang"
                className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-[13px] font-bold whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_22px_-8px_rgba(217,67,38,0.55)] transition-all active:scale-[0.98]"
              >
                <ShoppingBag size={14} weight="bold" className="shrink-0" />
                <span className="hidden sm:inline">Đặt hộp 500g</span>
                <span className="sm:hidden">Đặt 500g</span>
              </Link>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Mở menu điều hướng"
                className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-panel text-[var(--ink)] flex items-center justify-center cursor-pointer"
              >
                {menuOpen ? (
                  <X size={17} weight="bold" />
                ) : (
                  <List size={17} weight="bold" />
                )}
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="pointer-events-auto lg:hidden mt-2 rounded-2xl glass-panel px-4 py-4 space-y-3 shadow-xl">
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="py-2.5 px-3 rounded-xl text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-tint)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
                {user ? (
                  <>
                    <span className="text-xs font-medium text-[var(--ink-muted)] truncate">
                      {user.full_name} ({user.email})
                    </span>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-3 py-1.5 rounded-full border border-[var(--border)] text-xs font-semibold text-[var(--accent)]"
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 w-full">
                    <Link
                      href="/dang-nhap"
                      onClick={() => setMenuOpen(false)}
                      className="flex-1 text-center py-2 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-bold text-[var(--ink)]"
                    >
                      Đăng nhập
                    </Link>
                    <Link
                      href="/dang-ky"
                      onClick={() => setMenuOpen(false)}
                      className="flex-1 text-center py-2 rounded-full bg-[var(--botanical)] text-white text-xs font-bold"
                    >
                      Đăng ký
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Spacer for non-home pages so subpage headings sit cleanly below the floating bar */}
      {!isHome && <div className="h-[74px]" aria-hidden="true" />}
    </>
  );
}
