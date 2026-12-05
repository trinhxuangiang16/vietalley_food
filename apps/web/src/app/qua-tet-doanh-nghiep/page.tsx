"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle, Gift, ShieldCheck } from "@phosphor-icons/react";

export default function CorporateTetPage() {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [estimatedBoxes, setEstimatedBoxes] = useState(20);
  const [targetDate, setTargetDate] = useState("");
  const [flavorPref, setFlavorPref] = useState("Hỗn hợp 2 vị (Tự nhiên và Muối dịu)");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittedId, setSubmittedId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/b2b-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: companyName,
          contact_name: contactName,
          phone,
          email,
          estimated_boxes: estimatedBoxes,
          target_delivery_date: targetDate || undefined,
          flavor_preference: flavorPref,
          note,
        }),
      });
      const data = (await res.json()) as { id?: number; error?: string };
      if (!res.ok) {
        setError(data.error || "Không thể gửi yêu cầu.");
        return;
      }
      setSubmittedId(data.id || 1);
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 space-y-5">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[var(--botanical)]">
          <Gift size={16} weight="duotone" />
          Pre-order Quà Tết Doanh nghiệp
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] leading-tight">
          Đặt lịch làm mẻ tôm thẻ mới đúng ngày trao quà
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Vì sản phẩm tôm thẻ của HTX Sinh Kế Vĩnh Thuận (Kiên Giang) hoàn toàn không chất bảo quản nên HTX không bán sỉ gửi kho lâu ngày. Thay vào đó, công ty và công đoàn đặt lịch trước để HTX làm mẻ tôm mới tinh đúng hẹn, kèm gói mẫu ăn thử trước khi chốt lô lớn.
        </p>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 space-y-3 text-sm text-[var(--ink-muted)]">
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={18} weight="duotone" className="text-[var(--botanical)] shrink-0 mt-0.5" />
            <span>Mỗi hộp quà 500g đều kèm gói dùng thử miễn phí đóng riêng.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={18} weight="duotone" className="text-[var(--botanical)] shrink-0 mt-0.5" />
            <span>Tùy chọn phơi khô kỹ hơn cho nhân sự mang về quê xa dịp Tết (lưu ý tôm cứng hơn nhẹ).</span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={18} weight="duotone" className="text-[var(--botanical)] shrink-0 mt-0.5" />
            <span>Freeship toàn quốc qua Ship COD hoặc Phương Trang (nhận trong ngày đến dưới 2 ngày sau khi gửi).</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7">
        {submittedId ? (
          <div className="rounded-2xl border-2 border-[var(--botanical)] bg-[var(--surface-elevated)] p-8 space-y-4">
            <CheckCircle size={36} weight="fill" className="text-[var(--botanical)]" />
            <h2 className="text-xl font-extrabold text-[var(--ink)]">
              Đã tiếp nhận yêu cầu Pre-order #{submittedId}
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Thông tin đặt lịch của đơn vị <strong>{companyName}</strong> đã được gửi trực tiếp tới đại diện VietAlley Food. Chúng tôi sẽ liên hệ lại qua số {phone} để trao đổi lịch gửi mẫu test khẩu vị và lịch làm mẻ mới.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-4"
          >
            <h2 className="text-lg font-bold text-[var(--ink)]">
              Đăng ký nhận mẫu thử và lịch làm mẻ Tết
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="b2b-company" className="block text-xs font-bold text-[var(--ink)]">
                  Tên công ty / Công đoàn / Tổ chức
                </label>
                <input
                  id="b2b-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Công ty TNHH..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="b2b-contact" className="block text-xs font-bold text-[var(--ink)]">
                  Người liên hệ
                </label>
                <input
                  id="b2b-contact"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Anh/Chị..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="b2b-phone" className="block text-xs font-bold text-[var(--ink)]">
                  Số điện thoại / Zalo
                </label>
                <input
                  id="b2b-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="b2b-email" className="block text-xs font-bold text-[var(--ink)]">
                  Email nhận báo giá (tùy chọn)
                </label>
                <input
                  id="b2b-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hr@congty.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="b2b-boxes" className="block text-xs font-bold text-[var(--ink)]">
                  Số hộp 500g dự kiến
                </label>
                <input
                  id="b2b-boxes"
                  type="number"
                  min={5}
                  required
                  value={estimatedBoxes}
                  onChange={(e) => setEstimatedBoxes(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-mono-num text-[var(--ink)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="b2b-date" className="block text-xs font-bold text-[var(--ink)]">
                  Ngày dự kiến nhận quà
                </label>
                <input
                  id="b2b-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="b2b-flavor" className="block text-xs font-bold text-[var(--ink)]">
                Lựa chọn hương vị & độ khô
              </label>
              <input
                id="b2b-flavor"
                type="text"
                value={flavorPref}
                onChange={(e) => setFlavorPref(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="b2b-note" className="block text-xs font-bold text-[var(--ink)]">
                Ghi chú thêm
              </label>
              <textarea
                id="b2b-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ví dụ: Cần gửi 1 hộp mẫu test vị trước tuần sau"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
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
              className="w-full py-3.5 px-6 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? "Đang gửi yêu cầu..." : "Gửi yêu cầu đặt lịch Quà Tết"}
              <ArrowRight size={16} weight="bold" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
