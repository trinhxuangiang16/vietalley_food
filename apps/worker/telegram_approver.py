#!/usr/bin/env python3
"""
Ultra-lightweight Telegram 1-Tap Batch Approver.
Invoked every 1-2 minutes via crontab (exits immediately -> 0 MB idle RAM on 1GB Azure VPS).
Processes inline button clicks (`approve:<batch_code>` / `reject:<batch_code>`)
or `/approve <batch_code>` strictly from TELEGRAM_ADMIN_CHAT_ID.
"""

from __future__ import annotations

import os
from pathlib import Path
import requests

from db_client import get_mysql_connection, send_telegram

OFFSET_FILE = Path(__file__).resolve().parent / ".telegram_offset"


def read_offset() -> int:
    if OFFSET_FILE.exists():
        try:
            return int(OFFSET_FILE.read_text(encoding="utf-8").strip())
        except ValueError:
            return 0
    return 0


def save_offset(val: int) -> None:
    OFFSET_FILE.write_text(str(val), encoding="utf-8")


def update_batch_status(batch_code: str, new_status: str) -> bool:
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE content_batches
                SET status = %s, approved_by = 'telegram_owner', approved_at = NOW()
                WHERE batch_code = %s AND linter_passed = 1
                """,
                (new_status, batch_code),
            )
            changed = cur.rowcount > 0
        conn.commit()
        return changed
    finally:
        conn.close()


def main() -> int:
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    admin_chat = str(os.environ.get("TELEGRAM_ADMIN_CHAT_ID") or "")
    if not token or not admin_chat or token == "your-telegram-bot-token":
        return 0

    offset = read_offset()
    res = requests.get(
        f"https://api.telegram.org/bot{token}/getUpdates",
        params={"offset": offset, "timeout": 1, "limit": 20},
        timeout=10,
    )
    if not res.ok:
        return 0

    updates = res.json().get("result", [])
    max_id = offset
    for upd in updates:
        upd_id = int(upd["update_id"])
        if upd_id >= max_id:
            max_id = upd_id + 1

        cb = upd.get("callback_query")
        if cb:
            chat_id = str(cb.get("message", {}).get("chat", {}).get("id", ""))
            if chat_id != admin_chat:
                continue
            data = str(cb.get("data", ""))
            if data.startswith("approve:"):
                code = data.split(":", 1)[1]
                ok = update_batch_status(code, "APPROVED")
                send_telegram(
                    f"Da DUYET lo {code}. He thong se tu dong chay dung 3 khung gio vang."
                    if ok
                    else f"Khong tim thay lo {code} hop le."
                )
            elif data.startswith("reject:"):
                code = data.split(":", 1)[1]
                update_batch_status(code, "REJECTED")
                send_telegram(f"Da TU CHOI lo {code}. Khong co bai nao duoc dang.")
            requests.post(
                f"https://api.telegram.org/bot{token}/answerCallbackQuery",
                json={"callback_query_id": cb["id"]},
                timeout=10,
            )
            continue

        msg = upd.get("message")
        if msg and str(msg.get("chat", {}).get("id", "")) == admin_chat:
            text = (msg.get("text") or "").strip()
            if text.startswith("/approve "):
                code = text.split(maxsplit=1)[1].strip()
                ok = update_batch_status(code, "APPROVED")
                send_telegram(
                    f"Da DUYET lo {code} qua lenh."
                    if ok
                    else f"Khong tim thay lo {code} da qua Linter."
                )

    if max_id > offset:
        save_offset(max_id)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
