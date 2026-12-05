import Link from "next/link";
import { ChatCircleDots, EnvelopeSimple, Leaf, Storefront } from "@phosphor-icons/react/dist/ssr";
import { brandTruth } from "@/lib/catalog";

export function SiteFooter() {
  const tiktokUrl =
    process.env.NEXT_PUBLIC_TIKTOK_SHOP_URL || "https://www.tiktok.com/@nhabenangita";
  const fbUrl =
    process.env.NEXT_PUBLIC_FB_PAGE_URL || "https://m.me/nhabenangita";
  const zaloUrl = process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0847557925";

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface-elevated)] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[var(--botanical)] text-white flex items-center justify-center">
              <Leaf size={16} weight="duotone" />
            </span>
            <span className="text-base font-extrabold text-[var(--ink)]">
              {brandTruth.brand.web_display_name}
            </span>
          </div>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-[46ch]">
            Tôm thẻ vùng Vĩnh Thuận, Kiên Giang làm mới theo từng đơn hàng trong 4-6 ngày (trừ mùa mưa), không chất bảo quản. Tặng kèm gói dùng thử miễn phí cùng hộp quà 500g và Freeship mọi đơn.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <h3 className="text-sm font-bold text-[var(--ink)]">Điều hướng</h3>
          <ul className="space-y-2 text-sm text-[var(--ink-muted)]">
            <li>
              <Link href="/dat-hang" className="hover:text-[var(--ink)]">
                Đặt hộp 500g
              </Link>
            </li>
            <li>
              <Link href="/lich-su-don-hang" className="hover:text-[var(--ink)]">
                Lịch sử đơn hàng
              </Link>
            </li>
            <li>
              <Link href="/qua-tet-doanh-nghiep" className="hover:text-[var(--ink)]">
                Đặt trước Quà Tết doanh nghiệp
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-[var(--ink)]">
                Cẩm nang bảo quản và món ngon
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-2.5">
          <h3 className="text-sm font-bold text-[var(--ink)]">
            Kênh &quot;{brandTruth.brand.social_channel_name}&quot; và hỗ trợ
          </h3>
          <div className="flex flex-col gap-2 text-sm text-[var(--ink-muted)]">
            <a
              href={fbUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-[var(--ink)]"
            >
              <ChatCircleDots size={16} weight="duotone" className="text-[var(--botanical)]" />
              Nhắn AI tư vấn trên Facebook Messenger
            </a>
            <a
              href={zaloUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-[var(--ink)]"
            >
              <ChatCircleDots size={16} weight="duotone" className="text-[var(--accent)]" />
              Hỗ trợ trực tiếp qua Zalo
            </a>
            <a
              href={tiktokUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-[var(--ink)]"
            >
              <Storefront size={16} weight="duotone" className="text-[var(--botanical)]" />
              Giỏ hàng TikTok Shop: {brandTruth.brand.social_channel_name}
            </a>
            <a
              href={`mailto:${brandTruth.brand.email_order}`}
              className="inline-flex items-center gap-2 hover:text-[var(--ink)]"
            >
              <EnvelopeSimple size={16} weight="duotone" className="text-[var(--botanical)]" />
              {brandTruth.brand.email_order}
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--border)] py-4 px-4 sm:px-6 text-center text-xs text-[var(--ink-muted)]">
        © {new Date().getFullYear()} VietAlley Food. Nguồn tôm thẻ từ Hợp Tác Xã Sinh Kế Vĩnh Thuận, Kiên Giang.
      </div>
    </footer>
  );
}
