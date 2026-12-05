#!/usr/bin/env python3
"""
Pulls latest daily_trends + 7-day analytics_daily from Azure MySQL into
automation/output/latest_insights.json so Antigravity generates data-driven content.
"""

from __future__ import annotations

import json
import os
from datetime import date, datetime
from pathlib import Path

from dotenv import load_dotenv
import pymysql

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "automation" / "output" / "latest_insights.json"


def json_default(obj):
    if isinstance(obj, (date, datetime)):
        return obj.isoformat()
    return str(obj)


def main() -> int:
    load_dotenv(ROOT / ".env")
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    if not os.environ.get("MYSQL_PASSWORD") or os.environ.get("MYSQL_PASSWORD") == "YOUR_MYSQL_PASSWORD":
        fallback = {
            "mode": "offline_placeholder",
            "note": "Dien MYSQL_PASSWORD trong .env de keo du lieu thuc tu Azure MySQL.",
            "trends": [],
            "analytics_7d": [],
        }
        OUT_PATH.write_text(json.dumps(fallback, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Saved placeholder insights to {OUT_PATH}")
        return 0

    conn = pymysql.connect(
        host=os.environ["MYSQL_HOST"],
        port=int(os.environ.get("MYSQL_PORT", "3306")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ.get("MYSQL_DATABASE", "vietalley_food"),
        ssl={"ssl": {}} if os.environ.get("MYSQL_SSL", "true") != "false" else None,
        cursorclass=pymysql.cursors.DictCursor,
    )
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM daily_trends ORDER BY trend_date DESC LIMIT 5")
            trends = cur.fetchall()
            cur.execute(
                """
                SELECT channel, utm_campaign,
                       SUM(clicks) AS total_clicks,
                       SUM(orders_paid) AS total_orders_paid,
                       SUM(revenue_vnd) AS total_revenue_vnd,
                       SUM(email_sent) AS total_email_sent,
                       SUM(email_opened) AS total_email_opened
                FROM analytics_daily
                WHERE metric_date >= CURDATE() - INTERVAL 7 DAY
                GROUP BY channel, utm_campaign
                ORDER BY total_revenue_vnd DESC, total_clicks DESC
                """
            )
            analytics = cur.fetchall()
    finally:
        conn.close()

    payload = {"trends": trends, "analytics_7d": analytics}
    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2, default=json_default),
        encoding="utf-8",
    )
    print(f"Pulled {len(trends)} trend rows and {len(analytics)} analytics rows -> {OUT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
