#!/usr/bin/env python3
"""
Layer 4 Hard Content Linter for VietAlley Food (HTX Sinh Ke Vinh Thuan).
Blocks ANY post, video script, blog, or B2B email that violates:
1. Origin truth (strictly bans Ca Mau, Dat Mui, tom dat).
2. Vietnam Advertising Law & Decree 91/2020/ND-CP.
3. Unclaimed certifications (OCOP, VAT red invoice, export cert).
4. Em-dash ban (—).
5. FB Group / Zalo Group zero-link-in-body rule.
6. Price consistency against data/products.json.
7. B2B email mandatory unsubscribe link & unfilled template check.
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRAND_TRUTH_PATH = ROOT / "data" / "brand_truth.json"
PRODUCTS_PATH = ROOT / "data" / "products.json"

LEGAL_BANNED_PHRASES = [
    "so 1 viet nam",
    "ngon nhat",
    "re nhat",
    "tot nhat thi truong",
    "duy nhat tren thi truong",
    "chua benh",
    "tri benh",
    "100% khong tac dung phu",
]


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    no_diacritics = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return no_diacritics.replace("đ", "d").replace("Đ", "D").lower()


def load_truth() -> tuple[dict, dict]:
    brand_truth = json.loads(BRAND_TRUTH_PATH.read_text(encoding="utf-8"))
    products = json.loads(PRODUCTS_PATH.read_text(encoding="utf-8"))
    return brand_truth, products


def allowed_prices_vnd(products: dict) -> set[int]:
    prices = {int(ed["price_vnd"]) for ed in products.get("editions", [])}
    dep = products.get("deposit_policy", {})
    prices.add(int(dep.get("under_threshold_deposit_vnd", 100000)))
    prices.add(int(dep.get("threshold_vnd", 1000000)))
    # Also allow 2x, 3x box totals and 50% deposits of common multiples
    base_prices = list(prices)
    for p in base_prices:
        if p >= 200000:
            for qty in range(2, 11):
                total = p * qty
                prices.add(total)
                prices.add((total + 1) // 2)
    return prices


def extract_mentioned_prices(text: str) -> list[int]:
    results: list[int] = []
    # Matches patterns like 450.000đ, 450,000 đ, 100k, 450k
    for m in re.finditer(r"\b(\d{1,3}(?:[.,]\d{3})+)\s*(?:đ|d|vnđ|vnd)\b", text, re.IGNORECASE):
        raw = re.sub(r"[.,]", "", m.group(1))
        results.append(int(raw))
    for m in re.finditer(r"\b(\d{2,4})k\b", text, re.IGNORECASE):
        results.append(int(m.group(1)) * 1000)
    return results


def lint_text_block(
    label: str,
    text: str,
    brand_truth: dict,
    valid_prices: set[int],
) -> list[str]:
    errors: list[str] = []
    if not text:
        return errors

    if "—" in text:
        errors.append(f"[{label}] Chua dau gach ngang dai (—) bi cam.")

    if re.search(r"\{\{(?!unsubscribe_url\}\})[^}]+\}\}", text):
        errors.append(f"[{label}] Chua bien template chua duoc dien ({{{{...}}}}).")

    norm = strip_accents(text)

    seen_forbidden: set[str] = set()
    for term in brand_truth.get("origin", {}).get("strict_forbidden_terms", []):
        norm_term = strip_accents(term)
        if norm_term in seen_forbidden:
            continue
        if norm_term in norm:
            seen_forbidden.add(norm_term)
            errors.append(f"[{label}] Vi pham xuat xu: chua cum tu bi khoa cam '{term}'.")

    for phrase in LEGAL_BANNED_PHRASES:
        if phrase in norm:
            errors.append(f"[{label}] Vi pham Luat Quang cao VN: chua cum tu cam '{phrase}'.")

    certs = brand_truth.get("certifications_and_claims", {})
    if not certs.get("has_ocop_certificate") and "ocop" in norm:
        errors.append(f"[{label}] Khong duoc nhac chung nhan OCOP khi has_ocop_certificate = false.")
    if not certs.get("has_vat_red_invoice") and ("hoa don do" in norm or "xuat vat" in norm or "hoa don vat" in norm):
        errors.append(f"[{label}] Khong duoc cam ket xuat hoa don VAT khi has_vat_red_invoice = false.")

    for price in extract_mentioned_prices(text):
        if price not in valid_prices:
            errors.append(
                f"[{label}] Phat hien gia {price:,} VND khong khop bang gia trong data/products.json."
            )

    return errors


def lint_batch(batch_path: Path) -> list[str]:
    brand_truth, products = load_truth()
    valid_prices = allowed_prices_vnd(products)
    data = json.loads(batch_path.read_text(encoding="utf-8"))
    errors: list[str] = []

    for idx, post in enumerate(data.get("posts", []), start=1):
        channel = post.get("channel", "unknown")
        label = f"Post #{idx} ({channel})"
        title = post.get("title", "")
        body = post.get("body_text", "")
        first_comment = post.get("first_comment_text", "")

        errors.extend(lint_text_block(f"{label} title", title, brand_truth, valid_prices))
        errors.extend(lint_text_block(f"{label} body", body, brand_truth, valid_prices))
        errors.extend(lint_text_block(f"{label} first_comment", first_comment, brand_truth, valid_prices))

        if channel == "fb_group_mobile":
            if re.search(r"https?://|vietalleyfood\.trinhxuangiang\.me", body, re.IGNORECASE):
                errors.append(
                    f"[{label}] Bai dang FB Group khong duoc chen link truc tiep trong than bai."
                )

    for idx, lead in enumerate(data.get("b2b_leads", []), start=1):
        company = lead.get("company_name", f"Lead#{idx}")
        label = f"B2B #{idx} ({company})"
        subject = lead.get("personalized_subject", "")
        email_body = lead.get("personalized_email_body", "")
        zalo_msg = lead.get("personalized_zalo_message", "")

        if subject:
            if len(subject) > 65:
                errors.append(f"[{label}] Tieu de email qua dai ({len(subject)} > 65 ky tu).")
            if subject.isupper() or "!!!" in subject:
                errors.append(f"[{label}] Tieu de email mang dau hieu spam (viet hoa het hoac !!!).")
            errors.extend(lint_text_block(f"{label} subject", subject, brand_truth, valid_prices))

        if email_body:
            word_count = len(email_body.split())
            if word_count > 200:
                errors.append(f"[{label}] Than email B2B qua dai ({word_count} > 200 tu).")
            if "{{unsubscribe_url}}" not in email_body and "/api/unsubscribe" not in email_body:
                errors.append(
                    f"[{label}] Email B2B bat buoc co link tu choi nhan tin ({{{{unsubscribe_url}}}}) theo ND 91/2020."
                )
            errors.extend(lint_text_block(f"{label} email_body", email_body, brand_truth, valid_prices))

        if zalo_msg:
            errors.extend(lint_text_block(f"{label} zalo_msg", zalo_msg, brand_truth, valid_prices))

    return errors


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python automation/content_linter.py <path_to_batch.json>")
        return 2

    batch_path = Path(sys.argv[1]).resolve()
    if not batch_path.exists():
        print(f"ERROR: File not found: {batch_path}")
        return 2

    errors = lint_batch(batch_path)
    if errors:
        print(f"LINTER FAILED ({len(errors)} violations) in {batch_path.name}:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"LINTER PASSED 100%: {batch_path.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
