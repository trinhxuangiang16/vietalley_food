#!/usr/bin/env python3
"""
Daily Trend Radar (07:00 VN) & Analytics Loop (23:00 VN) for Azure VPS.
Runs via crontab and exits cleanly (0 MB idle RAM).
"""

from __future__ import annotations

import argparse
import json
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

import requests

from db_client import get_mysql_connection, send_telegram

ROOT = Path(__file__).resolve().parent.parent.parent
CALENDAR_PATH = ROOT / "data" / "seasonal_calendar.json"


def determine_phase(days_to_tet: int, calendar: dict) -> dict:
    for phase in calendar.get("phases", []):
        if phase["days_before_tet_min"] <= days_to_tet <= phase["days_before_tet_max"]:
            return phase
    return calendar["phases"][-1]


def fetch_vn_trends() -> tuple[list[str], list[str]]:
    keywords: list[str] = []
    headlines: list[str] = []
    try:
        res = requests.get(
            "https://trends.google.com/trending/rss?geo=VN",
            timeout=12,
            headers={"User-Agent": "VietAlleyFoodTrendBot/1.0"},
        )
        if res.ok:
            root = ET.fromstring(res.text)
            for item in root.findall(".//item")[:15]:
                title = (item.findtext("title") or "").strip()
                if title:
                    keywords.append(title)
    except Exception:
        pass

    try:
        rss = requests.get(
            "https://vnexpress.net/rss/doi-song.rss",
            timeout=12,
            headers={"User-Agent": "VietAlleyFoodTrendBot/1.0"},
        )
        if rss.ok:
            root = ET.fromstring(rss.text)
            for item in root.findall(".//item")[:8]:
                title = (item.findtext("title") or "").strip()
                if title:
                    headlines.append(title)
    except Exception:
        pass

    return keywords, headlines


def run_daily_trends() -> None:
    calendar = json.loads(CALENDAR_PATH.read_text(encoding="utf-8"))
    tet_date = date.fromisoformat(calendar["tet_lunar_new_year_date"])
    today = date.today()
    days_to_tet = (tet_date - today).days
    phase = determine_phase(days_to_tet, calendar)

    keywords, headlines = fetch_vn_trends()
    summary = (
        f"Con {days_to_tet} ngay toi Tet ({tet_date.isoformat()}). "
        f"Pha noi dung: {phase['name']}. "
        f"Nho nhac khach dat som truoc 4-6 ngay lam hang (tru mua mua) + <2 ngay giao Phuong Trang/COD."
    )

    conn = get_mysql_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO daily_trends (
                  trend_date, days_to_tet, season_phase, keywords_json, headlines_json, summary_note
                ) VALUES (%s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                  days_to_tet = VALUES(days_to_tet),
                  season_phase = VALUES(season_phase),
                  keywords_json = VALUES(keywords_json),
                  headlines_json = VALUES(headlines_json),
                  summary_note = VALUES(summary_note)
                """,
                (
                    today.isoformat(),
                    days_to_tet,
                    phase["id"],
                    json.dumps(keywords, ensure_ascii=False),
                    json.dumps(headlines, ensure_ascii=False),
                    summary,
                ),
            )
        conn.commit()
    finally:
        conn.close()

    top_kw = ", ".join(keywords[:6]) if keywords else "Chua co tu khoa moi"
    send_telegram(
        f"[TREND SANG {today.isoformat()}] VietAlley Food / Nha ben an gi ta?\n"
        f"- Dem nguoc Tet: con {days_to_tet} ngay ({phase['name']})\n"
        f"- Tu khoa nong VN: {top_kw}\n"
        f"- Goc uu tien hom nay: {phase['focus_angles'][0]}"
    )


def run_daily_analytics() -> None:
    today = date.today().isoformat()
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cur:
            # 1. Aggregate UTM clicks for today
            cur.execute(
                """
                INSERT INTO analytics_daily (metric_date, channel, utm_campaign, clicks)
                SELECT DATE(created_at), utm_source, utm_campaign, COUNT(*)
                FROM utm_clicks
                WHERE DATE(created_at) = %s
                GROUP BY DATE(created_at), utm_source, utm_campaign
                ON DUPLICATE KEY UPDATE clicks = VALUES(clicks)
                """,
                (today,),
            )
            # 2. Aggregate paid orders & revenue for today
            cur.execute(
                """
                INSERT INTO analytics_daily (
                  metric_date, channel, utm_campaign, orders_created, orders_paid, revenue_vnd
                )
                SELECT DATE(created_at),
                       COALESCE(utm_source, 'direct'),
                       COALESCE(utm_campaign, 'general'),
                       COUNT(*),
                       SUM(IF(is_locked = 1, 1, 0)),
                       COALESCE(SUM(IF(is_locked = 1, total_amount_vnd, 0)), 0)
                FROM orders
                WHERE DATE(created_at) = %s
                GROUP BY DATE(created_at), COALESCE(utm_source, 'direct'), COALESCE(utm_campaign, 'general')
                ON DUPLICATE KEY UPDATE
                  orders_created = VALUES(orders_created),
                  orders_paid = VALUES(orders_paid),
                  revenue_vnd = VALUES(revenue_vnd)
                """,
                (today,),
            )
            # 3. Aggregate B2B emails sent today
            cur.execute(
                """
                INSERT INTO analytics_daily (metric_date, channel, utm_campaign, email_sent)
                SELECT DATE(sent_at), 'b2b_email', 'qua_tet_preorder', COUNT(*)
                FROM b2b_leads
                WHERE DATE(sent_at) = %s AND email_status IN ('SENT', 'OPENED', 'CLICKED', 'REPLIED')
                GROUP BY DATE(sent_at)
                ON DUPLICATE KEY UPDATE email_sent = VALUES(email_sent)
                """,
                (today,),
            )
        conn.commit()
    finally:
        conn.close()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["trends", "analytics"], required=True)
    args = parser.parse_args()
    if args.mode == "trends":
        run_daily_trends()
    else:
        run_daily_analytics()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
