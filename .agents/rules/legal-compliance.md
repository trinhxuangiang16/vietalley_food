---
trigger: always_on
description: Ràng buộc pháp lý Việt Nam, nguồn sự thật sản phẩm HTX Sinh Kế Vĩnh Thuận và kiểm duyệt nội dung trước xuất bản.
---

# Quy Tắc Pháp Lý & Sự Thật Bắt Buộc (VietAlley Food)

Mọi nội dung bán hàng, kịch bản video, bài viết mạng xã hội, bài blog SEO, câu trả lời AI Messenger và Email B2B trong workspace này PHẢI tuân thủ tuyệt đối các điều khoản sau:

## 1. Khóa Sự Thật Sản Phẩm (Bắt buộc đọc `data/brand_truth.json` & `data/products.json`)
- **Thương hiệu web:** `VietAlley Food - Nguồn sản phẩm từ HTX Sinh Kế Vĩnh Thuận`.
- **Kênh social tiếng Việt (FB + TikTok):** `Nhà bên ăn gì ta?`.
- **Xuất xứ & nguyên liệu:** **Tôm thẻ** vùng **Vĩnh Thuận, Kiên Giang**.
  - **CẤM TUYỆT ĐỐI** các cụm từ sai sự thật về địa danh/loại tôm: `Cà Mau`, `Đất Mũi`, `tôm đất`.
- **Quy cách & bán hàng:** Chỉ bán từ **500g trở lên** (hộp quà đẹp 500g kèm gói dùng thử miễn phí vài con đóng riêng), **Freeship mọi đơn**.
- **2 dòng hương vị minh bạch:**
  1. Vị Tự Nhiên: không gia vị.
  2. Vị Muối - Bột Ngọt: có muối và một chút bột ngọt để giảm độ đắng chát của muối.
- **Thời gian làm hàng & vận chuyển:** Có đơn mới làm, đóng gói và gửi hàng trong vòng **4-6 ngày (trừ mùa mưa)**. Vận chuyển **Ship COD** hoặc **Phương Trang**, nhận hàng từ **trong ngày đến dưới 2 ngày** sau khi gửi.
- **Bảo quản & tùy chọn quà Tết:** Không chất bảo quản, nên dùng sớm hoặc để ngăn mát tủ lạnh. Khách mua tặng Tết có thể yêu cầu phơi khô hơn một chút để bảo quản lâu hơn, luôn nói trung thực là **tôm sẽ cứng hơn**.
- **Chính sách thanh toán khóa cứng:**
  - Đơn `< 1.000.000đ`: Cọc `100.000đ` (+ COD) hoặc thanh toán `100%`.
  - Đơn `>= 1.000.000đ`: Cọc `50%` (+ COD) hoặc thanh toán `100%`.
  - Bắt buộc đăng nhập/đăng ký để mua hàng; đơn đã thanh toán bị khóa cứng, không chỉnh sửa/xóa.
- **Giá & chứng nhận:** Chỉ sử dụng đúng số liệu trong `data/products.json` và `data/brand_truth.json`. Không được tự bịa chứng nhận OCOP, hóa đơn VAT đỏ hay chứng nhận xuất khẩu khi các cờ trong `brand_truth.json` đang là `false`.

## 2. Tuân Thủ Luật Quảng Cáo & Bảo Vệ Người Tiêu Dùng Việt Nam
- **Cấm tuyệt đối** từ ngữ khẳng định tuyệt đối hoặc gây hiểu nhầm: `số 1 Việt Nam`, `ngon nhất`, `rẻ nhất`, `duy nhất`, `tốt nhất thị trường`, `chữa bệnh`, `trị bệnh`, `100% không tác dụng phụ`.
- **Cấm tạo khan hiếm giả** lặp đi lặp lại không có cơ sở.

## 3. Tuân Thủ Nghị Định 91/2020/NĐ-CP về Email B2B
- Chỉ gửi email tới địa chỉ **công khai của doanh nghiệp/tổ chức** có nhu cầu quà Tết (Pre-order).
- Mọi email B2B bắt buộc có: tên người gửi/thương hiệu thật, thông tin liên hệ thật và đường dẫn **từ chối nhận tin (Unsubscribe)** hoạt động thật (`{{unsubscribe_url}}`).
- Cấm gửi cho bất kỳ địa chỉ nào thuộc bảng `email_suppression_list`.

## 4. Cổng Kiểm Duyệt Bắt Buộc
- Trước khi đồng bộ bất kỳ lô bài đăng hoặc email nào lên cơ sở dữ liệu Azure MySQL, bắt buộc chạy `python automation/content_linter.py <file_json>`.
- Mọi lô mới đẩy lên cơ sở dữ liệu bắt buộc mang trạng thái `PENDING_APPROVAL` để chủ shop duyệt 1 chạm trên Telegram trước khi xuất bản.
