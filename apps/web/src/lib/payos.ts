import crypto from "crypto";
import QRCode from "qrcode";
import { getSiteUrl } from "./catalog";

export interface CreatePaymentLinkInput {
  orderCode: number;
  amountVnd: number;
  description: string; // PayOS max 25 chars for standard bank transfer
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerAddress: string;
  itemName: string;
  quantity: number;
}

export interface PaymentLinkResult {
  provider: "payos" | "demo";
  checkoutUrl: string;
  qrCodeRaw: string;
  qrDataUrl: string;
  paymentLinkId: string;
}

export function isPayOSConfigured(): boolean {
  return Boolean(
    process.env.PAYOS_CLIENT_ID &&
      process.env.PAYOS_API_KEY &&
      process.env.PAYOS_CHECKSUM_KEY &&
      process.env.PAYOS_CLIENT_ID !== "your-payos-client-id"
  );
}

function buildCanonicalString(data: Record<string, unknown>): string {
  return Object.keys(data)
    .sort()
    .map((key) => {
      const value = data[key];
      if (value === null || value === undefined) return `${key}=`;
      if (typeof value === "object") return `${key}=${JSON.stringify(value)}`;
      return `${key}=${String(value)}`;
    })
    .join("&");
}

function computeHmacSha256(dataString: string, checksumKey: string): string {
  return crypto
    .createHmac("sha256", checksumKey)
    .update(dataString)
    .digest("hex");
}

export function verifyPayOSWebhookSignature(
  data: Record<string, unknown>,
  signature: string
): boolean {
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY;
  if (!checksumKey || !signature) return false;
  const canonical = buildCanonicalString(data);
  const expected = computeHmacSha256(canonical, checksumKey);
  if (expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function createLockedPaymentLink(
  input: CreatePaymentLinkInput
): Promise<PaymentLinkResult> {
  const siteUrl = getSiteUrl();
  const returnUrl = `${siteUrl}/dat-hang?orderCode=${input.orderCode}&paid=1`;
  const cancelUrl = `${siteUrl}/dat-hang?orderCode=${input.orderCode}&cancelled=1`;
  const shortDesc = input.description.slice(0, 25);

  if (isPayOSConfigured()) {
    const signFields = {
      amount: input.amountVnd,
      cancelUrl,
      description: shortDesc,
      orderCode: input.orderCode,
      returnUrl,
    };
    const signature = computeHmacSha256(
      buildCanonicalString(signFields),
      process.env.PAYOS_CHECKSUM_KEY!
    );

    const response = await fetch(
      "https://api-merchant.payos.vn/v2/payment-requests",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": process.env.PAYOS_CLIENT_ID!,
          "x-api-key": process.env.PAYOS_API_KEY!,
        },
        body: JSON.stringify({
          ...signFields,
          buyerName: input.buyerName,
          buyerEmail: input.buyerEmail,
          buyerPhone: input.buyerPhone,
          buyerAddress: input.buyerAddress,
          items: [
            {
              name: input.itemName,
              quantity: input.quantity,
              price: input.amountVnd,
            },
          ],
          signature,
        }),
      }
    );

    const payload = (await response.json()) as {
      code?: string;
      desc?: string;
      data?: {
        checkoutUrl: string;
        qrCode: string;
        paymentLinkId: string;
      };
    };

    if (response.ok && payload.code === "00" && payload.data) {
      const qrDataUrl = await QRCode.toDataURL(payload.data.qrCode, {
        width: 320,
        margin: 2,
        color: { dark: "#0D2B22", light: "#FFFFFF" },
      });
      return {
        provider: "payos",
        checkoutUrl: payload.data.checkoutUrl,
        qrCodeRaw: payload.data.qrCode,
        qrDataUrl,
        paymentLinkId: payload.data.paymentLinkId,
      };
    }
    throw new Error(payload.desc || "PayOS payment creation failed");
  }

  // Clean local preview QR when PayOS credentials are not yet configured
  const demoPayload = `VIETALLEY_DEMO_PAYOS|ORDER:${input.orderCode}|AMOUNT:${input.amountVnd}|DESC:${shortDesc}`;
  const qrDataUrl = await QRCode.toDataURL(demoPayload, {
    width: 320,
    margin: 2,
    color: { dark: "#0D2B22", light: "#FFFFFF" },
  });
  return {
    provider: "demo",
    checkoutUrl: returnUrl,
    qrCodeRaw: demoPayload,
    qrDataUrl,
    paymentLinkId: `demo_${input.orderCode}`,
  };
}
