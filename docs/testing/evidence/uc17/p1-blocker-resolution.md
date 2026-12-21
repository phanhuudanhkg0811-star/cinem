# UC17 P1 – Kết quả xử lý blocker

Ngày thực hiện: 2026-12-12
Trạng thái tại thời điểm ghi nhận: **Hoàn tất P1**. P2–P7 được ghi nhận ở
các evidence sau trong cùng thư mục.

## Phạm vi đã xử lý

- Optimizer dùng mẫu số showtime thực tế theo ngày địa phương
  `Asia/Ho_Chi_Minh`, trên tất cả phòng; loại `CANCELLED`, giữ locked và
  áp dụng cap final-state `max(1, floor(N / 2))`.
- Apply kiểm tra lại daily cap từ database hiện tại trước khi tạo suất.
- Apply khóa các phòng active theo thứ tự ổn định để giảm race giữa các batch.
- Batch Apply vẫn đi qua UC14 trong một transaction; lỗi item làm rollback toàn
  bộ batch.
- Proposal response được kiểm tra week/date/time/overnight/opening/closing trước
  khi đưa ra frontend.
- Optimizer fail-closed với candidate ngoài tuần, trước 08:00, sai format,
  không thể kết thúc trước 01:00 hoặc bị spill sang ngày kế tiếp.
- Query showtime history dùng mốc midnight local đúng timezone.
- Giữ authorization UC17 ở `ROLE_ADMIN`; `ROLE_STAFF` bị từ chối.
- Frontend mock phản ánh cap daily và phân biệt lỗi Apply backend; mock không
  được xem là bằng chứng persistence production.

## Kết quả kiểm thử

| Khu vực | Lệnh | Kết quả |
|---|---|---:|
| ML optimizer/API/query | `.\\.venv\\Scripts\\python.exe -m unittest discover -s ML/tests -t . -v` | 28 passed |
| Frontend | `npm.cmd test -- --run` | 52 passed |
| Backend P1 mục tiêu | `mvnw.cmd "-Dtest=ShowtimeOptimizationControllerTest,AIShowtimeOptimizerServiceImplTest,ShowtimeDailyCapPolicyTest,ScheduleProposalContractValidatorTest" test -B` | 18 passed |
| Backend Apply/rollback integration | `mvnw.cmd "-Dtest=AIShowtimeOptimizerServiceImplIntegrationTest" test -B` | 5 passed |
| Tracked diff hygiene | `git diff --check` | Không báo lỗi |

Các integration test dùng fixture ở ngày tương lai và dọn fixture sau test;
không reset volume hoặc xóa database. P2, P3, live E2E và evidence production
chưa được thực hiện.
