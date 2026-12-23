# 💍 Thiệp Mời Cưới Online - Thu Lợi & Việt Trung

Trang web thiệp cưới online cao cấp (Luxury Digital Wedding Invitation), thiết kế chuẩn **Mobile-First**, tối ưu trải nghiệm chạm vuốt 60fps, đi kèm hệ thống hiệu ứng & animation điện ảnh ("hầm hố").

---

## ✨ Điểm Nổi Bật & Hiệu Ứng Animation

1. **Cinematic 3D Envelope Opening (Mở phong bì 3D)**:
   - Phong bì phong cách hoàng gia màu đỏ rượu vang (Burgundy) viền ánh kim.
   - Con dấu sáp nổi 3D mạ vàng khắc chữ lồng **L&T 2027** với hiệu ứng nhịp đập ánh sáng (Seal Pulse).
   - Khi chạm: con dấu vỡ ra với pháo hoa kim tuyến, nắp phong bì mở 180 độ trong không gian 3D, thiệp mời lướt lên và **tự động phát nhạc mượt mà không bị trình duyệt mobile chặn**.
2. **Falling Petals & Golden Stardust Canvas (Cánh hoa rơi & Bụi vàng)**:
   - Cánh hoa hồng và bụi vàng rơi lượn sóng tự nhiên, phản hồi chuyển động ngón tay khi vuốt màn hình cảm ứng trên điện thoại.
3. **Bộ xử lý âm thanh tối ưu Mobile**:
   - Tích hợp file nhạc bạn đã chuẩn bị: hỗ trợ cả `music.mp3` (streaming nhanh) và `music.m4a` (đã tối ưu `faststart` moov atom để phát ngay lập tức trên iOS / Android).
   - Bộ tổng hợp âm thanh dự phòng Romantic Piano Synthesizer (Web Audio API) đảm bảo không bao giờ bị im lặng kể cả khi mất mạng.
   - Đĩa than vinyl xoay tròn kèm thanh sóng nhạc visualizer nhảy theo điệu nhạc.
4. **Interactive Timeline - Chuyện Tình Yêu**:
   - Các cột mốc đáng nhớ: *Lần đầu gặp gỡ -> Lời tỏ tình -> Lời cầu hôn -> Ngày chung đôi* với hiệu ứng cuộn mượt mà.
5. **Lịch tháng 1/2027**
   - Lịch làm nổi bật ngày cưới **Chủ nhật, 17/01/2027**, tức ngày 10 tháng Chạp năm Bính Ngọ.
6. **Chi Tiết Các Sự Kiện**:
   - Tư gia nhà gái ở Thôn Triệu Xá, TDP 8 Liêm Tuyền, Ninh Bình.
   - Lễ Thành Hôn lúc 09:00 ngày 17/01/2027 tại tư gia nhà trai ở Xóm Chùa, Hòa Ngãi, Liêm Hà, Ninh Bình.
   - Nút 1-chạm mở đúng tọa độ **Google Maps** và **Thêm vào Google Calendar**.
7. **Album Ảnh Cưới & Fullscreen Lightbox**:
   - Lưới ảnh cưới tỷ lệ chuẩn điện thoại, chạm mở toàn màn hình, hỗ trợ vuốt cảm ứng (Swipe) để chuyển ảnh trên mobile.
8. **Form RSVP lưu Google Sheets**
   - Khách xác nhận tham dự, chọn bên nhà trai / nhà gái, gửi lời chúc.
   - Mỗi phản hồi được lưu thành một dòng trong Google Sheets qua API phía server.
   - Form giữ nội dung khi gặp lỗi và báo thành công sau khi lưu.
9. **Hộp Quà Mừng Cưới**
   - Chọn cô dâu hoặc chú rể để xem và tải mã QR Vietcombank.
10. **Thanh Điều Hướng Nổi (Mobile Bottom Toolbar)**:
    - Nút bắn tim tương tác: Chạm liên tục hoặc chạm đúp 2 lần vào màn hình để bắn hàng loạt trái tim lung linh bay lên!

---

## Chạy thiệp cưới và kết nối Google Sheets

```bash
npm install
npm start
```

Mở `http://localhost:8080`. Form gửi tới `/api/rsvp` và báo thành công sau khi Sheets xác nhận đã thêm một dòng.

1. Mở Google Sheet nhận phản hồi, chọn **Tiện ích mở rộng → Apps Script** và dán nội dung `scripts/rsvp-apps-script.gs` vào `Code.gs`. Chạy hàm `setupRsvp` một lần và cấp quyền. Hàm tạo tab `RSVP` nếu cần và tạo khóa `RSVP_SECRET` trong **Cài đặt dự án → Thuộc tính tập lệnh**.
2. Chọn **Triển khai → Bản triển khai mới → Ứng dụng web**. Chọn chạy với quyền **Tôi** và quyền truy cập **Bất kỳ ai**, rồi sao chép URL kết thúc bằng `/exec`. Google Sheet vẫn giữ chế độ chia sẻ riêng tư. [Triển khai Apps Script](https://developers.google.com/apps-script/guides/web)
3. Điền URL và khóa vào hai biến dưới đây trong `.env` rồi khởi động lại server local. Để chạy trên Vercel, thêm hai biến vào dự án Vercel.

| Biến | Giá trị |
| --- | --- |
| `GOOGLE_SHEETS_WEBHOOK_URL` | URL ứng dụng web Apps Script kết thúc bằng `/exec` |
| `GOOGLE_SHEETS_WEBHOOK_SECRET` | Giá trị `RSVP_SECRET` trong thuộc tính tập lệnh |

Thứ tự các cột từ A đến I là **Thời gian gửi (GMT+7)**, **Mã phản hồi**, **Họ và tên**, **Số điện thoại**, **Khách mời của**, **Tham dự**, **Số khách**, **Sự kiện**, **Lời chúc**.

Dữ liệu văn bản giữ số 0 đầu số điện thoại và lưu lời chúc dưới dạng chữ. Phản hồi không tham dự ghi 0 khách, ô sự kiện trống và vẫn lưu lời chúc.

## Triển khai Vercel

Chạy trong thư mục dự án với Node.js 24:

```bash
npx vercel login
npm run deploy
```

Vercel dùng `vercel.json` để chạy build, phục vụ thư mục `dist` và chạy `api/rsvp.mjs` tại `/api/rsvp`. Có thể dùng địa chỉ `vercel.app` được cấp khi triển khai. [Triển khai bằng Vercel CLI](https://vercel.com/docs/cli/deploying-from-cli)

Trong **Settings → Environment Variables** của Vercel, thêm hai biến Apps Script cho **Production**. Lưu `GOOGLE_SHEETS_WEBHOOK_SECRET` dưới dạng **Secret**. Triển khai lại để áp dụng. [Biến môi trường trên Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables)

Giới hạn gửi dùng bộ nhớ của từng instance. Apps Script kiểm tra **Mã phản hồi** trước khi ghi để những lần gửi lại cùng nội dung dùng chung một dòng.

`npm start` vẫn dùng để chạy local với biến môi trường trong `.env`. Bản build thu gọn CSS và JavaScript, rồi tạo tên theo hash cho các tài nguyên cục bộ để trình duyệt lưu đệm.

## Kiểm tra

```bash
npm test
```

Bài kiểm thử dùng Apps Script giả lập để kiểm tra dữ liệu từng cột, lỗi khi ghi, gửi lại, đầu vào sai và giới hạn gửi. Sau khi triển khai Apps Script, gửi một RSVP thử từ trang và kiểm tra dòng mới trong tab `RSVP`.
