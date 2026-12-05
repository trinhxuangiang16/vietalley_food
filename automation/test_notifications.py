#!/usr/bin/env python3
"""
Script kiem tra nhanh kenh thong bao Email (Resend/Brevo -> nhabenangita@gmail.com)
va Telegram Bot (@Chunjiang97) truoc khi dua he thong len Online.

Cach dung:
  1. Copy .env.example thanh .env o thu muc goc vietalley-food-system/
  2. Dien RESEND_API_KEY (hoac BREVO_API_KEY) + TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID
  3. Chay: python automation/test_notifications.py
     (Neu chua verify domain vietalleyfood.trinhxuangiang.me tren Resend,
      them co --sandbox de gui thu bang onboarding@resend.dev ngay lap tuc!)
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path

from dotenv import load_dotenv
import requests

ROOT = Path(__file__).resolve().parent.parent


def test_email(use_sandbox: bool) -> None:
    admin_email = os.environ.get("ADMIN_NOTIFY_EMAIL", "nhabenangita@gmail.com")
    provider = os.environ.get("EMAIL_PROVIDER", "resend")
    from_addr = (
        "VietAlley Food Test <onboarding@resend.dev>"
        if use_sandbox
        else os.environ.get(
            "EMAIL_FROM_ORDER",
            "VietAlley Food <donhang@vietalleyfood.trinhxuangiang.me>",
        )
    )

    subject = "[TEST THÀNH CÔNG] Thông báo đơn hàng VietAlley Food"
    html = (
        "<h2>Kết nối Email VietAlley Food đã hoạt động!</h2>"
        "<p>Đây là email kiểm tra tự động gửi về <strong>"
        f"{admin_email}</strong> từ địa chỉ gửi <code>{from_addr}</code>.</p>"
        "<p>Khi khách thanh toán đơn cọc PayOS, chi tiết đơn hàng sẽ tự động gửi về đây song song với Telegram.</p>"
    )

    if provider == "brevo" and os.environ.get("BREVO_API_KEY"):
        res = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": os.environ["BREVO_API_KEY"],
                "Content-Type": "application/json",
            },
            json={
                "sender": {
                    "name": "VietAlley Food",
                    "email": "donhang@vietalleyfood.trinhxuangiang.me",
                },
                "to": [{"email": admin_email}],
                "subject": subject,
                "htmlContent": html,
            },
            timeout=20,
        )
        print(f"[EMAIL - Brevo] HTTP {res.status_code}: {res.text[:240]}")
        return

    resend_key = os.environ.get("RESEND_API_KEY", "")
    if not resend_key or resend_key == "your-resend-api-key":
        print("[EMAIL] Bo qua: chua dien RESEND_API_KEY (hoac BREVO_API_KEY) trong .env")
        return

    res = requests.post(
        "https://api.resend.com/emails",
        headers={
            "Authorization": f"Bearer {resend_key}",
            "Content-Type": "application/json",
        },
        json={
            "from": from_addr,
            "to": [admin_email],
            "subject": subject,
            "html": html,
        },
        timeout=20,
    )
    print(f"[EMAIL - Resend] HTTP {res.status_code}: {res.text[:240]}")


def test_telegram() -> None:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat_id = os.environ.get("TELEGRAM_ADMIN_CHAT_ID", "")
    if not token or token == "your-telegram-bot-token" or not chat_id or "your-" in chat_id:
        print("[TELEGRAM] Bo qua: chua dien TELEGRAM_BOT_TOKEN va TELEGRAM_ADMIN_CHAT_ID (so nguyen) trong .env")
        return

    res = requests.post(
        f"https://api.telegram.org/bot{token}/sendMessage",
        json={
            "chat_id": chat_id,
            "text": (
                "[TEST THÀNH CÔNG] VietAlley Food Bot đã kết nối với @Chunjiang97!\n"
                "Từ giờ mọi đơn thanh toán PayOS, yêu cầu Quà Tết DN và lịch đăng 3 khung giờ vàng sẽ báo trực tiếp tại đây."
            ),
        },
        timeout=15,
    )
    print(f"[TELEGRAM] HTTP {res.status_code}: {res.text[:240]}")


def main() -> int:
    load_dotenv(ROOT / ".env")
    load_dotenv(ROOT / "apps" / "web" / ".env.local")
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--sandbox",
        action="store_true",
        help="Dung onboarding@resend.dev de test gui ve nhabenangita@gmail.com truoc khi verify domain",
    )
    args = parser.parse_args()
    test_email(use_sandbox=args.sandbox)
    test_telegram()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
