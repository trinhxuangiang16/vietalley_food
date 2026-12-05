import { brandTruth, formatVnd, getSiteUrl, productsCatalog } from "./catalog";
import { signFbPsid } from "./auth";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  at: string;
}

export interface MessengerReplyResult {
  replyText: string;
  shouldHandoff: boolean;
  handoffReason?: string;
  checkoutLink?: string;
}

const HANDOFF_KEYWORDS = [
  "gặp nhân viên",
  "gặp chủ shop",
  "người thật",
  "khiếu nại",
  "hoàn tiền",
  "đổi địa chỉ",
  "công ty",
  "doanh nghiệp",
  "công đoàn",
  "hóa đơn",
  "số lượng lớn",
];

function buildTruthSystemPrompt(checkoutBaseUrl: string, zaloUrl: string): string {
  const naturalPrice = formatVnd(productsCatalog.editions[0].price_vnd);
  const savoryPrice = formatVnd(productsCatalog.editions[1].price_vnd);
  const tetPrice = formatVnd(productsCatalog.editions[2].price_vnd);

  return [
    `Bạn là trợ lý tư vấn bán hàng trung thực của kênh "${brandTruth.brand.social_channel_name}" thuộc "${brandTruth.brand.web_display_name}".`,
    `QUY TẮC SỰ THẬT TUYỆT ĐỐI (KHÔNG ĐƯỢC BỊA ĐẶT):`,
    `- Sản phẩm: Tôm thẻ khô vùng Vĩnh Thuận, Kiên Giang. TUYỆT ĐỐI KHÔNG nhắc từ "Cà Mau", "Đất Mũi", "tôm đất".`,
    `- Quy cách: Chỉ bán từ 500g trở lên (hộp quà đẹp 500g). Mỗi đơn tặng kèm 1 gói dùng thử miễn phí vài con đóng riêng bên ngoài để khách nếm thử trước khi tặng mà không cần mở hộp quà chính.`,
    `- 2 dòng vị: (1) Vị Tự Nhiên (không gia vị): ${naturalPrice}/hộp 500g; (2) Vị Muối - Bột Ngọt (có muối + chút bột ngọt giảm độ đắng chát của muối): ${savoryPrice}/hộp 500g; (3) Hộp Quà Tết Phơi Khô Kỹ: ${tetPrice}/hộp 500g.`,
    `- Quy trình: Hàng tươi mới không chất bảo quản, có đơn mới làm, đóng gói và gửi hàng trong 4-6 ngày (trừ mùa mưa).`,
    `- Bảo quản: Dùng ngay, tặng ngay hoặc để ngăn mát tủ lạnh. Khách mua tặng Tết có thể yêu cầu phơi khô hơn một chút để để lâu hơn, nhưng nói thẳng là tôm sẽ cứng hơn.`,
    `- Giao hàng: Freeship mọi đơn. Khách chọn Ship COD tận nơi hoặc giao hàng Phương Trang (nhận từ trong ngày đến dưới 2 ngày sau khi gửi).`,
    `- Thanh toán trên web (bắt buộc đăng nhập/đăng ký bằng email, mật khẩu, tên thật, địa chỉ): Đơn dưới 1 triệu chọn cọc 100.000đ (+ COD) hoặc thanh toán 100%; đơn từ 1 triệu trở lên chọn cọc 50% (+ COD) hoặc thanh toán 100%. Đơn đã thanh toán sẽ được khóa để đảm bảo chính xác.`,
    `- KHÔNG bịa đặt chứng nhận OCOP, hóa đơn đỏ VAT, không dùng từ khẳng định tuyệt đối như "ngon nhất", "số 1", "chữa bệnh". Không dùng dấu gạch ngang dài (—).`,
    `- CHỐT ĐƠN: Khi khách đồng ý đặt hàng, hãy gửi đúng link đặt hàng sau (đã điền sẵn mã liên kết FB để web báo thanh toán thành công lại vào Messenger): ${checkoutBaseUrl}`,
    `- TƯ VẤN SÂU: Nếu khách hỏi ngoài thông tin trên, mời khách nhắn thêm tại Zalo ${zaloUrl} hoặc chờ chủ shop vào hỗ trợ.`,
    `- Trả lời ngắn gọn, thân thiện, rõ ràng dưới 120 từ tiếng Việt.`,
  ].join("\n");
}

function detectCheckoutParams(message: string): {
  qty: number;
  flavor: "natural" | "savory";
  dry: "standard" | "extra_dry";
} {
  const lower = message.toLowerCase();
  const qtyMatch = lower.match(/(\d+)\s*(hộp|hop|gói|kg)/);
  let qty = 1;
  if (qtyMatch) {
    const rawNum = Number(qtyMatch[1]);
    qty = qtyMatch[2] === "kg" ? Math.max(1, rawNum * 2) : Math.max(1, rawNum);
  }
  const flavor =
    lower.includes("muối") || lower.includes("đậm đà") || lower.includes("bột ngọt")
      ? "savory"
      : "natural";
  const dry =
    lower.includes("phơi khô") || lower.includes("tết") || lower.includes("cứng")
      ? "extra_dry"
      : "standard";
  return { qty: Math.min(qty, 50), flavor, dry };
}

export async function generateMessengerAiReply(
  fbPsid: string,
  userMessage: string,
  history: ChatTurn[]
): Promise<MessengerReplyResult> {
  const lower = userMessage.toLowerCase();
  const zaloUrl = process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0847557925";
  const fbUrl =
    process.env.NEXT_PUBLIC_FB_PAGE_URL || "https://m.me/nhabenangita";

  const matchedHandoff = HANDOFF_KEYWORDS.find((kw) => lower.includes(kw));
  if (matchedHandoff) {
    return {
      shouldHandoff: true,
      handoffReason: `Khách nhắn từ khóa cần tư vấn trực tiếp: "${matchedHandoff}"`,
      replyText: `Cảm ơn bạn đã nhắn cho Nhà bên ăn gì ta? (VietAlley Food - HTX Sinh Kế Vĩnh Thuận). Yêu cầu này mình xin chuyển ngay cho chủ shop trực tiếp hỗ trợ bạn kỹ hơn nhé. Bạn có thể đợi vài phút ngay tại Facebook này hoặc nhắn nhanh qua Zalo: ${zaloUrl}`,
    };
  }

  const parsed = detectCheckoutParams(userMessage);
  const signedRef = signFbPsid(fbPsid);
  const checkoutLink = `${getSiteUrl()}/dat-hang?qty=${parsed.qty}&flavor=${parsed.flavor}&dry=${parsed.dry}&ref=${encodeURIComponent(signedRef)}&src=fb_ai`;
  const systemPrompt = buildTruthSystemPrompt(checkoutLink, zaloUrl);

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && geminiKey !== "your-google-ai-studio-free-api-key") {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
      const contents = [
        ...history.slice(-8).map((turn) => ({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: turn.content }],
        })),
        { role: "user", parts: [{ text: userMessage }] },
      ];

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.35,
              maxOutputTokens: 320,
            },
          }),
        }
      );

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            replyText: text.replace(/—/g, "-"),
            shouldHandoff: false,
            checkoutLink,
          };
        }
      }
    } catch {
      // Fall through to Groq or static fallback
    }
  }

  // Groq Free Tier (supports single GROQ_API_KEY or comma-separated GROQ_API_KEYS rotation)
  const groqKeys = [
    ...(process.env.GROQ_API_KEYS || "").split(","),
    process.env.GROQ_API_KEY || "",
  ]
    .map((k) => k.trim())
    .filter((k) => k && k !== "optional-groq-free-fallback-key" && k.startsWith("gsk_"));

  const groqModels = [
    process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ];

  for (const groqKey of groqKeys) {
    for (const groqModel of groqModels) {
      try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: groqModel,
            temperature: 0.35,
            max_tokens: 320,
            messages: [
              { role: "system", content: systemPrompt },
              ...history.slice(-6).map((t) => ({ role: t.role, content: t.content })),
              { role: "user", content: userMessage },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) {
            return {
              replyText: text.replace(/—/g, "-"),
              shouldHandoff: false,
              checkoutLink,
            };
          }
        }
        // On rate limit (429), immediately try next key
        if (res.status === 429) break;
      } catch {
        // Try next model/key
      }
    }
  }

  // Fallback 2: Always-on truth-locked template response (zero downtime)
  return {
    shouldHandoff: false,
    checkoutLink,
    replyText: [
      `Chào bạn, đây là tư vấn tự động từ Nhà bên ăn gì ta? (VietAlley Food - nguồn tôm thẻ từ HTX Sinh Kế Vĩnh Thuận, Kiên Giang).`,
      `Hộp quà 500g luôn tặng kèm gói dùng thử miễn phí đóng riêng, Freeship mọi đơn qua Ship COD hoặc Phương Trang (nhận trong ngày đến dưới 2 ngày sau khi gửi). Có đơn HTX mới làm trong 4-6 ngày (trừ mùa mưa), có 2 vị: Tự nhiên (không gia vị) và Muối - bột ngọt (dịu vị).`,
      `Đặt hàng ngay tại đây: ${checkoutLink}`,
      `Hoặc nhắn tư vấn trực tiếp qua Zalo ${zaloUrl} / Facebook ${fbUrl}.`,
    ].join("\n"),
  };
}
