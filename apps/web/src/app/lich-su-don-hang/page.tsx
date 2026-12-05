"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChatCircleDots,
  CheckCircle,
  Clock,
  Lock,
  Package,
  Truck,
} from "@phosphor-icons/react";
import {
  DrynessId,
  FlavorId,
  formatVnd,
  getDrynessLabel,
  getFlavorLabel,
  getShippingLabel,
  ShippingMethodId,
} from "@/lib/catalog";

interface HistoryOrder {
  id: number;
  order_code: number;
  display_code: string;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  shipping_method: ShippingMethodId;
  flavor_id: FlavorId;
  dryness_id: DrynessId;
  quantity: number;
  total_amount_vnd: number;
  required_pay_vnd: number;
  paid_amount_vnd: number;
  cod_remaining_vnd: number;
  payment_status: string;
  fulfillment_status: string;
  is_locked: number;
  latest_tx_ref?: string | null;
  paid_at?: string | null;
  created_at: string;
}

const FULFILLMENT_LABELS: Record<string, string> = {
  AWAITING_PAYMENT: "Chờ ghi nhận thanh toán",
  MAKING_BATCH: "Đã nhận tiền - HTX đang làm mẻ mới (4-6 ngày)",
  HANDED_TO_CARRIER: "Đã bàn giao vận chuyển (nhận < 2 ngày)",
  DELIVERED: "Đã giao thành công",
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<HistoryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);

  const fbUrl =
    process.env.NEXT_PUBLIC_FB_PAGE_URL || "https://m.me/nhabenangita";
  const zaloUrl = process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0847557925";

  useEffect(() => {
    fetch("/api/orders")
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        const data = (await res.json()) as { orders?: HistoryOrder[] };
        setOrders(data.orders || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 space-y-4">
        <div className="h-8 w-56 rounded-xl bg-[var(--surface-tint)] animate-pulse" />
        <div className="h-40 rounded-2xl bg-[var(--surface-tint)] animate-pulse" />
      </div>
    );
  }

  if (unauth) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--botanical-soft)] text-[var(--botanical)] flex items-center justify-center">
          <Lock size={24} weight="duotone" />
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--ink)]">
          Đăng nhập để xem lịch sử đơn hàng
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Lịch sử thanh toán và tiến độ làm mẻ tôm mới của bạn được lưu riêng theo tài khoản.
        </p>
        <Link
          href="/dang-nhap?next=/lich-su-don-hang"
          className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[var(--accent)] text-white text-sm font-bold"
        >
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">
            Lịch sử đơn hàng
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Đơn hàng đã thanh toán được khóa tự động (chỉ xem, không chỉnh sửa hoặc xóa) để đối soát giao dịch chính xác.
          </p>
        </div>
        <Link
          href="/dat-hang"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-bold whitespace-nowrap self-start"
        >
          Đặt thêm hộp 500g
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-10 text-center space-y-4">
          <Package size={36} weight="duotone" className="mx-auto text-[var(--botanical)]" />
          <h2 className="text-lg font-bold text-[var(--ink)]">
            Bạn chưa có đơn hàng nào
          </h2>
          <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
            Khám phá hộp quà tôm thẻ 500g Vĩnh Thuận kèm gói ăn thử miễn phí đóng riêng và Freeship mọi đơn.
          </p>
          <Link
            href="/dat-hang"
            className="inline-flex px-6 py-3 rounded-full bg-[var(--accent)] text-white text-sm font-bold"
          >
            Đặt hộp 500g ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((ord) => {
            const isPaid = ord.is_locked === 1;
            return (
              <article
                key={ord.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono-num text-base font-extrabold text-[var(--ink)]">
                      {ord.display_code}
                    </span>
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--botanical-soft)] text-[var(--botanical)] text-xs font-bold">
                        <CheckCircle size={14} weight="fill" />
                        Đã ghi nhận thanh toán
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--coral-soft)] text-[var(--accent)] text-xs font-bold">
                        <Clock size={14} weight="bold" />
                        Chờ thanh toán
                      </span>
                    )}
                    {isPaid && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-muted)]">
                        <Lock size={13} weight="bold" />
                        Đã khóa bảo mật
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {new Date(ord.created_at).toLocaleString("vi-VN")}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-sm">
                  <div className="md:col-span-7 space-y-1.5">
                    <p className="font-bold text-[var(--ink)]">
                      {ord.quantity} hộp 500g ({getFlavorLabel(ord.flavor_id)} /{" "}
                      {getDrynessLabel(ord.dryness_id)}) + {ord.quantity} gói ăn thử miễn phí
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Người nhận: {ord.recipient_name} ({ord.recipient_phone}) - {ord.shipping_address}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--botanical)]">
                      <Truck size={15} weight="duotone" />
                      {getShippingLabel(ord.shipping_method)} (Freeship) -{" "}
                      {FULFILLMENT_LABELS[ord.fulfillment_status] || ord.fulfillment_status}
                    </p>
                    {ord.latest_tx_ref && (
                      <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                        Mã giao dịch: {ord.latest_tx_ref}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-5 md:text-right space-y-1">
                    <p className="text-xs text-[var(--ink-muted)]">
                      Tổng đơn:{" "}
                      <span className="font-mono-num font-bold text-[var(--ink)]">
                        {formatVnd(ord.total_amount_vnd)}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Đã thanh toán:{" "}
                      <span className="font-mono-num font-bold text-[var(--botanical)]">
                        {formatVnd(ord.paid_amount_vnd)}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      COD còn lại khi nhận:{" "}
                      <span className="font-mono-num font-bold text-[var(--accent)]">
                        {formatVnd(ord.cod_remaining_vnd)}
                      </span>
                    </p>
                    {!isPaid && (
                      <div className="pt-2">
                        <Link
                          href={`/dat-hang?orderCode=${ord.order_code}`}
                          className="inline-flex px-4 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold"
                        >
                          Mở lại mã VietQR
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                {isPaid && (
                  <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span>
                      Từ bước này bạn chỉ cần chờ HTX hoàn tất mẻ tôm (4-6 ngày, trừ mùa mưa) và shipper giao hàng.
                    </span>
                    <div className="flex items-center gap-3">
                      <a
                        href={fbUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[var(--botanical)] hover:underline"
                      >
                        <ChatCircleDots size={14} weight="duotone" />
                        Hỗ trợ Facebook
                      </a>
                      <a
                        href={zaloUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-[var(--accent)] hover:underline"
                      >
                        Hỗ trợ Zalo
                      </a>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
