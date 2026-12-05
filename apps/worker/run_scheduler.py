#!/usr/bin/env python3
"""
Cron-invoked scheduler for Azure VPS (Ubuntu 22.04, 1GB RAM).
Runs quickly and exits so idle RAM footprint is 0 MB, protecting your 2 existing projects.

Modes:
  python apps/worker/run_scheduler.py --mode social     # Auto-post approved posts & send Telegram 1-tap packs
  python apps/worker/run_scheduler.py --mode b2b_email  # Send up to 5 compliant B2B emails per run (20-30/day)
  python apps/worker/run_scheduler.py --mode b2b_zalo   # Send 5 personalized Zalo 1-tap outreach cards to Telegram
"""

from __future__ import annotations

import argparse
import json
import os
from urllib.parse import quote

import requests

from db_client import get_mysql_connection, send_telegram


def publish_facebook_page(post: dict) -> str:
    page_id = os.environ.get("META_PAGE_ID")
    token = os.environ.get("META_PAGE_ACCESS_TOKEN")
    if not page_id or not token or token == "your-fb-page-access-token":
        raise RuntimeError("Thieu META_PAGE_ID hoac META_PAGE_ACCESS_TOKEN")

    media_url = post.get("media_url")
    if media_url and media_url.lower().endswith((".jpg", ".jpeg", ".png")):
        res = requests.post(
            f"https://graph.facebook.com/v21.0/{page_id}/photos",
            data={
                "url": media_url,
                "caption": post["body_text"],
                "access_token": token,
            },
            timeout=25,
        )
    else:
        res = requests.post(
            f"https://graph.facebook.com/v21.0/{page_id}/feed",
            data={
                "message": post["body_text"],
                "access_token": token,
            },
            timeout=25,
        )
    res.raise_for_status()
    payload = res.json()
    post_id = payload.get("post_id") or payload.get("id")

    # Auto-post first comment containing UTM checkout link to keep organic reach clean
    first_comment = (post.get("first_comment_text") or "").strip()
    if post_id and first_comment:
        requests.post(
            f"https://graph.facebook.com/v21.0/{post_id}/comments",
            data={"message": first_comment, "access_token": token},
            timeout=15,
        )
    return str(post_id)


def publish_threads(post: dict) -> str:
    token = os.environ.get("THREADS_ACCESS_TOKEN")
    if not token:
        raise RuntimeError("Chua cau hinh THREADS_ACCESS_TOKEN")
    create = requests.post(
        "https://graph.threads.net/v1.0/me/threads",
        params={"media_type": "TEXT", "text": post["body_text"], "access_token": token},
        timeout=20,
    )
    create.raise_for_status()
    creation_id = create.json()["id"]
    pub = requests.post(
        "https://graph.threads.net/v1.0/me/threads_publish",
        params={"creation_id": creation_id, "access_token": token},
        timeout=20,
    )
    pub.raise_for_status()
    return str(pub.json().get("id", creation_id))


def dispatch_telegram_mobile_pack(post: dict) -> None:
    channel = post["channel"]
    header_map = {
        "tiktok_mobile": "GOI DANG TIKTOK (Nha ben an gi ta? - Gan gio hang)",
        "fb_group_mobile": "GOI DANG GROUP FB (Copy dan - 0 link trong than bai)",
        "zalo_mobile": "GOI DANG ZALO NHOM / NHAT KY",
        "story_mobile": "GOI DANG STORY 3 KHUNG",
    }
    header = header_map.get(channel, f"GOI DANG {channel.upper()}")
    lines = [
        f"[{header}]",
        f"Tieu de: {post.get('title') or ''}",
        "",
        post["body_text"],
    ]
    if post.get("media_url"):
        lines.append(f"\nAnh/Video: {post['media_url']}")

    buttons: list[list[dict]] = []
    group_urls = post.get("target_group_urls")
    if isinstance(group_urls, str):
        group_urls = json.loads(group_urls)
    if isinstance(group_urls, list):
        for idx, url in enumerate(group_urls[:4], start=1):
            buttons.append([{"text": f"Mo Group #{idx}", "url": url}])

    if channel == "tiktok_mobile":
        tiktok_url = os.environ.get(
            "NEXT_PUBLIC_TIKTOK_SHOP_URL", "https://www.tiktok.com/@nhabenangita"
        )
        buttons.append([{"text": "Mo kenh TikTok Nha ben an gi ta?", "url": tiktok_url}])

    send_telegram(
        "\n".join(lines),
        reply_markup={"inline_keyboard": buttons} if buttons else None,
    )


def run_social_mode() -> None:
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cur:
            # STRICT: Only dispatch posts whose batch has been APPROVED by owner on Telegram
            cur.execute(
                """
                SELECT p.*
                FROM content_posts p
                INNER JOIN content_batches b ON b.id = p.batch_id
                WHERE b.status = 'APPROVED'
                  AND p.status = 'QUEUED'
                  AND p.scheduled_at <= CONVERT_TZ(NOW(), '+00:00', '+07:00')
                ORDER BY p.scheduled_at ASC
                LIMIT 10
                """
            )
            due_posts = cur.fetchall()

            for post in due_posts:
                try:
                    if post["delivery_mode"] == "telegram_mobile":
                        dispatch_telegram_mobile_pack(post)
                        cur.execute(
                            "UPDATE content_posts SET status='SENT_TO_TELEGRAM', published_at=NOW() WHERE id=%s",
                            (post["id"],),
                        )
                    elif post["channel"] == "fb_page":
                        ext_id = publish_facebook_page(post)
                        cur.execute(
                            "UPDATE content_posts SET status='PUBLISHED', external_post_id=%s, published_at=NOW() WHERE id=%s",
                            (ext_id, post["id"]),
                        )
                    elif post["channel"] == "threads":
                        ext_id = publish_threads(post)
                        cur.execute(
                            "UPDATE content_posts SET status='PUBLISHED', external_post_id=%s, published_at=NOW() WHERE id=%s",
                            (ext_id, post["id"]),
                        )
                    else:
                        # Fallback: send pack to Telegram if channel API token not configured yet
                        dispatch_telegram_mobile_pack(post)
                        cur.execute(
                            "UPDATE content_posts SET status='SENT_TO_TELEGRAM', published_at=NOW() WHERE id=%s",
                            (post["id"],),
                        )
                except Exception as exc:
                    cur.execute(
                        "UPDATE content_posts SET status='FAILED', error_message=%s WHERE id=%s",
                        (str(exc)[:500], post["id"]),
                    )
        conn.commit()
    finally:
        conn.close()


def send_b2b_email_http(to_email: str, subject: str, body_text: str) -> bool:
    provider = os.environ.get("EMAIL_PROVIDER", "resend")
    reply_to = os.environ.get("EMAIL_REPLY_TO", "quatet@vietalleyfood.trinhxuangiang.me")

    if provider == "brevo" and os.environ.get("BREVO_API_KEY"):
        res = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={"api-key": os.environ["BREVO_API_KEY"], "Content-Type": "application/json"},
            json={
                "sender": {
                    "name": "VietAlley Food - HTX Vinh Thuan",
                    "email": "quatet@vietalleyfood.trinhxuangiang.me",
                },
                "replyTo": {"email": reply_to},
                "to": [{"email": to_email}],
                "subject": subject,
                "textContent": body_text,
            },
            timeout=20,
        )
        return res.ok

    resend_key = os.environ.get("RESEND_API_KEY")
    if resend_key and resend_key != "your-resend-api-key":
        res = requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {resend_key}",
                "Content-Type": "application/json",
            },
            json={
                "from": os.environ.get(
                    "EMAIL_FROM_B2B",
                    "VietAlley Food - HTX Vinh Thuan <quatet@vietalleyfood.trinhxuangiang.me>",
                ),
                "reply_to": reply_to,
                "to": [to_email],
                "subject": subject,
                "text": body_text,
            },
            timeout=20,
        )
        return res.ok

    return False


def run_b2b_email_mode(limit: int = 5) -> None:
    site_url = os.environ.get(
        "NEXT_PUBLIC_SITE_URL", "https://vietalleyfood.trinhxuangiang.me"
    ).rstrip("/")
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT l.*
                FROM b2b_leads l
                INNER JOIN content_batches b ON b.id = l.batch_id
                LEFT JOIN email_suppression_list s ON LOWER(s.email) = LOWER(l.public_email)
                WHERE b.status = 'APPROVED'
                  AND l.email_status = 'QUEUED'
                  AND l.public_email IS NOT NULL
                  AND s.id IS NULL
                ORDER BY l.id ASC
                LIMIT %s
                """,
                (limit,),
            )
            leads = cur.fetchall()
            for lead in leads:
                unsub_url = f"{site_url}/api/unsubscribe?token={quote(lead['unsubscribe_token'])}"
                body = (lead["personalized_email_body"] or "").replace(
                    "{{unsubscribe_url}}", unsub_url
                )
                ok = send_b2b_email_http(
                    lead["public_email"], lead["personalized_subject"], body
                )
                next_status = "SENT" if ok else "FAILED"
                cur.execute(
                    "UPDATE b2b_leads SET email_status=%s, sent_at=IF(%s, NOW(), sent_at) WHERE id=%s",
                    (next_status, 1 if ok else 0, lead["id"]),
                )
        conn.commit()
    finally:
        conn.close()


def run_b2b_zalo_mode(limit: int = 5) -> None:
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT l.*
                FROM b2b_leads l
                INNER JOIN content_batches b ON b.id = l.batch_id
                WHERE b.status = 'APPROVED'
                  AND l.zalo_status = 'PENDING'
                  AND l.public_zalo_phone IS NOT NULL
                ORDER BY l.id ASC
                LIMIT %s
                """,
                (limit,),
            )
            leads = cur.fetchall()
            for lead in leads:
                phone_clean = "".join(ch for ch in lead["public_zalo_phone"] if ch.isdigit())
                if not phone_clean:
                    continue
                msg = (
                    f"[B2B ZALO 1-CHAM] {lead['company_name']} ({lead.get('province_city') or 'VN'})\n\n"
                    f"{lead['personalized_zalo_message']}"
                )
                send_telegram(
                    msg,
                    reply_markup={
                        "inline_keyboard": [
                            [{"text": f"Mo Zalo {phone_clean}", "url": f"https://zalo.me/{phone_clean}"}]
                        ]
                    },
                )
                cur.execute(
                    "UPDATE b2b_leads SET zalo_status='SENT_TO_TELEGRAM' WHERE id=%s",
                    (lead["id"],),
                )
        conn.commit()
    finally:
        conn.close()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--mode",
        choices=["social", "b2b_email", "b2b_zalo"],
        required=True,
    )
    parser.add_argument("--limit", type=int, default=5)
    args = parser.parse_args()

    if args.mode == "social":
        run_social_mode()
    elif args.mode == "b2b_email":
        run_b2b_email_mode(limit=args.limit)
    elif args.mode == "b2b_zalo":
        run_b2b_zalo_mode(limit=args.limit)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
