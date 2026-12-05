# UC17 – Kiểm tra seed lịch sử mới (T1.7, T1.9)

**Ngày chạy:** 04/12/2026 · **Nhánh:** `feat/db-uc17-history-seed`
**Kết quả seed:** `analytics-history: seeded 1440 showtimes, 10151 orders` (120 ngày × 3 phòng × 4 khung).
So sánh với mốc trước khi sửa: [`baseline-before-seed.md`](baseline-before-seed.md).

**Xác nhận lại ngày 05/12/2026:** seed thật tạo 1.440 suất và 10.177 đơn; pgTAP chạy 7/7 test thành công.

## Test toàn vẹn dữ liệu (`supabase/tests/database/uc17_history_seed.test.sql`)
Chạy bằng pgTAP thật qua `npx supabase test db` trên Supabase local PostgreSQL (7/7 test pass).

| Kiểm tra | Seed cũ (56 ngày) | Seed mới |
|---|---|---|
| Không suất trước ngày khởi chiếu | **FAIL (560)** | ok |
| Không trùng phòng (tính buffer 15') | **FAIL (67)** | ok |
| Kết thúc + buffer trước 01:00 | ok | ok |
| Vé ≤ số ghế | ok | ok |
| Mọi suất lịch sử ở quá khứ | ok | ok |
| Phim 9001–9010 là `ARCHIVED` | ok | ok |
| Mỗi ngày ≥ 2 phim khác nhau | ok | ok |

Seed cũ có 67 cặp suất trùng phòng: phim dài (Dune 166') chiếu 18:30 đè lên suất 21:30.

## Tính tái lập & idempotent
- Hai lần chạy (cleanup → seed) cho cùng mã băm `md5(movie|room|start|vé)` = `accf2585…568b` (cùng ngày chạy).
- Chạy lần hai khi đã có dữ liệu: `HIST- data already present, skipping`.

## KPI UC18 (API thật `GET /api/v1/admin/analytics/dashboard`, khoảng 28/11–04/12)
| Chỉ số | Giá trị | Ngưỡng |
|---|---|---|
| Occupancy | **50,9%** | 40–60% ✅ |
| Doanh thu vé | 112.130.000 ₫ | > 0 ✅ |
| Doanh thu F&B | 21.265.600 ₫ | > 0 ✅ |
| Vé bán | 1.030 | — |
| Top phim | Dune 2 (588 vé), Quật Mộ Trùng Ma, … | phân hóa ✅ |

## Occupancy theo khung giờ (toàn bộ 120 ngày)
| Khung | Seed cũ | Seed mới | Số suất |
|---|---|---|---|
| 10:00 | 30,0% | 35,5% | 360 |
| 14:00 | 50,1% | 44,5% | 360 |
| 18:30 | 84,4% | 68,0% | 360 |
| 21:30 (+ 21:35 do lùi giờ sau phim dài) | 64,9% | 56,8% / 74,2% | 341 + 19 |

## Phim lịch sử theo độ hot (ẩn) – số suất và occupancy trung bình
| Phim | hype | Suất | Occupancy |
|---|---|---|---|
| 9005 Mật Lệnh Đỏ | +0.15 | 186 | 0,64 |
| 9001 Biên Giới Sao Hỏa | +0.10 | 179 | 0,55 |
| 9010 Cười Lên Nào Sếp Ơi | −0.12 | 51 | 0,32 |
| 9004 Hẹn Em Mùa Hạ | −0.10 | 58 | 0,36 |

## Hiển thị phía khách hàng
`GET /api/v1/movies` và `GET /api/v1/movies/recommended` không trả về phim 9001–9010 (vẫn 8 phim demo).

## Lưu ý cho người phụ trách khác
- **RAG (UC06):** `RAG/database.py` đã bổ sung lọc `status <> 'ARCHIVED'`; test Python xác nhận phim 9001–9010 không thành document RAG.
- **Admin `/admin/movies`:** 10 phim `ARCHIVED` hiển thị trong danh sách quản trị (đúng nghiệp vụ "phim đã kết thúc").
