---
name: weekly-pipeline
description: Quy trình 1 lệnh hằng tuần đọc Trend & Analytics 7 ngày gần nhất từ Azure MySQL, sinh lô 21 bài B2C + Email/Zalo B2B Pre-order, kiểm duyệt cứng bằng content_linter.py và đẩy lên hàng đợi chờ duyệt Telegram.
---

# Quy Trình 1 Lệnh Hằng Tuần (`weekly-pipeline`)

Khi người dùng yêu cầu chạy pipeline tạo nội dung tuần mới cho VietAlley Food / `Nhà bên ăn gì ta?`:

1. **Đọc nguồn sự thật & dữ liệu thực tế:**
   - Đọc `data/brand_truth.json`, `data/products.json`, `data/seasonal_calendar.json`.
   - Chạy `python automation/pull_insights.py` để kéo `daily_trends` mới nhất và báo cáo `analytics_daily` 7 ngày gần nhất từ Azure MySQL (xác định khung giờ, góc content và tiêu đề email có tỷ lệ click/đơn cao nhất).
2. **Kích hoạt chuẩn đầu ra:**
   - Áp dụng đồng thời `.agents/rules/legal-compliance.md`, `brand-voice-matrix` và `format-channel-spec`.
3. **Sinh lô nội dung có cấu trúc JSON (`automation/output/batch_YYYYMMDD.json`):**
   - **21 slot B2C** (7 ngày x 3 khung giờ `11:30`, `17:15`, `20:30`) phân bổ cho `fb_page` (kèm `first_comment` chứa UTM), `ig_reels`, `yt_shorts`, `threads`, `pinterest`, `tiktok_mobile`, `fb_group_mobile` (3 biến thể không chứa link), `zalo_mobile`.
   - **2 bài Blog SEO Markdown** lưu vào `apps/web/content/blog/` (tự deploy khi push lên Vercel).
   - **Lô B2B Pre-order Quà Tết** (cá nhân hóa Email + mẫu tin nhắn Zalo `zalo.me/<phone>` cho các đơn vị chưa từng nhận thư và không nằm trong `email_suppression_list`).
4. **Render video dọc 9:16 trên máy tính cá nhân:**
   - Chạy `python automation/video_factory.py --batch automation/output/batch_YYYYMMDD.json` (dùng FFmpeg + Edge-TTS tạo video từ ảnh/clip thật trong `assets/`).
5. **Chốt chặn kiểm duyệt cứng (Bắt buộc 100% PASS):**
   - Chạy `python automation/content_linter.py automation/output/batch_YYYYMMDD.json`.
   - Nếu bất kỳ bài/email nào báo lỗi (dính từ cấm, sai vùng miền Cà Mau/tôm đất, lệch giá `products.json`, chứa link trong bài Group FB, thiếu `{{unsubscribe_url}}`, chứa dấu `—`) thì sửa sạch và chạy lại cho đến khi `PASS 100%`.
6. **Đẩy lên Azure MySQL chờ duyệt 1 chạm:**
   - Chạy `python automation/sync_to_db.py automation/output/batch_YYYYMMDD.json`.
   - Trạng thái mặc định luôn là `PENDING_APPROVAL`. Thông báo cho người dùng mở Telegram bấm `[Duyệt lô này]` để kích hoạt lịch tự động trên Azure VPS.
