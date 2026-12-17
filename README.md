# Gia Phả Phạm Tộc — Liên Minh, Vụ Bản, Nam Định

**Bản quyền © 2026 Hai Sway — Gia Tộc Họ Phạm, Liên Minh, Vụ Bản, Nam Định.**

Ứng dụng web quản lý, số hóa, tra cứu và in ấn phả đồ khổ lớn dành riêng cho **Gia tộc Họ Phạm** (nhánh cụ Phạm Viết Song, xã Liên Minh, huyện Vụ Bản, tỉnh Nam Định).

---

## Tâm huyết & dấu ấn hoàn thiện của bản Phạm Tộc

Bản **Gia Phả Phạm Tộc** là kết quả của nhiều ngày miệt mài đối chiếu tư liệu cổ (Gia phả giấy năm 2012, bảng phả đồ khung kính cũ, ghi chép và xác minh thực tế từ các cụ cao niên cùng bà con trong họ), kết hợp tư duy thiết kế trải nghiệm, thẩm mỹ truyền thống và tinh chỉnh kỹ thuật chuyên sâu của **Hai Sway** để biến một công cụ gia phả tổng quát thành một ấn phẩm số và ấn phẩm in chuẩn mực, trang nghiêm, dễ dùng cho cả người lớn tuổi lẫn thế hệ trẻ:

- **Kiến trúc phả đồ 21 đời đặc thù**: Hiển thị trọn vẹn 21 đời từ Cụ Tổ **Phạm Văn Hùng** (Đời 1) đến Đời 21; tự động gộp trang trọng **9 Đời Thất Truyền Phả Ký (Đời 6–14)** thành một dải băng căn giữa thẳng hàng dưới Cụ Tổ, giữ nguyên số đời thật (Đời 15–21) cho hậu duệ và ẩn các thẻ giữ chỗ khỏi mọi bảng thống kê, tiến độ xác nhận và tra cứu xưng hô.
- **Ba chế độ in ấn khổ lớn chuyên biệt (JPEG nét cao)**:
  - Bản in **120×240 cm hàng ngang** và **120×240 cm trực quan** với cuốn thư **`GIA PHẢ PHẠM TỘC`**, thẻ bo tròn hiện đại đồng nhất giao diện web.
  - Bản in **Khổ A0 ô đứng ngắt tiếng (từ Đời 15+)** thiết kế riêng cho chiều sâu 21 đời.
  - Tích hợp sẵn **Bảng Quy ước lập & Cách xem Phả đồ** (góc trên trái, văn phong tôn nghiêm, rõ ràng để các cụ dễ đọc) và **Mã QR gắn logo họ Phạm** (góc trên phải, quét bằng điện thoại để vào thẳng gia phả số).
- **Kính cẩn tri ân các bậc Anh hùng Liệt sỹ**: Thiết kế riêng biểu tượng **Quân hiệu QĐNDVN** gắn trang trọng trên cây gia phả, thẻ chi tiết, thanh chú giải ký hiệu và cả 3 bản in khổ lớn.
- **Nâng cấp trải nghiệm & độ tin cậy thực chiến**:
  - Khắc phục hoàn toàn lỗi trắng cây sau khi đăng nhập, tách rõ trạng thái **Real-time / Cloud / Local**, không để chớp dữ liệu mẫu.
  - Sửa lỗi thuật toán quy đổi âm lịch năm nhuận 2023 (nhuận tháng 2) ở cả giao diện lẫn lịch nhắc giỗ máy chủ.
  - Hoàn thiện bộ lọc **1 đời (Đời 1–5 & Đời 15–21)**, hiệu ứng **Đường kim vàng về Cụ Tổ**, mục **Mộ phần** (Ảnh mộ, Ảnh bia mộ, Link Google Maps), **Tiến độ xác nhận + Copy link từng chi**, **Đổi mật khẩu ngay trong app**, chống trùng mã khi gửi liên tiếp nhiều đề xuất thêm người mới và tối ưu thao tác trên điện thoại/máy tính bảng.

---

## Nền tảng & ghi nhận nguồn gốc

Ứng dụng được phát triển mở rộng từ mã nguồn mở **`gia-pha-tree`** của tác giả **Nguyễn Văn Hán** (Gia tộc họ Nguyễn, Ô Cách), chia sẻ miễn phí cho các dòng họ theo giấy phép **PolyForm Noncommercial License 1.0.0**.

Bản mã nguồn trong kho lưu trữ này **không chứa dữ liệu thật của dòng họ Phạm** (dữ liệu thật được bảo vệ riêng trên hệ thống Supabase có phân quyền đăng nhập); tệp `data/gia-pha-mau.csv` (44 người họ "Mẫu", 9 đời) chỉ giữ lại để phục vụ bộ kiểm tra tự động khi đóng gói.

---

## Cài đặt & triển khai nhanh

### Chuẩn bị
- Tài khoản [Supabase](https://supabase.com) (gói Free, nên chọn máy chủ Singapore).
- Tài khoản [Vercel](https://vercel.com) (gói Free).
- [Node.js](https://nodejs.org) 18 trở lên (nếu chạy kiểm tra trên máy cá nhân).

### Các bước triển khai
1. **Khởi tạo cơ sở dữ liệu Supabase**: Mở **SQL Editor → New query**, dán toàn bộ nội dung `supabase/schema.sql` và chạy để tạo bảng, kho ảnh `gia-pha-media` và phân quyền RLS (chưa đăng nhập không đọc/ghi được; Thành viên chỉ đọc + gửi đề xuất/xác nhận; chỉ Admin ghi dữ liệu chính).
2. **Tạo tài khoản đăng nhập**: Trong **Authentication → Sign In / Providers**, tắt *"Confirm email"* và tắt *"Allow new users to sign up"*. Trong **Authentication → Users**, tạo 2 tài khoản (Admin và Thành viên dùng chung) và gán `app_metadata.role` tương ứng (`admin` / `member`).
3. **Cấu hình biến môi trường trên Vercel** (`Settings → Environment Variables`, chọn Production):
   ```env
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   VITE_ADMIN_EMAIL=
   VITE_MEMBER_EMAIL=
   ```
   - Để bật nút **Đổi mật khẩu** ngay trong app (và keep-alive bằng khóa máy chủ), thêm 2 biến phía server *(không có tiền tố `VITE_`)*:
     ```env
     SUPABASE_URL=
     SUPABASE_SERVICE_ROLE_KEY=
     ```
   - Để bật **nhắc giỗ tự động qua email** (tùy chọn), thêm `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, `CRON_SECRET`.
4. **Triển khai**: Kết nối repo với Vercel và bấm **Deploy** (`npm run build`). Dữ liệu thật của dòng họ được nhập trực tiếp qua giao diện Admin (CSV 23 cột UTF-8 BOM hoặc Excel mẫu, có màn hình So sánh trước khi lưu).

---

## Bản quyền & giấy phép

- **Bản quyền phần thiết kế, hoàn thiện, quy ước phả đồ, bộ nhận diện và dữ liệu họ Phạm**:
  **© 2026 Hai Sway — Gia Tộc Họ Phạm, Liên Minh, Vụ Bản, Nam Định.**
  Toàn bộ phần tư duy thiết kế giao diện/bản in khổ lớn, quy ước trình bày phả đồ 21 đời, cải tiến kỹ thuật và dữ liệu gia phả họ Phạm thuộc quyền sở hữu của Hai Sway và Gia tộc họ Phạm.
- **Bản quyền mã nguồn nền tảng**:
  Mã nguồn gốc `gia-pha-tree` **© 2026 Nguyễn Văn Hán — Gia tộc họ Nguyễn, Ô Cách**, phát hành theo giấy phép **PolyForm Noncommercial License 1.0.0** (xem chi tiết tại tệp `LICENSE`). Chỉ sử dụng cho mục đích phi thương mại (dòng họ, gia đình, cộng đồng); không kinh doanh, bán lại hoặc thu phí dịch vụ. Khi chia sẻ tiếp, vui lòng giữ nguyên tệp `LICENSE` và phần ghi nhận tác giả.

## Lời cảm ơn

Xin trân trọng cảm ơn các cụ cao niên, các bác, các cô chú và toàn thể con cháu **Gia tộc Họ Phạm (Liên Minh, Vụ Bản, Nam Định)** đã tận tình cung cấp tư liệu, rà soát và xác nhận từng nhánh họ để phả đồ ngày càng trang trọng, đầy đủ và chuẩn xác. Xin cảm ơn anh **Nguyễn Văn Hán** đã chia sẻ nền tảng mã nguồn mở miễn phí đầy ý nghĩa cho cộng đồng các dòng họ Việt Nam.
