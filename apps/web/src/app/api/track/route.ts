import { NextResponse } from "next/server";
import { recordUtmClick } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      utm_source?: string;
      utm_campaign?: string;
      utm_content?: string;
      landing_path?: string;
    };
    if (body.utm_source) {
      await recordUtmClick({
        utm_source: body.utm_source,
        utm_campaign: body.utm_campaign,
        utm_content: body.utm_content,
        landing_path: body.landing_path,
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
