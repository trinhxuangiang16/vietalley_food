#!/usr/bin/env python3
"""
Syncs a strictly LINTER-PASSED batch from your PC to Azure MySQL (`vietalley_food`)
with status = PENDING_APPROVAL, then notifies Telegram so you can approve with 1 tap.
"""

from __future__ import annotations

import json
import os
import secrets
import sys
from pathlib import Path

from dotenv import load_dotenv
import pymysql
import requests

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "automation"))
from content_linter import lint_batch  # noqa: E402


def get_conn():
    return pymysql.connect(
        host=os.environ["MYSQL_HOST"],
        port=int(os.environ.get("MYSQL_PORT", "3306")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ.get("MYSQL_DATABASE", "vietalley_food"),
        ssl={"ssl": {}} if os.environ.get("MYSQL_SSL", "true") != "false" else None,
        charset="utf8mb4",
        autocommit=False,
    )


def send_telegram_approval_prompt(batch_code: str, post_count: int, b2b_count: int, summary: str) -> None:
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    chat_id = os.environ.get("TELEGRAM_ADMIN_CHAT_ID")
    if not token or not chat_id:
        print("Bo qua gui Telegram (chua cau hinh TELEGRAM_BOT_TOKEN / TELEGRAM_ADMIN_CHAT_ID).")
        return

    text = (
        f"[CHO DUYET LO MOI] {batch_code}\n"
        f"- So bai B2C (3 khung gio vang): {post_count}\n"
        f"- So lead B2B Pre-order Qua Tet: {b2b_count}\n"
        f"- Kiem duyet cung (Linter): DAT 100%\n"
        f"- Tom tat: {summary}\n\n"
        f"Bam nut ben duoi hoac nhan `/approve {batch_code}` de kich hoat lich chay tu dong."
    )
    requests.post(
        f"https://api.telegram.org/bot{token}/sendMessage",
        json={
            "chat_id": chat_id,
            "text": text,
            "reply_markup": {
                "inline_keyboard": [
                    [
                        {"text": "Duyet lo nay", "callback_data": f"approve:{batch_code}"},
                        {"text": "Tu choi", "callback_data": f"reject:{batch_code}"},
                    ]
                ]
            },
        },
        timeout=15,
    )


def main() -> int:
    load_dotenv(ROOT / ".env")
    if len(sys.argv) < 2:
        print("Usage: python automation/sync_to_db.py <path_to_batch.json>")
        return 2

    batch_path = Path(sys.argv[1]).resolve()
    errors = lint_batch(batch_path)
    if errors:
        print("BLOCKED: Batch chua dat content_linter.py. Sua loi truoc khi day len Azure:")
        for err in errors:
            print(f"  - {err}")
        return 1

    data = json.loads(batch_path.read_text(encoding="utf-8"))
    batch_code = data["batch_code"]
    summary = data.get("summary_text", "")
    posts = data.get("posts", [])
    leads = data.get("b2b_leads", [])

    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO content_batches (batch_code, brand_channel, status, linter_passed, summary_text)
                VALUES (%s, %s, 'PENDING_APPROVAL', 1, %s)
                ON DUPLICATE KEY UPDATE summary_text = VALUES(summary_text), linter_passed = 1
                """,
                (batch_code, data.get("brand_channel", "food_vn"), summary),
            )
            cur.execute("SELECT id FROM content_batches WHERE batch_code = %s", (batch_code,))
            batch_id = cur.fetchone()[0]

            for p in posts:
                cur.execute(
                    """
                    INSERT INTO content_posts (
                      batch_id, channel, delivery_mode, audience_segment, format_type,
                      scheduled_at, title, body_text, first_comment_text, media_url,
                      target_group_urls, utm_campaign, status
                    ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'QUEUED')
                    """,
                    (
                        batch_id,
                        p["channel"],
                        p["delivery_mode"],
                        p["audience_segment"],
                        p["format_type"],
                        p["scheduled_at"],
                        p.get("title"),
                        p["body_text"],
                        p.get("first_comment_text"),
                        p.get("media_url"),
                        json.dumps(p.get("target_group_urls") or [], ensure_ascii=False),
                        p.get("utm_campaign"),
                    ),
                )

            inserted_b2b = 0
            for lead in leads:
                email = (lead.get("public_email") or "").strip().lower()
                if email:
                    cur.execute(
                        "SELECT 1 FROM email_suppression_list WHERE email = %s LIMIT 1",
                        (email,),
                    )
                    if cur.fetchone():
                        print(f"Bo qua {email} (nam trong danh sach chan ND 91/2020).")
                        continue

                unsub_token = secrets.token_hex(16)
                cur.execute(
                    """
                    INSERT INTO b2b_leads (
                      batch_id, company_name, segment, province_city, public_email,
                      public_zalo_phone, source_url, personalized_subject,
                      personalized_email_body, personalized_zalo_message,
                      email_status, zalo_status, unsubscribe_token
                    ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'QUEUED','PENDING',%s)
                    """,
                    (
                        batch_id,
                        lead["company_name"],
                        lead.get("segment", "corporate_hr"),
                        lead.get("province_city"),
                        email or None,
                        lead.get("public_zalo_phone"),
                        lead.get("source_url"),
                        lead.get("personalized_subject"),
                        lead.get("personalized_email_body"),
                        lead.get("personalized_zalo_message"),
                        unsub_token,
                    ),
                )
                inserted_b2b += 1

        conn.commit()
    finally:
        conn.close()

    send_telegram_approval_prompt(batch_code, len(posts), inserted_b2b, summary)
    print(f"SYNCED {batch_code}: {len(posts)} posts, {inserted_b2b} B2B leads (PENDING_APPROVAL).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
