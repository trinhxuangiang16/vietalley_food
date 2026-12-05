"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChatCircleDots,
  Clock,
  Gift,
  Leaf,
  Lock,
  ShieldCheck,
  Storefront,
  Truck,
} from "@phosphor-icons/react";
import { brandTruth, formatVnd, productsCatalog } from "@/lib/catalog";

export function HomeSections() {
  const reduceMotion = useReducedMotion();
  const [selectedTaste, setSelectedTaste] = useState<"natural" | "savory">(
    "natural"
  );

  const tiktokUrl =
    process.env.NEXT_PUBLIC_TIKTOK_SHOP_URL || "https://www.tiktok.com/@nhabenangita";
  const fbUrl =
    process.env.NEXT_PUBLIC_FB_PAGE_URL || "https://m.me/nhabenangita";
  const zaloUrl = process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0847557925";

  const tasteDetails = {
    natural: {
      title: "Vị Tự Nhiên - Không gia vị",
      price: productsCatalog.editions[0].price_vnd,
      image: "/images/hero-shrimp-natural.jpg",
      summary:
        "Chỉ dùng tôm thẻ tươi vùng Vĩnh Thuận, Kiên Giang làm sạch và phơi khô tự nhiên. Vị ngọt thanh mộc mạc, hợp nấu canh, làm gỏi hoặc cho gia đình ăn nhạt.",
      pairings: [
        "Ăn trực tiếp cảm nhận trọn vị ngọt thịt tôm thẻ",
        "Nấu canh bầu, canh bí đao ngọt nước tự nhiên",
        "Hợp biếu người lớn tuổi chuộng đồ ăn thanh đạm",
      ],
    },
    savory: {
      title: "Vị Muối - Bột Ngọt dịu vị",
      price: productsCatalog.editions[1].price_vnd,
      image: "/images/hero-shrimp-savory.jpg",
      summary:
        "Thêm lượng muối vừa vặn cùng một chút bột ngọt giúp làm dịu hoàn toàn độ đắng chát của muối. Đậm đà hài hòa, mở gói ăn liền cùng củ kiệu hay mâm cơm Tết rất bắt miệng.",
      pairings: [
        "Ăn kèm củ kiệu, dưa món ngày Tết không cần nêm thêm",
        "Làm gỏi xoài xanh hoặc rim tỏi ớt nhanh trong 5 phút",
        "Món nhắm gọn gàng khi đãi khách ghé thăm nhà dịp xuân",
      ],
    },
  };

  const activeTaste = tasteDetails[selectedTaste];

  const steps = [
    {
      verb: "Đăng nhập và chọn vị",
      detail:
        "Tạo tài khoản nhanh bằng email, mật khẩu, tên thật và địa chỉ để theo dõi lịch sử đơn rõ ràng.",
    },
    {
      verb: "Quét VietQR khóa số tiền",
      detail:
        "Đơn dưới 1 triệu chọn cọc 100.000 đ hoặc 100%. Đơn từ 1 triệu chọn cọc 50% hoặc 100% qua PayOS.",
    },
    {
      verb: "HTX làm mẻ mới trong 4-6 ngày",
      detail:
        "Có đơn mới làm từ tôm thẻ Vĩnh Thuận, không chất bảo quản (trừ mùa mưa phơi nắng lâu hơn).",
    },
    {
      verb: "Giao Phương Trang hoặc Ship COD",
      detail:
        "Freeship mọi đơn, nhận từ trong ngày đến dưới 2 ngày sau khi gửi. Thử gói mẫu riêng trước khi tặng.",
    },
  ];

  return (
    <div className="space-y-20 sm:space-y-24 pb-8">
      {/* SECTION 2: Asymmetric 5-Cell Bento Proof Grid (exact 5 cells, mixed visual contrast) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="max-w-2xl space-y-3 mb-10">
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink)]">
            Biếu quà an tâm nhờ gói ăn thử đi kèm
          </h2>
          <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
            Mọi cam kết dưới đây là quy trình thật tại Hợp Tác Xã Sinh Kế Vĩnh Thuận, Kiên Giang.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Cell 1: Large Featured Photo Card */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="md:col-span-7 rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface-elevated)] flex flex-col"
          >
            <div className="aspect-[16/10] w-full overflow-hidden">
              <img
                src="/images/hero-tet-giftbox.jpg"
                alt="Hộp quà 500g kèm gói ăn thử đóng riêng của HTX Sinh Kế Vĩnh Thuận"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
                <Gift size={16} weight="duotone" />
                Nếm thử trước khi trao tặng
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
                Hộp 500g luôn kèm 1 gói dùng thử miễn phí đóng riêng
              </h3>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Bạn không cần khui hộp quà chính vẫn kiểm tra được độ ngọt và khẩu vị của mẻ tôm trước khi mang đi biếu Tết.
              </p>
            </div>
          </motion.div>

          {/* Right Stacked Column: Cells 2 & 3 */}
          <div className="md:col-span-5 grid grid-cols-1 gap-5">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl p-6 bg-[var(--botanical)] text-white flex flex-col justify-between gap-4"
            >
              <Leaf size={28} weight="duotone" className="text-white/90" />
              <div className="space-y-2">
                <h3 className="text-xl font-bold">
                  100% Tôm thẻ vùng Vĩnh Thuận, Kiên Giang
                </h3>
                <p className="text-sm text-white/85 leading-relaxed">
                  Nguồn nguyên liệu rõ ràng từ Hợp Tác Xã Sinh Kế Vĩnh Thuận, không pha trộn, không phẩm màu và không chất bảo quản.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl p-6 border border-[var(--border)] bg-[var(--surface-tint)] flex flex-col justify-between gap-4"
            >
              <Clock size={26} weight="duotone" className="text-[var(--accent)]" />
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-[var(--ink)]">
                  Có đơn mới làm trong 4-6 ngày (trừ mùa mưa)
                </h3>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                  Hàng tươi mới không tồn kho lâu. Mua về có thể biếu ngay hoặc để ngăn mát tủ lạnh; khách biếu Tết có thể yêu cầu phơi khô hơn (tôm sẽ cứng hơn).
                </p>
              </div>
            </motion.div>
          </div>

          {/* Bottom Row: Cells 4 & 5 */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="md:col-span-6 rounded-2xl p-6 border border-[var(--border)] bg-[var(--surface-elevated)] flex items-start gap-4"
          >
            <span className="w-11 h-11 rounded-xl bg-[var(--botanical-soft)] text-[var(--botanical)] flex items-center justify-center shrink-0">
              <Truck size={22} weight="duotone" />
            </span>
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-[var(--ink)]">
                Freeship mọi đơn: Ship COD hoặc Giao hàng Phương Trang
              </h3>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Sau khi HTX hoàn tất đóng gói và gửi đi, thời gian nhận hàng chỉ từ trong ngày đến dưới 2 ngày để giữ trọn độ tươi ngọt.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:col-span-6 rounded-2xl p-6 border border-[var(--border)] bg-[var(--coral-soft)] flex items-start gap-4"
          >
            <span className="w-11 h-11 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
              <Lock size={22} weight="duotone" />
            </span>
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-[var(--ink)]">
                Thanh toán cọc minh bạch, tự động ghi nhận và khóa đơn
              </h3>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Đơn dưới 1 triệu chọn cọc 100.000 đ hoặc 100%. Đơn từ 1 triệu chọn cọc 50% hoặc 100% qua VietQR PayOS, xác nhận tức thì trên web và Messenger.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 3: Interactive Two-Flavor & Dryness Comparison */}
      <section id="huong-vi" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink)]">
                Chọn đúng vị cho gia đình hoặc quà biếu
              </h2>
              <p className="text-sm sm:text-base text-[var(--ink-muted)]">
                Minh bạch hoàn toàn thành phần trên từng mẻ tôm thẻ Vĩnh Thuận.
              </p>
            </div>

            <div className="inline-flex rounded-full p-1 bg-[var(--surface-tint)] border border-[var(--border)] self-start">
              <button
                type="button"
                onClick={() => setSelectedTaste("natural")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  selectedTaste === "natural"
                    ? "bg-[var(--botanical)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Vị Tự Nhiên
              </button>
              <button
                type="button"
                onClick={() => setSelectedTaste("savory")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  selectedTaste === "savory"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Vị Muối - Bột Ngọt
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--border)]">
                <img
                  src={activeTaste.image}
                  alt={activeTaste.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]">
                  {activeTaste.title}
                </h3>
                <span className="font-mono-num text-xl font-bold text-[var(--accent)]">
                  {formatVnd(activeTaste.price)} / 500g
                </span>
              </div>

              <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
                {activeTaste.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {activeTaste.pairings.map((item) => (
                  <div
                    key={item}
                    className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5 text-xs sm:text-sm text-[var(--ink)] leading-snug"
                  >
                    {item}
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-tint)]/60 p-4 text-xs sm:text-sm text-[var(--ink-muted)]">
                <strong className="text-[var(--ink)]">Lưu ý độ khô cho quà Tết:</strong>{" "}
                Bản tiêu chuẩn giữ độ tươi dẻo, nên tặng ngay hoặc để ngăn mát tủ lạnh. Nếu gửi đi xa, bạn có thể chọn phơi khô ráo hơn một chút ngay tại bước đặt hàng (con tôm sẽ cứng hơn nhẹ).
              </div>

              <div className="pt-1">
                <Link
                  href={`/dat-hang?flavor=${selectedTaste}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold whitespace-nowrap transition-transform active:scale-[0.98]"
                >
                  Chọn vị này để đặt hàng
                  <ArrowRight size={16} weight="bold" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Clean Linear Process (No "Step 1" cliché) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-xl space-y-2 mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)]">
            Từ lúc quét QR đến khi mở gói ăn thử
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-[var(--border)] pt-8">
          {steps.map((st, index) => (
            <div key={st.verb} className="space-y-2.5">
              <span className="font-mono-num text-xs font-bold text-[var(--botanical)]">
                0{index + 1}
              </span>
              <h3 className="text-base font-bold text-[var(--ink)]">{st.verb}</h3>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                {st.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: Channels & Corporate Tet Pre-order */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl p-6 sm:p-8 bg-[var(--botanical)] text-white space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/80">
              <ShieldCheck size={16} weight="duotone" />
              Đặt trước Quà Tết Doanh nghiệp và Công đoàn
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Chốt lịch sớm để HTX làm mẻ tôm mới đúng ngày trao quà
            </h2>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-[56ch]">
              Do tôm thẻ không chất bảo quản nên HTX tạm không bán sỉ gửi kho đại lý lâu ngày. Với doanh nghiệp đặt số lượng làm quà Tết, HTX nhận lịch đặt trước để làm mẻ mới riêng và gửi mẫu nếm thử tận nơi.
            </p>
            <div className="pt-1">
              <Link
                href="/qua-tet-doanh-nghiep"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[var(--botanical)] hover:bg-white/90 text-sm font-bold whitespace-nowrap transition-transform active:scale-[0.98]"
              >
                Gửi lịch đặt trước Quà Tết
                <ArrowRight size={16} weight="bold" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 border border-[var(--border)] bg-[var(--surface-elevated)] flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]">
                Theo dõi &quot;{brandTruth.brand.social_channel_name}&quot;
              </h2>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Xem clip thực tế mẻ tôm thẻ mới, hỏi AI tư vấn trên Messenger hoặc mua qua giỏ hàng TikTok Shop.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--botanical)] text-sm font-bold text-[var(--ink)] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Storefront size={18} weight="duotone" className="text-[var(--accent)]" />
                  Mua trên Giỏ hàng TikTok Shop
                </span>
                <ArrowRight size={16} weight="bold" />
              </a>

              <a
                href={fbUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--botanical)] text-sm font-bold text-[var(--ink)] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ChatCircleDots size={18} weight="duotone" className="text-[var(--botanical)]" />
                  Chat AI tư vấn Facebook Messenger
                </span>
                <ArrowRight size={16} weight="bold" />
              </a>

              <a
                href={zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--botanical)] text-sm font-bold text-[var(--ink)] transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ChatCircleDots size={18} weight="duotone" className="text-[var(--accent)]" />
                  Cần tư vấn trực tiếp qua Zalo
                </span>
                <ArrowRight size={16} weight="bold" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
