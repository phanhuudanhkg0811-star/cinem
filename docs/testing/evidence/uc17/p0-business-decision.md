# UC17 P0 – Quyết định nghiệp vụ

Ngày duyệt: 2026-12-12
Trạng thái: **Đã duyệt P0**

## Phạm vi quyết định

Biên bản này chốt các quy tắc nghiệp vụ cần thiết trước khi bắt đầu P1
(sửa blocker) và các bước tích hợp P3–P7. Việc duyệt này không cho phép reset
volume, xóa database, migration, seed hoặc thay đổi authorization.

## Rule cap 50%

Với mỗi ngày địa phương `d` theo timezone `Asia/Ho_Chi_Minh`:

```text
N(d) = số showtime có ngày bắt đầu local là d,
       status khác CANCELLED,
       trên tất cả các phòng,
       gồm showtime locked hiện có và showtime được chọn để Apply.
```

- Với mọi final state của ngày, cap của mỗi movie là
  `max(1, floor(N(d) / 2))`; không có single-movie exception.
- Các showtime bị bỏ chọn khỏi proposal không được tính vào trạng thái cuối.
- Locked showtime vẫn tính vào mẫu số và được giữ nguyên.
- Locked showtime đã vượt cap được grandfathered; không được thêm showtime
  mới cho movie đó.
- Apply phải tính lại rule trên lịch hiện tại trong transaction, không tin
  tuyệt đối vào proposal cũ.
- Mẫu số là toàn bộ các phòng trong cùng ngày, không tính riêng từng phòng.

### Ví dụ chuẩn

| Trạng thái ngày | N(d) | Cap | Kết quả |
|---|---:|---:|---|
| Movie A 2 suất, Movie B 2 suất | 4 | 2 | Hợp lệ |
| Movie A 3 suất, Movie B 2 suất | 5 | 2 | Movie A vượt cap |
| Có 3 suất locked của Movie A, thêm Movie B | 4 | 2 | Giữ A; chỉ được thêm B nếu B không vượt cap |
| Một suất CANCELLED | Không tính | — | Không ảnh hưởng cap |

## Actor và quyền truy cập

- Actor nghiệp vụ của UC17 là **Cinema Manager**, nhưng contract triển khai
  hiện tại ánh xạ actor này vào `ROLE_ADMIN`.
- Actor hợp lệ cho E2E chính là `admin@cinem.vn`.
- `manager@cinem.vn` hiện có `ROLE_STAFF`, không phải actor hợp lệ của UC17.
  Tài khoản này chỉ được dùng trong negative RBAC test và phải bị từ chối
  với HTTP `403` khi gọi các endpoint UC17.
- Không tự động đổi `manager@cinem.vn` thành `ROLE_ADMIN` và không mở rộng
  `@PreAuthAdmin` trong P1 nếu chưa có quyết định nghiệp vụ mới.

## Tiêu chí kết thúc P0

- Cap được chốt theo final-state:
  `max(1, floor(N(d) / 2))`, áp dụng cho cả ngày chỉ có một movie.
- Locked, CANCELLED, timezone và phạm vi toàn bộ phòng đã được chốt.
- `ROLE_ADMIN` là actor được phép; `ROLE_STAFF` bị từ chối.
- P4 dùng `admin@cinem.vn`; P4/P5 có negative RBAC case cho
  `manager@cinem.vn`.
- Tài liệu này chỉ đóng băng quyết định P0; trạng thái P1–P7 hiện tại được
  theo dõi trong các evidence tương ứng và release-gate của UC17.
