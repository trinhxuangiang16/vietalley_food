# VietAlley Food System (HTX Sinh Kế Vĩnh Thuận)

Hệ thống Monorepo hợp nhất cho thương hiệu **VietAlley Food - Nguồn sản phẩm từ HTX Sinh Kế Vĩnh Thuận (Kiên Giang)** và kênh social **`Nhà bên ăn gì ta?`** (Facebook Fanpage + TikTok).

## 1. Cấu trúc Workspace

```text
vietalley-food-system/
├── data/                     # Nguồn sự thật duy nhất (brand_truth.json, products.json, seasonal_calendar.json)
├── .agents/                  # Rules pháp lý, Skills chuẩn hóa content và Hooks kiểm duyệt cứng
├── db/                       # Schema MySQL 8.4 cho database `vietalley_food` trên Azure MySQL
├── apps/
│   ├── web/                  # Next.js (Vercel): Landing Page, Auth, Checkout PayOS, Lịch sử đơn khóa CRUD, AI Messenger Webhook
│   └── worker/               # Python siêu nhẹ (Azure VPS 1GB RAM): Cron 3 giờ vàng, Email B2B, Telegram Bot, Trend & Analytics
├── automation/               # Chạy trên PC: content_linter.py, video_factory.py, pull_insights.py, sync_to_db.py
└── assets/                   # Ảnh thật, clip gốc và nhạc nền của bạn
```

## 2. Lưu ý hạ tầng trước khi đưa lên Production
1. **Nâng cấp Azure MySQL (`movie-booking-db-server`) từ 8.0 lên 8.4** trước 31/12/2026 để tránh phí Extended Support từ 01/01/2027.
2. Chạy `db/schema.sql` trên `movie-booking-db-server` để tạo database riêng `vietalley_food` (không đụng 2 DB dự án cũ).
3. **DNS cho `vietalleyfood.trinhxuangiang.me`:**
   - Tạo bản ghi **`A`** cho host `vietalleyfood` trỏ về đúng IP Vercel cấp (không dùng `CNAME` để có thể đặt song song `MX`, `SPF`, `DKIM`, `DMARC` cho email `@vietalleyfood.trinhxuangiang.me`).
   - Kết nối Cloudflare Email Routing (hoặc ImprovMX) cho subdomain `vietalleyfood.trinhxuangiang.me` để chuyển tiếp thư khách trả lời về Gmail của bạn.
4. **Deploy Frontend & API lên Vercel:** Trỏ Root Directory = `apps/web`, cấu hình các biến môi trường theo `.env.example`.
5. **Deploy Worker nhẹ lên Azure VPS (`movie-booking-vps`, Ubuntu 22.04, 1GB RAM):**
   - Kiểm tra Swap 2GB trước khi cài đặt để bảo vệ 2 dự án đang chạy.
   - Chạy bằng `crontab` (chạy đúng giờ rồi tắt, 0 MB RAM thường trực) + 1 service nhẹ nhận nút duyệt Telegram (xem `apps/worker/README.md`).

## 3. Chạy thử trên máy tính cá nhân (Local)

```bash
# 1. Cài và chạy Web Next.js
cd apps/web
npm install
npm run dev

# 2. Chạy kiểm duyệt cứng một lô nội dung mẫu
python automation/content_linter.py automation/sample_batch.json
```
