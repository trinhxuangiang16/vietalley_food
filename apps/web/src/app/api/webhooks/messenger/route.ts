import { NextResponse } from "next/server";
import { getMessengerSession, saveMessengerSession } from "@/lib/db";
import { generateMessengerAiReply } from "@/lib/messenger-ai";
import { sendAdminSimpleEmail, sendTelegramAdminAlert } from "@/lib/notifications";

// Meta Webhook Verification (GET)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const expected = process.env.META_VERIFY_TOKEN || "vietalley-food-verify-token";

  if (mode === "subscribe" && token === expected && challenge) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

async function sendMetaReply(psid: string, text: string): Promise<void> {
  const pageToken = process.env.META_PAGE_ACCESS_TOKEN;
  if (!pageToken || pageToken === "your-fb-page-access-token") return;
  await fetch(
    `https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(pageToken)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: psid },
        messaging_type: "RESPONSE",
        message: { text },
      }),
    }
  );
}

// Meta Messenger Incoming Events (POST)
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      object?: string;
      entry?: Array<{
        messaging?: Array<{
          sender?: { id?: string };
          message?: { text?: string; is_echo?: boolean };
        }>;
      }>;
    };

    if (body.object !== "page" || !Array.isArray(body.entry)) {
      return NextResponse.json({ received: true });
    }

    for (const entry of body.entry) {
      for (const event of entry.messaging || []) {
        const psid = event.sender?.id;
        const text = event.message?.text?.trim();
        if (!psid || !text || event.message?.is_echo) continue;

        const session = await getMessengerSession(psid);
        if (session.handoff_to_human === 1) {
          // Human took over; do not let AI interrupt
          continue;
        }

        const aiResult = await generateMessengerAiReply(
          psid,
          text,
          session.messages_json
        );

        const nowIso = new Date().toISOString();
        session.messages_json.push(
          { role: "user", content: text, at: nowIso },
          { role: "assistant", content: aiResult.replyText, at: nowIso }
        );

        if (aiResult.shouldHandoff) {
          session.handoff_to_human = 1;
          session.handoff_reason = aiResult.handoffReason || "Cần người thật hỗ trợ";
          await Promise.all([
            sendTelegramAdminAlert(
              `[FB MESSENGER CẦN TƯ VẤN TRỰC TIẾP]\nPSID: ${psid}\nLý do: ${session.handoff_reason}\nTin nhắn khách: "${text}"\nVui lòng mở Meta Business Suite (Nhà bên ăn gì ta?) để hỗ trợ.`
            ),
            sendAdminSimpleEmail(
              `[FB MESSENGER CẦN HỖ TRỢ] Khách cần tư vấn trực tiếp`,
              [
                `<strong>PSID:</strong> ${psid}`,
                `<strong>Lý do:</strong> ${session.handoff_reason}`,
                `<strong>Tin nhắn khách:</strong> "${text}"`,
                `Vui lòng mở Meta Business Suite (Fanpage Nhà bên ăn gì ta?) để hỗ trợ khách.`,
              ]
            ),
          ]);
        }

        await saveMessengerSession(session);
        await sendMetaReply(psid, aiResult.replyText);
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (err) {
    console.error("Messenger webhook error:", err);
    return NextResponse.json({ status: "error" }, { status: 200 });
  }
}
