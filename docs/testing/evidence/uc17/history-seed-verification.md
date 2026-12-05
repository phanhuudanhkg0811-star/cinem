# UC17 – Kiểm tra seed lịch sử (T1.5, T1.7)

**Ngày chạy:** 05/12/2026 · **Nhánh:** `fix/db-uc17-seed-followups`
**Kết quả seed:** `analytics-history: seeded 1440 showtimes, 10177 orders` (120 ngày × 3 phòng × 4 khung).
Database local: Docker `cinem-postgres`, chạy hướng dẫn cleanup ở đầu `analytics-history.sql` rồi chạy seed.
Seed tính ngày tương đối theo ngày chạy, nên số liệu chạy vào ngày khác sẽ lệch nhẹ.

## Test toàn vẹn dữ liệu (`supabase/tests/database/uc17_history_seed.test.sql`)
Đạt 7/7 trên Supabase local khi chạy bằng pgTAP thật qua `npx supabase test db`. Container Docker local chưa cài
pgTAP: tại đó test được chạy với các hàm `plan`/`is`/`ok` thay thế tạm trong `pg_temp`, và cũng đạt 7/7.

| Kiểm tra | Kết quả |
|---|---|
| Không suất trước ngày khởi chiếu | ok |
| Không trùng phòng (tính buffer 15') | ok |
| Kết thúc + buffer trước 01:00 | ok |
| Vé ≤ số ghế đang hoạt động (`physical_seats.is_active`) | ok |
| Mọi suất lịch sử ở quá khứ | ok |
| Phim 9001–9010 là `ARCHIVED` | ok |
| Mỗi ngày ≥ 2 phim khác nhau | ok |

Kiểm tra "vé ≤ ghế hoạt động" đã được thử ngược: tắt 12 ghế phòng 3 (trong transaction rồi rollback) thì test báo
120 suất vi phạm.

## Tính tái lập & idempotent
- Mã băm `md5(movie|room|start|vé)` của lần chạy 05/12: `a477cb45…d1ad4`. Chạy cleanup → seed hai lần trong cùng một
  ngày cho cùng mã băm (`setseed(0.42)`; đã kiểm tra hai lần chạy ngày 04/12).
- Chạy lần hai khi đã có dữ liệu: `HIST- data already present, skipping`.

## KPI UC18 (API thật `GET /api/v1/admin/analytics/dashboard?from=2026-11-28&to=2026-12-04`)
| Chỉ số | Giá trị | Ngưỡng |
|---|---|---|
| Occupancy | **57,2%** | 40–60% ✅ |
| Doanh thu vé | 141.668.000 ₫ | > 0 ✅ |
| Doanh thu F&B | 29.145.400 ₫ | > 0 ✅ |
| Tổng doanh thu | 170.813.400 ₫ | — |
| Vé bán (theo ngày mua) | 1.306 | — |
| Đơn F&B | 227 | — |
| Top phim | Dune 2 (759 vé), Quật Mộ Trùng Ma (211), Mai (151), Conan (143), Cười Lên Nào Sếp Ơi (24) | phân hóa ✅ |

![Dashboard UC18 trên seed lịch sử, 28/11–04/12/2026](history-seed-dashboard-7d.png)

Ảnh được chụp tự động bằng Chrome headless trên stack local (backend `:8080`, frontend `:5173`), với khoảng ngày
28/11–04/12. Số trên ảnh trùng với bảng KPI ở trên.

## Occupancy theo khung giờ (toàn bộ 120 ngày, mẫu số = ghế `is_active`)
| Khung | Occupancy | Số suất |
|---|---|---|
| 10:00 | 36,7% | 360 |
| 14:00 | 46,2% | 360 |
| 18:30 | 69,6% | 360 |
| 21:30 (+ 21:35 do lùi giờ sau phim dài) | 58,9% / 75,9% | 341 + 19 |

## Phim lịch sử theo độ hot (ẩn) – số suất và occupancy trung bình
| Phim | hype | Suất | Occupancy |
|---|---|---|---|
| 9005 Mật Lệnh Đỏ | +0.15 | 185 | 0,64 |
| 9001 Biên Giới Sao Hỏa | +0.10 | 175 | 0,55 |
| 9004 Hẹn Em Mùa Hạ | −0.10 | 64 | 0,37 |
| 9010 Cười Lên Nào Sếp Ơi | −0.12 | 54 | 0,30 |

## Hiển thị phía khách hàng
Không trả về phim 9001–9010: `GET /api/v1/movies` trả 8 phim demo (id 1–8), `GET /api/v1/movies/recommended` trả 4 phim.

## Lưu ý cho người phụ trách khác
- **RAG (UC06):** `RAG/database.py` đã bổ sung lọc `status <> 'ARCHIVED'`; test Python xác nhận phim 9001–9010 không thành document RAG.
- **Admin `/admin/movies`:** 10 phim `ARCHIVED` hiển thị trong danh sách quản trị (đúng nghiệp vụ "phim đã kết thúc").
- **Dashboard UC18:** phim `ARCHIVED` vẫn có thể xuất hiện trong top phim nếu vé của nó được mua trong khoảng ngày đang xem
  (vd 9010 ở hạng 5 khoảng 28/11–04/12). Đây là đúng nghiệp vụ, vì dashboard đếm doanh thu đã phát sinh.
