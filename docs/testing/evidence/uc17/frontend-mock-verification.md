# UC17 – Phạm vi xác minh frontend mock

## Mục đích

Tài liệu này ghi rõ phạm vi của chế độ mock khi kiểm thử giao diện **Gợi ý AI**
(UC17), đồng thời phân biệt việc kiểm thử panel với kiểm thử luồng tích hợp sang
tab **Lịch chiếu** (UC14).

## Cấu hình kiểm thử

```env
VITE_MOCK_UC17=true
```

Với cấu hình này, `showtimeOptimizationService.js` dùng
`showtimeOptimizationMock.js` cho các thao tác đề xuất và Apply của UC17.

## Luồng đã được mock

Có thể kiểm tra các thao tác sau mà không cần backend UC17:

1. Tạo đề xuất lịch chiếu.
2. Chọn hoặc bỏ chọn các suất chiếu.
3. Bấm **Apply**.
4. Nhận thông báo Apply thành công.
5. Tạo đề xuất lại và thấy các suất vừa Apply được đánh dấu `locked`.

Các suất vừa Apply được lưu trong bộ nhớ JavaScript của frontend thông qua
`appliedShowtimes`. Đây là dữ liệu tạm thời của phiên chạy frontend, không phải
dữ liệu đã được ghi vào PostgreSQL.

## Giới hạn khi kiểm tra tab Lịch chiếu

Tab **Lịch chiếu** vẫn dùng `catalogService.getSchedule()` để gọi endpoint
backend thật:

```text
GET /v1/showtimes/schedule?date=YYYY-MM-DD
```

Endpoint này đọc các suất chiếu trong database. Trong mock mode, thao tác Apply
chỉ cập nhật bộ nhớ mock của UC17 và không tạo bản ghi showtime trong database.
Vì vậy có thể xảy ra kết quả sau:

```text
UC17 mock Apply thành công
→ panel báo đã áp dụng
→ chuyển sang tab Lịch chiếu
→ lịch gọi backend thật
→ suất mock không xuất hiện
```

Đây là giới hạn của mock và là một **verification gap** (khoảng trống xác minh
luồng tích hợp), không phải bằng chứng cho thấy backend production tạo suất bị
lỗi.

Ngoài ra, vì state mock chỉ nằm trong bộ nhớ frontend, việc tải lại trang sẽ
không được xem là cách xác minh persistence (khả năng lưu bền vững).

## Phân loại kết quả kiểm thử

| Phạm vi | Kết luận |
|---|---|
| UC17 mock: tạo đề xuất, chọn suất, Apply, đánh dấu `locked` | Có thể xác minh bằng mock |
| UC17 mock Apply → suất xuất hiện trong tab UC14 | Chưa xác minh được bằng mock hiện tại |
| UC17 production → backend tạo showtime → UC14 đọc lại từ database | Phải kiểm thử với `VITE_MOCK_UC17=false` và backend/database đang chạy |

## Cách ghi trong báo cáo hoặc demo

Nên ghi kết quả mock như sau:

> UC17 mock panel: đã kiểm tra tạo đề xuất và Apply thành công. Chế độ mock chỉ
> lưu trạng thái trong frontend; tab Lịch chiếu vẫn đọc dữ liệu từ backend thật.
> Do đó luồng UC17 → UC14 chưa được xác minh trong mock mode.

Không nên ghi rằng mock mode đã chứng minh suất mới được tạo và hiển thị thành
công trong UC14.

## Điều kiện để xác minh end-to-end

Để kiểm tra đầy đủ luồng UC17 → UC14, cần tắt mock, chạy backend UC17 và
database, sau đó:

1. Tạo đề xuất cho một tuần hợp lệ.
2. Chọn một hoặc nhiều suất.
3. Bấm **Apply**.
4. Mở hoặc tải lại tab **Lịch chiếu**.
5. Kiểm tra suất mới xuất hiện từ dữ liệu backend.

Việc làm cho suất mock cũng xuất hiện trong tab Lịch chiếu là một thay đổi code
riêng: cần bổ sung một mock store dùng chung cho `applySchedule()` và
`catalogService.getSchedule()`.
