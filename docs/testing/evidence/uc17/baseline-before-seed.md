# UC17 – Mốc dữ liệu trước khi thay seed lịch sử (T1.1)

**Ngày đo:** 04/12/2026 · **Nhánh:** `feat/db-uc17-history-seed` (từ `dev` @ `2830959`)
**Dữ liệu:** `supabase/seeds/demo-data.sql` + `supabase/seeds/analytics-history.sql` (bản 56 ngày)
→ `analytics-history: seeded 672 showtimes, 5199 orders`

## Phòng chiếu
| Phòng | Loại | `total_seats` | Ghế `is_active` |
|---|---|---|---|
| 1 | ROOM_IMAX | 40 | 40 |
| 2 | ROOM_2D | 30 | 30 |
| 3 | ROOM_3D | 24 | 24 |

`total_seats` = số ghế hoạt động → target ML dùng đúng định nghĩa occupancy của UC18 (`RevenueAnalyticsQueries`).

## KPI 7 ngày gần nhất (định nghĩa UC18)
| Chỉ số | Giá trị |
|---|---|
| Vé bán (`ISSUED`/`CHECKED_IN`, đơn `PAID`) | 1.549 |
| Tổng ghế các suất | 2.826 |
| **Occupancy** | **54,8%** |
| Doanh thu ghế (`seat_subtotal`) | 148.490.000 ₫ |
| Doanh thu F&B | 30.935.000 ₫ |

## Occupancy theo khung giờ (toàn bộ 56 ngày)
| Khung | Occupancy | Số suất |
|---|---|---|
| 10:00 | 30,0% | 168 |
| 14:00 | 50,1% | 168 |
| 18:30 | 84,4% | 168 |
| 21:30 | 64,9% | 168 |

## Top phim theo doanh thu vé (7 ngày)
| Phim | Doanh thu | Số suất |
|---|---|---|
| Dune 2 | 65.640.000 ₫ | 29 |
| Quật Mộ Trùng Ma | 34.840.000 ₫ | 29 |
| Mai | 6.750.000 ₫ | 5 |
| Conan | 6.030.000 ₫ | 5 |
| Kung Fu Panda 4 | 5.310.000 ₫ | 5 |

Dune/Quật Mộ chiếm phần lớn vì phòng IMAX/3D chỉ chọn phim có định dạng tương ứng, không phải do độ hot.

## Lỗi nghiệp vụ trong seed cũ: suất chiếu trước ngày khởi chiếu
| Phim | `release_date` | Suất sớm nhất | Suất trước ngày khởi chiếu |
|---|---|---|---|
| Dune 2 | 2026-11-19 | 2026-10-09 | 197 |
| Conan | 2026-11-24 | 2026-10-09 | 37 |
| Mai | 2026-11-26 | 2026-10-09 | 38 |
| Quật Mộ Trùng Ma | 2026-11-29 | 2026-10-09 | 245 |
| Kung Fu Panda 4 | 2026-12-02 | 2026-10-10 | 43 |
| **Tổng** | | | **560 / 672 (83%)** |

## Ngưỡng chấp nhận sau khi thay seed (T1.9)
- Occupancy 7 ngày: 40–60%.
- Có doanh thu ghế và F&B trong 7 ngày.
- Top phim phân hóa theo độ hot (không chỉ theo định dạng phòng).
- 0 suất trước `release_date`.
