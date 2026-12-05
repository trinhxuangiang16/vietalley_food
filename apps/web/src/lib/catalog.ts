import brandTruthData from "@data/brand_truth.json";
import productsData from "@data/products.json";
import seasonalCalendarData from "@data/seasonal_calendar.json";

export type FlavorId = "natural" | "savory";
export type DrynessId = "standard" | "extra_dry";
export type ShippingMethodId = "cod_courier" | "phuong_trang";
export type PaymentMode = "DEPOSIT_100K" | "DEPOSIT_50PCT" | "FULL_100";

export const brandTruth = brandTruthData;
export const productsCatalog = productsData;
export const seasonalCalendar = seasonalCalendarData;

export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL || "https://vietalleyfood.trinhxuangiang.me"
  ).replace(/\/$/, "");
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

export function getEditionById(editionId?: string) {
  return (
    productsCatalog.editions.find((e) => e.id === editionId) ||
    productsCatalog.editions[0]
  );
}

export function getEditionForConfig(flavor: FlavorId, dryness: DrynessId) {
  if (dryness === "extra_dry") {
    return (
      productsCatalog.editions.find((e) => e.id === "tet-gift-500g") ||
      productsCatalog.editions[2]
    );
  }
  if (flavor === "savory") {
    return (
      productsCatalog.editions.find((e) => e.id === "savory-500g") ||
      productsCatalog.editions[1]
    );
  }
  return productsCatalog.editions[0];
}

export interface PaymentPlan {
  totalAmountVnd: number;
  thresholdVnd: number;
  allowedModes: PaymentMode[];
  selectedMode: PaymentMode;
  requiredPayVnd: number;
  codRemainingVnd: number;
  depositLabel: string;
}

/**
 * Server-side locked payment calculator:
 * - Orders < 1,000,000 VND: locked to DEPOSIT_100K (100,000 VND) OR FULL_100 (100%).
 * - Orders >= 1,000,000 VND: locked to DEPOSIT_50PCT (50%) OR FULL_100 (100%).
 */
export function calculatePaymentPlan(
  totalAmountVnd: number,
  requestedMode?: string
): PaymentPlan {
  const threshold = productsCatalog.deposit_policy.threshold_vnd;
  const underDeposit = productsCatalog.deposit_policy.under_threshold_deposit_vnd;
  const overRatio = productsCatalog.deposit_policy.over_or_equal_threshold_ratio;

  const isOverThreshold = totalAmountVnd >= threshold;
  const allowedModes: PaymentMode[] = isOverThreshold
    ? ["DEPOSIT_50PCT", "FULL_100"]
    : ["DEPOSIT_100K", "FULL_100"];

  const defaultMode: PaymentMode = isOverThreshold
    ? "DEPOSIT_50PCT"
    : "DEPOSIT_100K";

  const selectedMode: PaymentMode =
    requestedMode && allowedModes.includes(requestedMode as PaymentMode)
      ? (requestedMode as PaymentMode)
      : defaultMode;

  let requiredPayVnd = totalAmountVnd;
  let depositLabel = "Thanh toán 100% giá trị đơn hàng";

  if (selectedMode === "DEPOSIT_100K") {
    requiredPayVnd = Math.min(underDeposit, totalAmountVnd);
    depositLabel = "Cọc cố định 100.000 đ (phần còn lại trả khi nhận hàng)";
  } else if (selectedMode === "DEPOSIT_50PCT") {
    requiredPayVnd = Math.ceil(totalAmountVnd * overRatio);
    depositLabel = "Cọc 50% giá trị đơn hàng (phần còn lại trả khi nhận hàng)";
  }

  return {
    totalAmountVnd,
    thresholdVnd: threshold,
    allowedModes,
    selectedMode,
    requiredPayVnd,
    codRemainingVnd: Math.max(0, totalAmountVnd - requiredPayVnd),
    depositLabel,
  };
}

export function getFlavorLabel(flavor: FlavorId): string {
  const found = brandTruth.product_truth.flavors.find((f) => f.id === flavor);
  return found ? found.name : "Vị Tự Nhiên";
}

export function getDrynessLabel(dryness: DrynessId): string {
  const found = productsCatalog.dryness_options.find((d) => d.id === dryness);
  return found ? found.name : "Tươi dẻo tiêu chuẩn";
}

export function getShippingLabel(method: ShippingMethodId): string {
  const found = productsCatalog.shipping_options.find((s) => s.id === method);
  return found ? found.name : "Giao hàng Ship COD tận nơi";
}
