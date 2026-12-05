# Hướng dẫn cài Worker siêu nhẹ trên Azure VPS (`movie-booking-vps`, 1 GiB RAM)

Worker này được thiết kế chạy theo dạng **cron ngắn rồi thoát ngay (0 MB RAM thường trực)** để tuyệt đối không làm tràn RAM 2 dự án đang chạy online trên `movie-booking-vps`.

## 1. Kiểm tra & bật Swap 2GB (bảo vệ 2 dự án cũ)
```bash
free -h
# Nếu chưa có Swap, tạo nhanh 2GB Swap:
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 2. Cài môi trường Python tối giản
```bash
cd /home/ubuntu/vietalley-food-system
python3 -m venv .venv
.venv/bin/pip install -r apps/worker/requirements.txt
cp .env.example .env
# Điền thông tin MySQL Azure, Telegram Bot, Meta Page Token, Resend/Brevo vào .env
```

## 3. Nạp Crontab chạy tự động 24/7
```bash
crontab -e
# Dán nội dung từ apps/worker/crontab.example (chỉnh đúng đường dẫn thư mục)
```
