"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Gift,
  Lock,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  Truck,
} from "@phosphor-icons/react";
import {
  calculatePaymentPlan,
  DrynessId,
  FlavorId,
  formatVnd,
  getDrynessLabel,
  getEditionForConfig,
  getFlavorLabel,
  getShippingLabel,
  PaymentMode,
  ShippingMethodId,
} from "@/lib/catalog";

interface CurrentUser {
  id: number;
  email: string;
  full_name: string;
  address: string;
  default_phone?: string | null;
}

interface ActiveOrderView {
  order_code: number;
  display_code: string;
  total_amount_vnd: number;
  required_pay_vnd: number;
  paid_amount_vnd: number;
  cod_remaining_vnd: number;
  payment_status: string;
  is_locked: number;
  shipping_method: ShippingMethodId;
  flavor_id: FlavorId;
  dryness_id: DrynessId;
  quantity: number;
  latest_tx_ref?: string | null;
  fb_psid?: string | null;
}

function CheckoutInner() {
  const searchParams = useSearchParams();

  const initialFlavor: FlavorId =
    searchParams.get("flavor") === "savory" ? "savory" : "natural";
  const initialDry: DrynessId =
    searchParams.get("dry") === "extra_dry" || searchParams.get("dry") === "extra"
      ? "extra_dry"
      : "standard";
  const initialQty = Math.max(
    1,
    Math.min(50, Number(searchParams.get("qty") || 1) || 1)
  );
  const fbRef = searchParams.get("ref") || undefined;
  const existingOrderCodeParam = searchParams.get("orderCode");

  const [user, setUser] = useState<CurrentUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [flavor, setFlavor] = useState<FlavorId>(initialFlavor);
  const [dryness, setDryness] = useState<DrynessId>(initialDry);
  const [quantity, setQuantity] = useState<number>(initialQty);
  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethodId>("cod_courier");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("DEPOSIT_100K");

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [activeOrder, setActiveOrder] = useState<ActiveOrderView | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [paymentProvider, setPaymentProvider] = useState<string>("payos");
  const [simulating, setSimulating] = useState(false);

  const edition = getEditionForConfig(flavor, dryness);
  const totalAmount = edition.price_vnd * quantity;
  const plan = calculatePaymentPlan(totalAmount, paymentMode);

  // Sync valid paymentMode when crossing 1,000,000 VND threshold
  useEffect(() => {
    if (!plan.allowedModes.includes(paymentMode)) {
      setPaymentMode(plan.selectedMode);
    }
  }, [totalAmount, paymentMode, plan.allowedModes, plan.selectedMode]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { user?: CurrentUser | null }) => {
        if (data.user) {
          setUser(data.user);
          setRecipientName(data.user.full_name);
          setShippingAddress(data.user.address);
          if (data.user.default_phone) {
            setRecipientPhone(data.user.default_phone);
          }
        }
      })
      .finally(() => setAuthLoading(false));
  }, []);

  // Load existing order if returned from PayOS URL
  useEffect(() => {
    if (!user || !existingOrderCodeParam) return;
    fetch(`/api/orders/${existingOrderCodeParam}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { order?: ActiveOrderView; qrDataUrl?: string | null } | null) => {
        if (data?.order) {
          setActiveOrder(data.order);
          if (data.qrDataUrl) setQrDataUrl(data.qrDataUrl);
        }
      })
      .catch(() => {});
  }, [user, existingOrderCodeParam]);

  // Poll payment confirmation every 3 seconds until order is locked as paid
  useEffect(() => {
    if (!activeOrder || activeOrder.is_locked === 1) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${activeOrder.order_code}`);
        if (!res.ok) return;
        const data = (await res.json()) as { order?: ActiveOrderView };
        if (data.order && data.order.is_locked === 1) {
          setActiveOrder(data.order);
        }
      } catch {
        // ignore transient network errors
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [activeOrder]);

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const utmSource =
        searchParams.get("src") ||
        searchParams.get("utm_source") ||
        sessionStorage.getItem("vf_utm_source") ||
        undefined;
      const utmCampaign =
        searchParams.get("utm_campaign") ||
        sessionStorage.getItem("vf_utm_campaign") ||
        undefined;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flavor_id: flavor,
          dryness_id: dryness,
          quantity,
          shipping_method: shippingMethod,
          payment_mode: plan.selectedMode,
          recipient_name: recipientName,
          recipient_phone: recipientPhone,
          shipping_address: shippingAddress,
          customer_note: customerNote,
          fb_ref: fbRef,
          utm_source: utmSource,
          utm_campaign: utmCampaign,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        order?: ActiveOrderView;
        payment?: {
          provider: string;
          qrDataUrl: string;
          checkoutUrl: string;
        };
      };
      if (!res.ok || !data.order || !data.payment) {
        setError(data.error || "Không thể khởi tạo đơn hàng.");
        return;
      }
      setActiveOrder(data.order);
      setQrDataUrl(data.payment.qrDataUrl);
      setCheckoutUrl(data.payment.checkoutUrl);
      setPaymentProvider(data.payment.provider);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLocalDemoConfirm() {
    if (!activeOrder) return;
    setSimulating(true);
    try {
      const res = await fetch("/api/webhooks/payos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          demoSimulate: true,
          code: "00",
          success: true,
          data: {
            orderCode: activeOrder.order_code,
            amount: activeOrder.required_pay_vnd,
            reference: `DEMO_PAYOS_${activeOrder.order_code}`,
          },
        }),
      });
      if (res.ok) {
        const statusRes = await fetch(`/api/orders/${activeOrder.order_code}`);
        const statusData = (await statusRes.json()) as { order?: ActiveOrderView };
        if (statusData.order) setActiveOrder(statusData.order);
      }
    } finally {
      setSimulating(false);
    }
  }

  const fbUrl =
    process.env.NEXT_PUBLIC_FB_PAGE_URL || "https://m.me/nhabenangita";
  const zaloUrl = process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0847557925";

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 space-y-4">
        <div className="h-8 w-64 rounded-xl bg-[var(--surface-tint)] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[var(--surface-tint)] animate-pulse" />
      </div>
    );
  }

  // Mandatory login gate preserving pre-filled query parameters
  if (!user) {
    const currentPath = `/dat-hang${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
    return (
      <div className="max-w-xl mx-auto px-4 py-14 sm:py-20">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-[var(--botanical-soft)] text-[var(--botanical)] flex items-center justify-center">
            <Lock size={24} weight="duotone" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">
              Vui lòng đăng nhập để đặt hàng
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Hệ thống yêu cầu tài khoản (email, mật khẩu, tên thật và địa chỉ) để ghi nhận giao dịch thanh toán chính xác và lưu lịch sử đơn hàng của riêng bạn. Các tùy chọn bạn vừa chọn sẽ được giữ nguyên sau khi đăng nhập.
            </p>
          </div>

          <div className="rounded-xl bg-[var(--surface-tint)] p-4 text-xs sm:text-sm space-y-1 text-[var(--ink)]">
            <p className="font-bold">Đơn dự kiến đang giữ cho bạn:</p>
            <p>
              {quantity} hộp 500g ({getFlavorLabel(flavor)} / {getDrynessLabel(dryness)}) - Tạm tính{" "}
              <span className="font-mono-num font-bold text-[var(--accent)]">
                {formatVnd(totalAmount)}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href={`/dang-nhap?next=${encodeURIComponent(currentPath)}${fbRef ? `&ref=${encodeURIComponent(fbRef)}` : ""}`}
              className="flex-1 py-3 px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold text-center whitespace-nowrap"
            >
              Đăng nhập ngay
            </Link>
            <Link
              href={`/dang-ky?next=${encodeURIComponent(currentPath)}${fbRef ? `&ref=${encodeURIComponent(fbRef)}` : ""}`}
              className="flex-1 py-3 px-5 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--botanical)] text-[var(--ink)] text-sm font-bold text-center whitespace-nowrap"
            >
              Tạo tài khoản mới
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // PAID & LOCKED CONFIRMATION SCREEN
  if (activeOrder && activeOrder.is_locked === 1) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
        <div className="rounded-2xl border-2 border-[var(--botanical)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <span className="w-12 h-12 rounded-2xl bg-[var(--botanical)] text-white flex items-center justify-center shrink-0">
              <CheckCircle size={28} weight="fill" />
            </span>
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-[var(--ink)]">
                Thanh toán thành công
              </h1>
              <p className="text-sm text-[var(--ink-muted)]">
                Giao dịch của bạn đã được hệ thống tự động ghi nhận và khóa bảo mật.
                {activeOrder.fb_psid
                  ? " Tin nhắn xác nhận cũng đã được gửi về hộp chat Facebook Messenger của bạn."
                  : " Biên nhận xác nhận đã được gửi tới email tài khoản của bạn."}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-muted)]">Mã đơn hàng</span>
              <span className="font-mono-num font-bold text-[var(--ink)]">
                {activeOrder.display_code}
              </span>
            </div>
            {activeOrder.latest_tx_ref && (
              <div className="flex justify-between gap-4">
                <span className="text-[var(--ink-muted)]">Mã giao dịch ghi nhận</span>
                <span className="font-mono-num font-semibold text-[var(--botanical)]">
                  {activeOrder.latest_tx_ref}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-muted)]">Sản phẩm</span>
              <span className="text-right font-semibold text-[var(--ink)]">
                {activeOrder.quantity} hộp 500g ({getFlavorLabel(activeOrder.flavor_id)} /{" "}
                {getDrynessLabel(activeOrder.dryness_id)}) + gói ăn thử
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-muted)]">Số tiền đã thanh toán</span>
              <span className="font-mono-num font-bold text-[var(--botanical)]">
                {formatVnd(activeOrder.paid_amount_vnd)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-muted)]">Phần COD khi nhận hàng</span>
              <span className="font-mono-num font-bold text-[var(--ink)]">
                {formatVnd(activeOrder.cod_remaining_vnd)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-muted)]">Đơn vị giao hàng (Freeship)</span>
              <span className="font-semibold text-[var(--ink)]">
                {getShippingLabel(activeOrder.shipping_method)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--botanical-soft)] p-4 text-xs sm:text-sm text-[var(--ink)] space-y-1">
            <p className="font-bold inline-flex items-center gap-1.5">
              <Lock size={15} weight="bold" />
              Đơn hàng đã khóa chỉnh sửa sau thanh toán
            </p>
            <p className="text-[var(--ink-muted)]">
              HTX Sinh Kế Vĩnh Thuận bắt đầu chuẩn bị mẻ tôm thẻ mới (4-6 ngày, trừ mùa mưa) và bàn giao vận chuyển (nhận từ trong ngày đến dưới 2 ngày sau khi gửi). Bạn chỉ cần chờ shipper giao hàng.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/lich-su-don-hang"
              className="flex-1 py-3 px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold text-center inline-flex items-center justify-center gap-2"
            >
              Xem lịch sử đơn hàng
              <ArrowRight size={16} weight="bold" />
            </Link>
            <a
              href={zaloUrl}
              target="_blank"
              rel="noreferrer"
              className="py-3 px-5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-sm font-bold text-[var(--ink)] text-center"
            >
              Hỗ trợ qua Zalo
            </a>
          </div>
        </div>
      </div>
    );
  }

  // PENDING QR PAYMENT VIEW
  if (activeOrder && activeOrder.is_locked === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[var(--border)] pb-4">
            <div>
              <p className="text-xs font-bold text-[var(--botanical)]">
                Bước cuối: Quét mã VietQR PayOS khóa cứng số tiền
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]">
                Đơn hàng {activeOrder.display_code}
              </h1>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--coral-soft)] text-[var(--accent)] text-xs font-bold">
              <Clock size={14} weight="bold" />
              Đang chờ xác nhận tự động
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5 flex flex-col items-center">
              {qrDataUrl ? (
                <div className="p-3 rounded-2xl bg-white border border-[var(--border)] shadow-sm">
                  <img
                    src={qrDataUrl}
                    alt={`Mã VietQR thanh toán đơn ${activeOrder.display_code}`}
                    className="w-52 h-52 object-contain"
                  />
                </div>
              ) : (
                <div className="w-52 h-52 rounded-2xl bg-[var(--surface-tint)] flex items-center justify-center">
                  <QrCode size={48} />
                </div>
              )}
              {checkoutUrl && paymentProvider === "payos" && (
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 text-xs font-bold text-[var(--botanical)] hover:underline"
                >
                  Mở cổng thanh toán PayOS trực tiếp
                </a>
              )}
            </div>

            <div className="sm:col-span-7 space-y-3 text-sm">
              <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[var(--ink-muted)]">Số tiền cần chuyển ngay</span>
                  <span className="font-mono-num text-lg font-extrabold text-[var(--accent)]">
                    {formatVnd(activeOrder.required_pay_vnd)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--ink-muted)]">Tổng giá trị đơn</span>
                  <span className="font-mono-num font-semibold">
                    {formatVnd(activeOrder.total_amount_vnd)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--ink-muted)]">Còn lại thanh toán COD</span>
                  <span className="font-mono-num font-semibold">
                    {formatVnd(activeOrder.cod_remaining_vnd)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--ink-muted)]">Nội dung chuyển khoản</span>
                  <span className="font-mono-num font-bold text-[var(--ink)]">
                    {activeOrder.display_code}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Hệ thống tự động kiểm tra giao dịch mỗi 3 giây. Ngay khi ngân hàng báo đủ tiền, màn hình này và Facebook Messenger (nếu đặt từ chat FB) sẽ lập tức báo thành công.
              </p>

              {paymentProvider === "demo" && process.env.NODE_ENV !== "production" && (
                <div className="rounded-xl border border-dashed border-[var(--botanical)] bg-[var(--botanical-soft)] p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Chế độ thử nghiệm Local (chưa điền khóa PayOS trong .env):
                  </p>
                  <button
                    type="button"
                    disabled={simulating}
                    onClick={handleLocalDemoConfirm}
                    className="w-full py-2.5 px-4 rounded-full bg-[var(--botanical)] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {simulating
                      ? "Đang giả lập Webhook PayOS..."
                      : "Giả lập thanh toán thành công (Test luồng Webhook)"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // MAIN CHECKOUT FORM
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Đặt Tôm Thẻ Khô Vĩnh Thuận
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Đang đăng nhập với <strong>{user.full_name}</strong> ({user.email}). Hàng mới có đơn mới làm trong 4-6 ngày (trừ mùa mưa), Freeship mọi đơn.
        </p>
      </div>

      <form
        onSubmit={handleCreateOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Product & Shipping Options */}
        <div className="lg:col-span-7 space-y-6">
          {/* Config card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[var(--ink)]">
              Chọn quy cách hộp 500g
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["natural", "savory"] as FlavorId[]).map((fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setFlavor(fid)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    flavor === fid
                      ? "border-[var(--botanical)] bg-[var(--botanical-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <span className="block text-sm font-bold text-[var(--ink)]">
                    {getFlavorLabel(fid)}
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)] mt-1">
                    {fid === "natural"
                      ? "Hoàn toàn không gia vị, giữ vị ngọt tự nhiên."
                      : "Có muối + chút bột ngọt làm dịu độ đắng chát của muối."}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["standard", "extra_dry"] as DrynessId[]).map((did) => (
                <button
                  key={did}
                  type="button"
                  onClick={() => setDryness(did)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    dryness === did
                      ? "border-[var(--botanical)] bg-[var(--botanical-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <span className="block text-sm font-bold text-[var(--ink)]">
                    {getDrynessLabel(did)}
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)] mt-1">
                    {did === "standard"
                      ? "Tươi dẻo tiêu chuẩn, biếu ngay hoặc để ngăn mát tủ lạnh."
                      : "Phơi khô hơn cho quà biếu Tết để lâu hơn (tôm sẽ cứng hơn)."}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--border)]">
              <div>
                <span className="block text-sm font-bold text-[var(--ink)]">
                  Số lượng hộp (tối thiểu 500g)
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--botanical)] font-semibold">
                  <Gift size={14} weight="duotone" />
                  Tặng kèm {quantity} gói ăn thử miễn phí đóng riêng
                </span>
              </div>
              <div className="inline-flex items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
                <button
                  type="button"
                  aria-label="Giảm"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--surface-tint)] cursor-pointer"
                >
                  <Minus size={14} weight="bold" />
                </button>
                <span className="font-mono-num w-8 text-center text-sm font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tăng"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--surface-tint)] cursor-pointer"
                >
                  <Plus size={14} weight="bold" />
                </button>
              </div>
            </div>
          </div>

          {/* Delivery & Recipient */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[var(--ink)]">
              Thông tin nhận hàng và vận chuyển (Freeship)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["cod_courier", "phuong_trang"] as ShippingMethodId[]).map(
                (sm) => (
                  <button
                    key={sm}
                    type="button"
                    onClick={() => setShippingMethod(sm)}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      shippingMethod === sm
                        ? "border-[var(--botanical)] bg-[var(--botanical-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink)]">
                      <Truck size={16} weight="duotone" className="text-[var(--botanical)]" />
                      {getShippingLabel(sm)}
                    </span>
                    <span className="block text-xs text-[var(--ink-muted)] mt-1">
                      Freeship - Nhận từ trong ngày đến dưới 2 ngày sau khi gửi.
                    </span>
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="ord-name" className="block text-xs font-bold text-[var(--ink)]">
                  Tên người nhận
                </label>
                <input
                  id="ord-name"
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ord-phone" className="block text-xs font-bold text-[var(--ink)]">
                  Số điện thoại nhận hàng (để shipper liên hệ)
                </label>
                <input
                  id="ord-phone"
                  type="tel"
                  required
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ord-addr" className="block text-xs font-bold text-[var(--ink)]">
                Địa chỉ giao hàng hoặc bến xe Phương Trang gần bạn
              </label>
              <textarea
                id="ord-addr"
                required
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ord-note" className="block text-xs font-bold text-[var(--ink)]">
                Ghi chú thêm (tùy chọn)
              </label>
              <input
                id="ord-note"
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Ví dụ: Giao giờ hành chính hoặc viết thiệp chúc Tết"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--botanical)]"
              />
            </div>
          </div>
        </div>

        {/* Right: Locked Payment Rule & Summary */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[var(--ink)]">
              Chọn mức thanh toán qua VietQR PayOS
            </h2>

            <div className="space-y-2.5">
              {totalAmount < 1000000 ? (
                <button
                  type="button"
                  onClick={() => setPaymentMode("DEPOSIT_100K")}
                  className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    plan.selectedMode === "DEPOSIT_100K"
                      ? "border-[var(--botanical)] bg-[var(--botanical-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-sm font-bold text-[var(--ink)]">
                      Cọc cố định 100.000 đ
                    </span>
                    <span className="font-mono-num text-sm font-extrabold text-[var(--accent)]">
                      100.000 đ
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Áp dụng cho đơn dưới 1 triệu. Phần còn lại{" "}
                    <strong className="font-mono-num text-[var(--ink)]">
                      {formatVnd(Math.max(0, totalAmount - 100000))}
                    </strong>{" "}
                    trả COD khi nhận hàng.
                  </p>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPaymentMode("DEPOSIT_50PCT")}
                  className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    plan.selectedMode === "DEPOSIT_50PCT"
                      ? "border-[var(--botanical)] bg-[var(--botanical-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-sm font-bold text-[var(--ink)]">
                      Cọc 50% tổng tiền hàng
                    </span>
                    <span className="font-mono-num text-sm font-extrabold text-[var(--accent)]">
                      {formatVnd(Math.ceil(totalAmount * 0.5))}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Đơn từ 1 triệu trở lên ràng buộc cọc 50%. Phần còn lại trả COD khi nhận hàng.
                  </p>
                </button>
              )}

              <button
                type="button"
                onClick={() => setPaymentMode("FULL_100")}
                className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  plan.selectedMode === "FULL_100"
                    ? "border-[var(--botanical)] bg-[var(--botanical-soft)]"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <div className="flex justify-between items-center gap-2">
                  <span className="text-sm font-bold text-[var(--ink)]">
                    Thanh toán 100% giá trị đơn
                  </span>
                  <span className="font-mono-num text-sm font-extrabold text-[var(--botanical)]">
                    {formatVnd(totalAmount)}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  0 đ thu hộ khi giao. Rất tiện khi gửi quà biếu trực tiếp cho người thân hoặc đối tác.
                </p>
              </button>
            </div>

            <div className="border-t border-[var(--border)] pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">
                  {quantity} hộp 500g ({edition.name})
                </span>
                <span className="font-mono-num font-semibold">
                  {formatVnd(totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Phí giao hàng</span>
                <span className="font-bold text-[var(--botanical)]">Freeship</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border)] text-base">
                <span className="font-bold text-[var(--ink)]">Quét QR ngay</span>
                <span className="font-mono-num font-extrabold text-[var(--accent)]">
                  {formatVnd(plan.requiredPayVnd)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[var(--ink-muted)]">
                <span>Thu hộ COD khi nhận hàng</span>
                <span className="font-mono-num font-semibold">
                  {formatVnd(plan.codRemainingVnd)}
                </span>
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-[var(--accent)] bg-[var(--coral-soft)] px-3 py-2 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
            >
              <ShieldCheck size={18} weight="duotone" />
              {submitting ? "Đang tạo mã VietQR PayOS..." : "Tạo mã VietQR thanh toán"}
            </button>

            <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
              Lưu ý: Sau khi hệ thống xác nhận đã nhận đủ tiền, đơn hàng sẽ được khóa cứng (không chỉnh sửa/xóa) để HTX tiến hành làm mẻ tôm mới trong 4-6 ngày (trừ mùa mưa).
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex items-center justify-between gap-3 text-xs">
            <span className="text-[var(--ink-muted)]">Cần tư vấn thêm trước khi đặt?</span>
            <div className="flex items-center gap-2">
              <a
                href={fbUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[var(--botanical)] hover:underline"
              >
                <ChatCircleDots size={14} weight="duotone" />
                Facebook
              </a>
              <span className="text-[var(--border)]">|</span>
              <a
                href={zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[var(--accent)] hover:underline"
              >
                Zalo
              </a>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-16 text-sm text-[var(--ink-muted)]">Đang tải trang đặt hàng...</div>}>
      <CheckoutInner />
    </Suspense>
  );
}
