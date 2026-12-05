"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  ChatCircleDots,
  Minus,
  Plus,
  Truck,
} from "@phosphor-icons/react";
import {
  calculatePaymentPlan,
  DrynessId,
  FlavorId,
  formatVnd,
  productsCatalog,
} from "@/lib/catalog";

interface StageTheme {
  bgLight: string;
  bgDark: string;
  spotlightLight: string;
  spotlightDark: string;
  watermarkClass: string;
  specAccentClass: string;
}

const STAGE_THEMES: Record<string, StageTheme> = {
  botanical: {
    bgLight:
      "radial-gradient(ellipse 85% 75% at 50% 48%, #F8FCF9 0%, #E1F1E7 54%, #CFE7D8 100%)",
    bgDark:
      "radial-gradient(ellipse 85% 75% at 50% 48%, #10382B 0%, #09221A 56%, #05130E 100%)",
    spotlightLight:
      "radial-gradient(circle at 50% 50%, rgba(217, 67, 38, 0.14) 0%, rgba(20, 99, 74, 0.12) 42%, transparent 70%)",
    spotlightDark:
      "radial-gradient(circle at 50% 50%, rgba(238, 87, 57, 0.22) 0%, rgba(50, 179, 134, 0.18) 44%, transparent 72%)",
    watermarkClass: "text-[#14634A]/[0.12] dark:text-[#44D4A0]/[0.13]",
    specAccentClass: "text-[var(--botanical)]",
  },
  coral: {
    bgLight:
      "radial-gradient(ellipse 85% 75% at 50% 48%, #FFF9F6 0%, #FBE5DC 54%, #F4D2C5 100%)",
    bgDark:
      "radial-gradient(ellipse 85% 75% at 50% 48%, #3B1810 0%, #230E09 56%, #130704 100%)",
    spotlightLight:
      "radial-gradient(circle at 50% 50%, rgba(217, 67, 38, 0.22) 0%, rgba(20, 99, 74, 0.08) 46%, transparent 72%)",
    spotlightDark:
      "radial-gradient(circle at 50% 50%, rgba(244, 102, 68, 0.28) 0%, rgba(50, 179, 134, 0.10) 48%, transparent 74%)",
    watermarkClass: "text-[#D94326]/[0.13] dark:text-[#FF7D60]/[0.15]",
    specAccentClass: "text-[var(--accent)]",
  },
  festive: {
    bgLight:
      "radial-gradient(ellipse 90% 80% at 50% 48%, #FBFDFB 0%, #E3F1E8 48%, #F8DFD7 100%)",
    bgDark:
      "radial-gradient(ellipse 90% 80% at 50% 48%, #14362B 0%, #1B1B1A 56%, #240F0C 100%)",
    spotlightLight:
      "radial-gradient(circle at 50% 50%, rgba(217, 67, 38, 0.16) 0%, rgba(20, 99, 74, 0.16) 46%, transparent 72%)",
    spotlightDark:
      "radial-gradient(circle at 50% 50%, rgba(238, 87, 57, 0.24) 0%, rgba(50, 179, 134, 0.20) 48%, transparent 74%)",
    watermarkClass: "text-[#C73A20]/[0.12] dark:text-[#FF7758]/[0.14]",
    specAccentClass: "text-[var(--accent)]",
  },
};

export function HeroProductStage() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const editions = productsCatalog.editions;
  const [activeIndex, setActiveIndex] = useState(0);
  const activeEdition = editions[activeIndex];

  const [flavor, setFlavor] = useState<FlavorId>(
    activeEdition.flavor_id as FlavorId
  );
  const [dryness, setDryness] = useState<DrynessId>(
    activeEdition.default_dryness as DrynessId
  );
  const [quantity, setQuantity] = useState(1);

  // Pointer physics strictly in MotionValues (0 React re-renders)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 20 });

  const productX = useTransform(smoothX, [-0.5, 0.5], [-22, 22]);
  const productY = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);
  const productRotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const productRotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);

  // Multi-plane parallax depths for floating leaves & red chilies
  const midParticleX = useTransform(smoothX, [-0.5, 0.5], [26, -26]);
  const midParticleY = useTransform(smoothY, [-0.5, 0.5], [18, -18]);
  const nearParticleX = useTransform(smoothX, [-0.5, 0.5], [-42, 42]);
  const nearParticleY = useTransform(smoothY, [-0.5, 0.5], [-28, 28]);
  const watermarkX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  function selectEdition(idx: number) {
    const next = editions[idx];
    setActiveIndex(idx);
    setFlavor(next.flavor_id as FlavorId);
    setDryness(next.default_dryness as DrynessId);
  }

  const totalAmount = activeEdition.price_vnd * quantity;
  const plan = calculatePaymentPlan(totalAmount);
  const theme =
    STAGE_THEMES[activeEdition.theme.stage_key] || STAGE_THEMES.botanical;
  const fbUrl =
    process.env.NEXT_PUBLIC_FB_PAGE_URL || "https://m.me/nhabenangita";

  function goToCheckout() {
    const query = new URLSearchParams({
      qty: String(quantity),
      flavor,
      dry: dryness,
      edition: activeEdition.id,
    });
    router.push(`/dat-hang?${query.toString()}`);
  }

  return (
    <section
      id="san-pham"
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-hidden pt-20"
    >
      {/* Full-bleed Dynamic Studio Stage Backdrop */}
      <motion.div
        aria-hidden="true"
        key={`bg-light-${activeEdition.id}`}
        initial={reduceMotion ? false : { opacity: 0.45 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.55 }}
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{ background: theme.bgLight }}
      />
      <motion.div
        aria-hidden="true"
        key={`bg-dark-${activeEdition.id}`}
        initial={reduceMotion ? false : { opacity: 0.45 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.55 }}
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{ background: theme.bgDark }}
      />

      {/* Focused Center Studio Rim-Light Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{ background: theme.spotlightLight }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{ background: theme.spotlightDark }}
      />

      {/* MASSIVE EDGE-TO-EDGE BACKGROUND WATERMARK */}
      <motion.div
        aria-hidden="true"
        style={reduceMotion ? undefined : { x: watermarkX }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none z-[1]"
      >
        <AnimatePresence mode="wait">
          <motion.span
            key={activeEdition.watermark}
            initial={
              reduceMotion ? false : { opacity: 0, scale: 0.88, letterSpacing: "0.06em" }
            }
            animate={{ opacity: 1, scale: 1, letterSpacing: "-0.04em" }}
            exit={
              reduceMotion ? undefined : { opacity: 0, scale: 1.08, letterSpacing: "-0.08em" }
            }
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
            className={`text-[24vw] sm:text-[21vw] lg:text-[18.5vw] font-extrabold italic uppercase leading-[1.1] pb-2 whitespace-nowrap ${theme.watermarkClass}`}
          >
            {activeEdition.watermark}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      {/* MULTI-PLANE FLOATING REAL FOOD PARTICLES (STRATA Signature Parallax) */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 overflow-hidden z-[5]"
        >
          {/* Top-left midground crisp green kaffir lime leaf */}
          <motion.img
            src="/images/particle-leaf.png"
            alt=""
            style={{ x: midParticleX, y: midParticleY }}
            animate={{ y: [0, -10, 0], rotate: [-18, -13, -18] }}
            transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[16%] left-[25%] xl:left-[28%] w-16 lg:w-20 opacity-90 drop-shadow-[0_14px_18px_rgba(13,36,28,0.22)]"
          />

          {/* Top-right midground crisp red chili */}
          <motion.img
            src="/images/particle-chili.png"
            alt=""
            style={{ x: midParticleX, y: midParticleY }}
            animate={{ y: [0, 12, 0], rotate: [26, 32, 26] }}
            transition={{ duration: 5.4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[16%] right-[24%] xl:right-[26%] w-10 lg:w-12 opacity-90 drop-shadow-[0_16px_20px_rgba(217,67,38,0.28)]"
          />

          {/* Bottom-left foreground depth-blurred lime leaf */}
          <motion.img
            src="/images/particle-leaf.png"
            alt=""
            style={{ x: nearParticleX, y: nearParticleY }}
            animate={{ y: [0, 14, 0], rotate: [44, 38, 44] }}
            transition={{ duration: 7.4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute bottom-[13%] left-[19%] xl:left-[22%] w-24 lg:w-28 opacity-65 blur-[2.5px]"
          />

          {/* Bottom-right foreground depth-blurred red chili */}
          <motion.img
            src="/images/particle-chili.png"
            alt=""
            style={{ x: nearParticleX, y: nearParticleY }}
            animate={{ y: [0, -12, 0], rotate: [-38, -32, -38] }}
            transition={{ duration: 6.8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute bottom-[14%] right-[20%] xl:right-[23%] w-14 lg:w-16 opacity-70 blur-[2px]"
          />
        </div>
      )}

      {/* MAIN FULL-BLEED 3-ZONE STAGE */}
      <div className="relative z-10 w-full flex-1 flex flex-col lg:block justify-center px-4 sm:px-6 lg:px-10 xl:px-14 pt-6 lg:pt-0 pb-4">
        {/* CENTERPIECE: MASSIVE FLOATING TRANSPARENT CUTOUT PRODUCT */}
        <div className="order-2 lg:order-none lg:absolute lg:inset-0 flex flex-col items-center justify-center pointer-events-none py-4 lg:py-0">
          <div className="relative w-[92vw] max-w-[440px] sm:max-w-[540px] lg:w-[48vw] lg:max-w-[740px] xl:max-w-[820px] flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeEdition.id}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, scale: 0.78, x: 70, rotate: -5 }
                }
                animate={{ opacity: 1, scale: 1, x: 0, rotate: 0 }}
                exit={
                  reduceMotion
                    ? undefined
                    : { opacity: 0, scale: 1.08, x: -70, rotate: 5 }
                }
                transition={{ type: "spring", stiffness: 140, damping: 19 }}
                style={
                  reduceMotion
                    ? undefined
                    : {
                        x: productX,
                        y: productY,
                        rotateX: productRotateX,
                        rotateY: productRotateY,
                        transformPerspective: 1100,
                      }
                }
                className="w-full flex items-center justify-center"
              >
                <motion.img
                  src={activeEdition.cutout_image}
                  alt={`${activeEdition.name} - VietAlley Food HTX Sinh Kế Vĩnh Thuận`}
                  animate={
                    reduceMotion
                      ? undefined
                      : { y: [0, -13, 0], rotate: [-0.7, 0.8, -0.7] }
                  }
                  transition={
                    reduceMotion
                      ? undefined
                      : {
                          duration: 4.8,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                  className="w-full max-h-[300px] sm:max-h-[380px] lg:max-h-[54vh] xl:max-h-[60vh] object-contain select-none drop-shadow-[0_32px_34px_rgba(13,36,28,0.28)] dark:drop-shadow-[0_36px_44px_rgba(0,0,0,0.75)]"
                />
              </motion.div>
            </AnimatePresence>

            {/* Breathing Elliptical Ground Shadow */}
            <motion.div
              aria-hidden="true"
              animate={
                reduceMotion
                  ? undefined
                  : { scaleX: [1, 0.88, 1], opacity: [0.34, 0.2, 0.34] }
              }
              transition={
                reduceMotion
                  ? undefined
                  : { duration: 4.8, repeat: Infinity, ease: "easeInOut" }
              }
              className="w-[56%] h-6 mt-2 rounded-full bg-[#0A221A]/40 dark:bg-black/75 blur-xl"
            />
          </div>
        </div>

        {/* LEFT EDGE HUD: Pinned close to left edge like STRATA */}
        <div className="order-1 lg:order-none lg:absolute lg:left-8 xl:left-14 lg:top-1/2 lg:-translate-y-1/2 lg:w-[250px] xl:w-[290px] z-20 space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeEdition.id}
              initial={reduceMotion ? false : { opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: 12 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3.5"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--botanical)]">
                HTX Sinh Kế Vĩnh Thuận
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[2.85rem] xl:text-[3.35rem] font-extrabold italic uppercase tracking-tight leading-[1.06] pb-1 text-[var(--ink)]">
                <span className="block">{activeEdition.hero_line1}</span>
                <span className="block">{activeEdition.hero_line2}</span>
              </h1>

              <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed max-w-[30ch]">
                {activeEdition.tagline}
              </p>

              {/* STRATA-style 3-column crisp tabular micro-specs */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border)]/80">
                <div>
                  <span className="block font-mono-num text-sm xl:text-base font-extrabold text-[var(--ink)]">
                    500g
                  </span>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                    + gói ăn thử
                  </span>
                </div>
                <div>
                  <span className="block font-mono-num text-sm xl:text-base font-extrabold text-[var(--ink)]">
                    4-6 ngày
                  </span>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                    Làm mới
                  </span>
                </div>
                <div>
                  <span className={`block font-mono-num text-sm xl:text-base font-extrabold ${theme.specAccentClass}`}>
                    0 đ
                  </span>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                    Freeship
                  </span>
                </div>
              </div>

              {/* Bold Tabular Price Readout */}
              <div className="pt-1 flex items-baseline gap-2.5 flex-wrap">
                <span className="font-mono-num text-3xl xl:text-4xl font-extrabold text-[var(--ink)]">
                  {formatVnd(activeEdition.price_vnd)}
                </span>
                <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  / hộp 500g
                </span>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="pt-0.5">
            <a
              href={fbUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold text-[var(--botanical)] hover:text-[var(--accent)] transition-colors"
            >
              <ChatCircleDots size={16} weight="duotone" />
              Hỏi AI tư vấn trên Messenger
              <ArrowRight size={13} weight="bold" />
            </a>
          </div>
        </div>

        {/* RIGHT EDGE COMPACT FLOATING CONFIGURATOR: Pinned close to right edge like STRATA */}
        <div className="order-3 lg:order-none lg:absolute lg:right-8 xl:right-14 lg:top-1/2 lg:-translate-y-1/2 lg:w-[252px] xl:w-[274px] z-20 mt-4 lg:mt-0">
          <div className="glass-panel rounded-2xl p-4 sm:p-4.5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--ink)]">
                Chọn hộp 500g
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--botanical)]">
                <Truck size={14} weight="duotone" />
                Freeship
              </span>
            </div>

            {/* Compact Flavor Pills */}
            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Hương vị
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "natural" as FlavorId, label: "Tự nhiên" },
                  { id: "savory" as FlavorId, label: "Muối dịu" },
                ].map((opt) => {
                  const selected = flavor === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFlavor(opt.id)}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        selected
                          ? "border-[var(--botanical)] bg-[var(--botanical)] text-white"
                          : "border-[var(--border)] bg-[var(--surface-elevated)]/75 text-[var(--ink)] hover:border-[var(--botanical)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Dryness Pills */}
            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Độ khô
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "standard" as DrynessId, label: "Tươi dẻo" },
                  { id: "extra_dry" as DrynessId, label: "Phơi khô" },
                ].map((opt) => {
                  const selected = dryness === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDryness(opt.id)}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        selected
                          ? "border-[var(--botanical)] bg-[var(--botanical)] text-white"
                          : "border-[var(--border)] bg-[var(--surface-elevated)]/75 text-[var(--ink)] hover:border-[var(--botanical)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {dryness === "extra_dry" && (
                <p className="text-[10px] text-[var(--ink-muted)] leading-snug">
                  Phơi khô hơn cho quà Tết (con tôm sẽ cứng hơn nhẹ).
                </p>
              )}
            </div>

            {/* Compact Summary Strip */}
            <div className="border-t border-[var(--border)]/80 pt-2.5 space-y-1 text-[11px]">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Tổng ({quantity * 500}g + {quantity} gói thử)</span>
                <span className="font-mono-num font-bold text-[var(--ink)]">
                  {formatVnd(totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>
                  {totalAmount < 1000000 ? "Cọc QR (hoặc 100%)" : "Cọc 50% (hoặc 100%)"}
                </span>
                <span className="font-mono-num font-bold text-[var(--accent)]">
                  {formatVnd(plan.requiredPayVnd)}
                </span>
              </div>
            </div>

            {/* STRATA-style Bottom Row: Compact Quantity Stepper + Primary CTA */}
            <div className="flex items-center gap-2 pt-0.5">
              <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-1 py-1 shrink-0">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-tint)] cursor-pointer"
                >
                  <Minus size={12} weight="bold" />
                </button>
                <span className="font-mono-num w-5 text-center text-xs font-bold text-[var(--ink)]">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-tint)] cursor-pointer"
                >
                  <Plus size={12} weight="bold" />
                </button>
              </div>

              <button
                type="button"
                onClick={goToCheckout}
                className="flex-1 py-2.5 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-extrabold uppercase tracking-wide whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] cursor-pointer shadow-[0_10px_24px_-8px_rgba(217,67,38,0.55)]"
              >
                Đặt ngay
                <ArrowRight size={14} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM-CENTER CIRCULAR THUMBNAIL SWITCHER DOCK */}
      <div className="relative z-20 pb-5 sm:pb-7 pt-2 flex flex-col items-center gap-2 px-3">
        <div
          role="tablist"
          aria-label="Chuyển phiên bản sản phẩm"
          className="glass-panel rounded-full p-1.5 inline-flex items-center gap-1.5 sm:gap-2.5"
        >
          {editions.map((ed, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={ed.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => selectEdition(idx)}
                className={`group relative flex items-center gap-2 pl-1 pr-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? "bg-[var(--botanical)] text-white shadow-md scale-[1.03]"
                    : "text-[var(--ink)] hover:bg-[var(--surface-tint)]"
                }`}
              >
                <span
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden flex items-center justify-center shrink-0 transition-transform ${
                    isSelected
                      ? "bg-white/95 ring-2 ring-white"
                      : "bg-[var(--surface-elevated)] ring-1 ring-[var(--border)] group-hover:scale-105"
                  }`}
                >
                  <img
                    src={ed.cutout_image}
                    alt={ed.name}
                    className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
                  />
                </span>
                <span>{ed.watermark}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
