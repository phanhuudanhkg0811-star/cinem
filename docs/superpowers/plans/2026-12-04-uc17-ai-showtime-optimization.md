# UC17 – AI Showtime Optimization · Plan đầu việc chi tiết

**Base branch:** `dev` · **PR target:** `dev` · **Deadline dự án:** 12/12/2026
**Bounded context:** `RevenueOptimization` (`com.example.cinem.revenue`), contract UC17 ở mục "AI Showtime Optimization contract (UC17)" của `revenue/README.md`.
**Actor:** Cinema Manager, hiện thực bằng `ROLE_ADMIN` (`@PreAuthAdmin`), đồng nhất với UC11–UC14 và UC18. **Đã chốt.**
**Dữ liệu:** seed lịch sử `supabase/seeds/analytics-history.sql`: 120 ngày, 10 phim `ARCHIVED` (id 9001–9010), đặc tả ở mục 4b.
**Kiến trúc serving:** lai Java + FastAPI (G7, mục 4a). Java giữ cửa vào và `/apply`; dự báo + xếp lịch chạy trong service Python `uc17-forecast`.

> **Current implementation note (2026-12-13):** This file is the original
> implementation plan, not the current execution checklist. P0–P7 are complete
> on the current branch. The approved daily movie cap is the final-state rule
> `max(1, floor(N / 2))` for every final state, including a day with one movie;
> there is no single-movie exemption. The live environment was prepared and
> tested without resetting Docker volumes or deleting database rows. Use
> `docs/testing/evidence/uc17/` and `p7-release-gate.md` for current results.

> **Current implementation update (2026-12-14):** The original T3.5 Greedy
> proposal design was superseded by CP-SAT as the primary scheduler. CP-SAT now
> chooses the number and assignment of new showtimes from all valid candidates;
> Greedy is retained only as a fallback. The current contract is maintained in
> `docs/requirements/use-cases.md` and `ML/README.md`.

**Mục tiêu:** Admin chọn một tuần → model ML dự báo tỷ lệ lấp đầy cho từng (phim, phòng, ngày, khung giờ) →
bộ tối ưu đề xuất lịch có doanh thu kỳ vọng cao nhất, tuân thủ UC14 → Admin duyệt và áp dụng → suất chiếu
được tạo qua đúng luồng UC14.

---

## 1. Nguyên tắc giảm ảnh hưởng

1. **Thêm mới thay vì sửa.** Mọi logic UC17 nằm trong file mới: `revenue/**` (phần UC17), `ML/**`, component FE mới.
2. **Đọc qua query riêng, ghi qua service public.** Đọc catalog/ticketing bằng native query chỉ-đọc trong `revenue`.
   Tạo suất chiếu chỉ qua `ShowtimeSchedulingService.create()`.
3. **Dùng lại, không chỉnh:** `@PreAuthAdmin`, `ScheduleItemDTO`, `ConflictException`, key `cinem.gemini.api-key`.
4. **Sửa file người khác ở mức tối thiểu**, chỉ ở những dòng liệt kê trong mục 2, và PR phải có chủ file review.
5. **Không đổi:** schema, role, cấu hình app (`application*.properties`), CI, `.gitignore` gốc.
   **Ngoại lệ đã duyệt (G7):** thêm service `uc17-forecast` vào `docker-compose.yml`.

---

## 2. Ngân sách ảnh hưởng

### 2.1 File hiện có sẽ bị sửa (toàn bộ danh sách)
| File | Chủ file | Phạm vi sửa | PR |
|---|---|---|---|
| `supabase/seeds/analytics-history.sql` | duckyne1404 | Seed lịch sử 120 ngày: comment đầu file; khối 10 phim `ARCHIVED`; lịch ngày đặc biệt; khối "1. Showtime plan" (chọn phim + công thức lấp đầy). Giữ marker `HIST-` và logic vé/đơn/F&B (bước 2–6) theo UC18 | PR-1 |
| `Makefile` | Lead | 1 dòng mô tả target `db-seed-analytics`: lịch sử 120 ngày cho UC18 và UC17 | PR-1 |
| `README.md` (gốc) | Lead | 1 dòng bảng lệnh `make db-seed-analytics`: "Load 120 days of analytics history" | PR-1 follow-up |
| `docs/requirements/use-cases.md` | Chung | **Thêm** mục "UC17" ở phần đặc tả chi tiết; không sửa mục khác | PR-2 |
| `docs/api/api-specification.md` | Chung | Thay 1 dòng (`:127`) bằng 4 dòng endpoint | PR-2 |
| `cinem-backend/.../revenue/README.md` | Chung (revenue) | Dòng mô tả seed lịch sử (120 ngày, PR-1 follow-up); thay mục "Planned (UC17, not built)" (PR-2) | PR-1, PR-2 |
| `ticket-frontend/src/pages/admin/AdminShowtimesPage.jsx` | vancuong2703 | Thêm state tab + thanh tab + render `<ShowtimeOptimizationPanel/>` (~15 dòng) | PR-3 |
| `ticket-frontend/src/services/README.md` | Chung | Document `showtimeOptimizationService.js` and the frontend-memory mock boundary | PR-3 |
| `docs/REMAINING_USE_CASES_PLAN.md` | Lead | Tick checklist UC17 + dòng trạng thái | PR-3 |
| `RAG/database.py` (UC06) | Người phụ trách UC06 | Thêm điều kiện `WHERE m.status <> 'ARCHIVED'` vào câu SQL đọc phim (1 dòng) + test tương ứng trong `RAG/tests/`. **Lead cho phép (G6)** | PR-1 |
| `supabase/config.toml` | Lead | Thêm khối `[db.seed]` (`sql_paths = ["./seeds/demo-data.sql"]`); đổi `[inbucket]` → `[local_smtp]` theo Supabase CLI mới. Cần để chạy `npx supabase test db` (pgTAP thật) | PR-1 follow-up |
| `supabase/seed.sql` | Lead | Chỉ sửa comment: ghi rõ là entrypoint psql cũ, CLI dùng `[db.seed].sql_paths` | PR-1 follow-up |
| `supabase/README.md` | Lead | Mô tả cách CLI đọc seed; `analytics-history.sql` nạp riêng qua `make db-seed-analytics` | PR-1 follow-up |
| `.gitignore` (gốc) | Lead | Thêm 2 dòng bỏ qua thư mục runtime của Supabase CLI (`supabase/.branches/`, `supabase/.temp/`) | PR-1 follow-up |
| `docker-compose.yml` | Lead | Thêm service `uc17-forecast` (build `./ML`, không publish port) + 1 biến `UC17_BASE_URL` cho `backend`. **G7** | PR-2b |
| `docs/requirements/use-cases.md` (UC17) | Chung | Precondition và alt flow "Model Not Loaded" → service dự báo không truy cập được (G7) | PR-2b |

### 2.2 Cam kết không đụng tới
`Role.java`, `common/security/**`, `catalog/**`, `engagement/**`, `ticketing/**`, `identity/**`,
`supabase/migrations/**`, `supabase/seeds/demo-data.sql`, `application*.properties`,
`.github/workflows/**`, `.gitignore` (gốc, ngoại trừ 2 dòng Supabase CLI ở mục 2.1), `AppRoutes.jsx`, `AdminLayout.jsx`, `mockData.js`, `admin.css`.

---

## 3. Gate 0 — Thống nhất với nhóm (chặn PR liên quan)

| # | Hỏi ai | Câu hỏi | Chặn | Nếu "không" |
|---|---|---|---|---|
| G1 | Lead + duckyne1404 | Cho sửa `analytics-history.sql` trong phạm vi mục 2.1, giữ contract UC18 (T1.7)? | PR-1, PR-2 | Đã đồng ý (mục 8), không còn phương án dự phòng. Không tạo seed thứ hai ghi vào cùng bảng |
| G2 | vancuong2703 + FE lead | Cho thêm tab "Gợi ý AI" vào `AdminShowtimesPage` (~15 dòng)? | PR-3 | Route riêng, chạm `AppRoutes.jsx` + `AdminLayout.jsx` thay vì trang UC14 |
| G4 | Lead | Chia 3 PR (db → be → fe)? | — | Gộp 1 PR, giữ thứ tự commit |
| G5 | Lead | Có người làm FE song song theo contract mock? | — | UC17 tự làm FE sau BE |
| G7 | Lead + nhóm | Đổi serving sang lai Java + FastAPI và thêm service `uc17-forecast` vào `docker-compose.yml`? | PR-2b | Đã chọn hybrid Java + FastAPI: Java giữ auth/apply, FastAPI giữ model/optimizer |

**Tin nhắn mẫu gửi nhóm:**
> UC17 (AI Showtime Optimization) mình làm theo nguyên tắc chỉ thêm file mới trong `revenue/`, `ML/` và 1 component FE.
> Cần mọi người xác nhận 3 việc chạm file của người khác:
> (1) @duckyne1404: `analytics-history.sql` là seed lịch sử 120 ngày dùng chung cho UC17/UC18 (10 phim ARCHIVED, công thức lấp đầy có ảnh hưởng của phim/thể loại; giữ marker HIST-, logic đơn/F&B và KPI dashboard trong ngưỡng).
> (2) @vancuong2703: thêm tab "Gợi ý AI" vào `AdminShowtimesPage` (~15 dòng, UI nằm trong component riêng). Nút "Áp dụng" gọi `ShowtimeSchedulingService.create()`, không sửa logic UC14.
> (3) Lead: chia 3 PR db/be/fe; actor UC17 = ROLE_ADMIN như UC11–UC14.

---

## 4. Contract API (đã chốt ở T0.4, FE mock theo đây)

Nguồn chính: mục "AI Showtime Optimization contract (UC17)" trong `revenue/README.md`. Mục này tóm tắt và ghi lý do.

Base `/api/v1/admin/ai/schedule-optimization`, `@PreAuthAdmin`. Mọi response bọc trong `ApiResponse { success, message, data, timestamp }`.

| Method | Path | Input | `data` |
|---|---|---|---|
| `POST` | `/propose` | `{ "weekStart": "2026-12-14" }` (thứ Hai, không trước tuần hiện tại) | `ScheduleProposalDTO` |
| `POST` | `/apply` | `{ "items": [{ "movieId": 1, "roomId": 2, "date": "2026-12-19", "startTime": "18:30", "basePrice": 100000 }] }` (1–200 item) | `ScheduleItemDTO[]` (DTO sẵn có của UC14) |
| `GET` | `/heatmap?days=28` | `days` 7–120, mặc định 28 | `{ "cells": [{ "dayOfWeek": 6, "slot": "18:30", "avgOccupancy": 0.82, "samples": 24 }] }` (ISO: 1 = thứ Hai) |
| `GET` | `/model` | — | `{ "ready": true, "version": "…", "trainedAt": "…", "maeTest": 0.05, "maeBaseline": 0.12 }` (`ready:false` thì các trường còn lại null) |

```json
{
  "weekStart": "2026-12-14",
  "modelVersion": "2026-12-05",
  "items": [{
    "showtimeId": null,
    "movieId": 1, "movieTitle": "…", "roomId": 2, "roomName": "…", "format": "2D",
    "date": "2026-12-19", "startTime": "18:30",
    "startAt": "2026-12-19T11:30:00Z", "endAt": "2026-12-19T14:16:00Z",
    "basePrice": 100000,
    "predictedOccupancy": 0.91, "expectedRevenue": 4368000,
    "topFactors": [{ "label": "Cuối tuần × 18:30", "contribution": 0.12 }],
    "locked": false
  }],
  "totalExpectedRevenue": 0, "baselineExpectedRevenue": 0, "upliftPercent": 0.0,
  "warnings": [],
  "explanation": null
}
```

- **Item apply dùng đúng `CreateShowtimeRequest` của UC14** (`date` + `startTime` giờ Việt Nam + `basePrice`), nên
  backend chuyển thẳng vào `ShowtimeSchedulingService.create()`, không tự đổi múi giờ. FE lấy 5 trường này từ item đề xuất.
- `basePrice` = giá ghế STANDARD theo loại phòng trong ma trận giá, giống form UC14 đang làm.
- `locked = true`: suất đã có (`showtimeId` khác null), chỉ hiển thị, không gửi lại khi apply. Tổng và uplift chỉ tính
  suất mới; baseline xếp xoay vòng vào cùng các ô trống.
- Tuần hiện tại: bỏ qua các khung đã bắt đầu (`create()` từ chối suất quá khứ).
- **Occupancy UC17** = vé / ghế `is_active`. Bằng với UC18 (chia cho `total_seats`), vì backend luôn giữ `total_seats` = số ghế không BLOCKED; UC17 đếm trực tiếp từ ghế để không phụ thuộc vào cột tính sẵn.

| Mã | Khi nào |
|---|---|
| `400` | Validate sai; ở `/apply`: một item vi phạm luật UC14 (quá khứ, trước 08:00, sau 01:00, phòng bảo trì, phim ARCHIVED/chưa khởi chiếu, sai định dạng) |
| `403` | Không có `ROLE_ADMIN` |
| `404` | `/apply`: phim hoặc phòng của item không còn tồn tại |
| `409` | `/apply`: trùng phòng (tính buffer 15') |
| `503` | `/propose`, `/heatmap` khi service `uc17-forecast` không truy cập được, quá thời gian, hoặc chưa nạp model (`/model` vẫn trả `ready:false`) |

`/apply` là all-or-nothing: 400, 404 hay 409 đều rollback toàn bộ, `message` ghi rõ suất lỗi
(`Suất 3/42 (Phòng 2, 19/12 18:30): …`). 503 dùng exception riêng của UC17 và `@ExceptionHandler` đặt trong
controller UC17, vì handler `Exception` chung trong `GlobalExceptionHandler` biến `ResponseStatusException` thành 500
(không sửa `common/`).

## 4a. Kiến trúc serving (đã chốt ở G7, 06/12)

```
Frontend ──► Java backend  /api/v1/admin/ai/schedule-optimization   (contract mục 4 giữ nguyên)
              ├─ /apply    → Java: @Transactional, lặp ShowtimeSchedulingService.create()
              └─ /propose, /heatmap, /model → HTTP ──► uc17-forecast (FastAPI, :8002, chỉ mạng nội bộ compose)
                                                        ├─ queries.py    SQL chỉ-đọc
                                                        ├─ features.py   dùng lại build_features()
                                                        ├─ predictor.py  hệ số trong ML/models/uc17-demand-model.json
                                                        └─ optimizer.py  greedy
```

- **Lý do:** train và serving dùng chung `ML/uc17/features.py`, nên không còn rủi ro "feature Python ≠ Java" và không
  cần golden test; người làm UC17 giữ được phần ML/optimizer bằng Python.
- **Java vẫn giữ:** xác thực (`@PreAuthAdmin`, JWT), validate input, `/apply` qua UC14 (không chép luật UC14 sang Python).
- **Service Python** không có xác thực, nên **không publish port** trong compose; chỉ `backend` gọi qua mạng nội bộ.
  Khi dev ngoài Docker: `uvicorn` bind `127.0.0.1:8002`.
- **Cấu hình:** Java đọc `@Value("${UC17_BASE_URL:http://localhost:8002}")`, không sửa `application*.properties`.
  Python đọc DB qua `UC17_DATABASE_URL` hoặc `POSTGRES_*` (như notebook).
- **Lịch ngày đặc biệt:** service truyền `specialDays` trong model JSON vào `build_features()`, để dùng đúng lịch lúc train.
- **JSON nội bộ:** service trả đúng hình dạng `data` của contract (camelCase); Java chỉ bọc `ApiResponse`.

---

## 4b. Đặc tả sinh dữ liệu (input cho T1.1–T1.3)

### Dữ kiện nền đã xác minh (`demo-data.sql`)
| id | Phim | Thể loại (genre_id) | Tuổi | Khởi chiếu |
|---|---|---|---|---|
| 1 | Dune 2 (166') | Hành động 1, KHVT 2, Phiêu lưu 8 | T16 | −15 ngày |
| 2 | Conan (110') | Hoạt hình 3, Trinh thám 9, Phiêu lưu 8 | K | −10 ngày |
| 3 | Mai (131') | Tình cảm 5, Tâm lý 7 | T18 | −8 ngày |
| 4 | Quật Mộ Trùng Ma (134') | Kinh dị 4, Trinh thám 9 | T18 | −5 ngày |
| 5 | Kung Fu Panda 4 (94') | Hoạt hình 3, Hài 6, Hành động 1 | P | −2 ngày |
| 6–8 | COMING_SOON | — | — | tương lai → **không** dùng trong lịch sử |

Thể loại: 1 Hành động · 2 KHVT · 3 Hoạt hình · 4 Kinh dị · 5 Tình cảm · 6 Hài · 7 Tâm lý · 8 Phiêu lưu · 9 Trinh thám · 10 Gia đình.
Postgres: docker `pg16`, Supabase `major_version = 15` → **không dùng** `random_normal()` (chỉ có từ PG16), sinh nhiễu
chuẩn bằng Box–Muller.

### Phim ARCHIVED (id 9001–9010, hư cấu)
Từ ngày −120 đến −16 chỉ có phim ARCHIVED chiếu, nên cần **10 phim** để **mọi ngày có ≥ 3 phim** đang chiếu
(đã kiểm tra từng khoảng ngày; xem T1.5):

| id | Thể loại | Tuổi | Thời lượng | Khởi chiếu | Chiếu đến | hype |
|---|---|---|---|---|---|---|
| 9001 | Hành động, KHVT | T13 | 128' | −135 | −90 | +0.10 |
| 9002 | Hoạt hình, Gia đình | P | 98' | −130 | −88 | +0.05 |
| 9003 | Kinh dị | T18 | 104' | −122 | −80 | −0.05 |
| 9004 | Tình cảm, Hài | T13 | 112' | −100 | −60 | −0.10 |
| 9005 | Hành động, Phiêu lưu | T16 | 142' | −92 | −50 | +0.15 |
| 9006 | Hoạt hình, Phiêu lưu | P | 101' | −80 | −40 | 0.00 |
| 9007 | Kinh dị, Trinh thám | T18 | 115' | −58 | −14 | +0.12 |
| 9008 | Gia đình, Tâm lý | K | 120' | −65 | −25 | −0.08 |
| 9009 | Tình cảm, Tâm lý | T16 | 118' | −48 | −8 | +0.04 |
| 9010 | Hài | T13 | 96' | −40 | −3 | −0.12 |

Ngày của phim ARCHIVED tính tương đối so với ngày chạy seed. Phim NOW_SHOWING **đọc `release_date` thật từ DB**
(giá trị này cố định lúc chạy `demo-data.sql`, vd Dune = 2026-11-19), không giả định "−15 ngày"; vòng đời của
chúng kéo tới hôm qua.
hype 5 phim NOW_SHOWING cũng cố định trong seed:
1 = +0.15, 2 = +0.08, 3 = 0.00, 4 = −0.06, 5 = +0.05. **Không lưu hype vào cột nào.**

### Chọn phim cho mỗi suất
- Ứng viên: phim đang trong khoảng [khởi chiếu, chiếu đến] tại ngày đó, có định dạng hợp phòng (IMAX/3D; nếu không có
  thì phòng đó dùng mọi phim đang chiếu).
- Trọng số chọn = `0.5 + exp(-weeks/3) + hype`, nhân **×0.1 nếu phim đã có suất trong ngày**; các suất trong ngày
  được duyệt theo **thứ tự ngẫu nhiên**. Trọng số **không phụ thuộc khung giờ**. Lý do: nếu phim hot luôn được xếp giờ
  vàng thì model không tách được "phim hot" và "giờ vàng" (gây nhiễu). Phạt ×0.1 để phim yếu vẫn có suất mỗi ngày.
  (Bản đầu `GREATEST(0.1, 0.3 + exp + 2·hype)` làm có ngày chỉ 1 phim → đã thay.)

### Giờ chiếu
Khung mục tiêu 10:00 · 14:00 · 18:30 · 21:30. `start = max(khung, end_trước + 15')` làm tròn lên 5 phút; bỏ suất nếu
`end + 15' > 01:00`. Khi trích feature: **slot = khung mục tiêu gần nhất ≤ giờ bắt đầu** (vd 21:35 → 21:30).
`is_weekend` = thứ Sáu, Bảy, Chủ nhật (`isodow IN (5,6,7)`).

### Công thức lấp đầy (đáp án)
```
occ = base[slot] + is_weekend·w_weekend[slot]
    + is_horror·g_horror[slot] + is_family·g_family[slot] + is_romance·g_romance[slot]
    + (age = 'T18')·a_t18[slot]
    + 0.25·exp(-weeks/3)
    + 0.10·is_imax
    + 0.15·is_public_holiday
    + 0.12·is_school_break·(phim có Hoạt hình hoặc Gia đình)
    + event_bonus
    + hype_movie
    + N(0, 0.06)
occ = clip(occ, 0.03, 1.00)
```

| Tham số | 10:00 | 14:00 | 18:30 | 21:30 |
|---|---|---|---|---|
| `base` | 0.05 | 0.16 | 0.40 | 0.30 |
| `w_weekend` | +0.25 | +0.20 | +0.10 | +0.12 |
| `g_horror` (Kinh dị) | −0.10 | −0.05 | +0.03 | +0.15 |
| `g_family` (Hoạt hình **hoặc** Gia đình, tính 1 lần) | +0.15 | +0.10 | 0 | −0.15 |
| `g_romance` (Tình cảm) | 0 | 0 | +0.06 | +0.04 |
| `a_t18` | −0.08 | −0.04 | 0 | 0 |

`base` và biên độ phim mới (0.35 → 0.25) đã được hạ sau lần chạy đầu cho occupancy 7 ngày 72% (vượt ngưỡng UC18);
sau khi chỉnh: 50,9% qua API dashboard. Bằng chứng: `docs/testing/evidence/uc17/history-seed-verification.md`.
Feature ML nên dùng nhóm `is_family` (Hoạt hình hoặc Gia đình) để khớp đúng dạng quy luật.

`event_bonus`: Halloween 31/10 × Kinh dị × (18:30, 21:30) +0.20 · 20/10 × Tình cảm × (18:30, 21:30) +0.15 ·
Trung thu 25/09 × (Hoạt hình hoặc Gia đình) × (14:00, 18:30) +0.15.
Thể loại khác (Hành động, KHVT, Hài, Tâm lý, Phiêu lưu, Trinh thám) = 0 ở mọi khung, vì chỉ có tác động qua hype.

---

## 5. Danh sách đầu việc

Ký hiệu: **NEW** = file mới · **EDIT** = sửa file có sẵn (phạm vi theo mục 2.1) · ⏱ = ước lượng · ✂ = có thể cắt khi trễ.

### Phase 0 — Chuẩn bị (04/12)

| ID | Việc | File | Phụ thuộc | ⏱ | Xong khi |
|---|---|---|---|---|---|
| T0.1 | Gửi tin nhắn Gate 0, ghi kết quả vào mục 8 | plan này | — | 0.25h | Có câu trả lời G1, G2 |
| T0.2 | Tạo branch từ `dev`: `feat/db-uc17-history-seed`, `feat/be-uc17-showtime-optimization`, `feat/fe-uc17-ai-schedule-tab` | — | — | 0.1h | 3 branch tồn tại |
| T0.3 | Viết đặc tả UC17: actor (Cinema Manager ≙ `ROLE_ADMIN`), precondition, basic flow 6 bước, alternative flows (phim chưa có lịch sử, phòng bảo trì, suất có sẵn, xung đột khi apply, model chưa nạp, Gemini lỗi), postcondition | EDIT `docs/requirements/use-cases.md` | — | 1h | Mục UC17 cùng format UC03/UC04 |
| T0.4 | Chốt contract API mục 4 vào README context + api-spec | EDIT `revenue/README.md`, EDIT `api-specification.md:127` | — | 0.5h | FE có thể mock |

### Phase 1 — PR-1 Seed (`db`) · 05–06/12 · cần G1

| ID | Việc | File | Phụ thuộc | ⏱ | Xong khi |
|---|---|---|---|---|---|
| T1.1 | Khối phim `ARCHIVED`: 10 phim hư cấu theo mục 4b, id cố định `9001–9010`, `release_date` rải 120 ngày, đủ thể loại/độ tuổi, `movie_genres`, `movie_formats`, poster placeholder; bảng `movies` dùng `ON CONFLICT (id) DO UPDATE` cho `release_date`, `poster_url`, `status` để ngày tương đối được làm mới, còn `movie_genres`/`movie_formats` dùng `ON CONFLICT DO NOTHING` | EDIT seed (đầu file) | G1 | 1.5h | Chạy 2 lần không lỗi, không trùng |
| T1.2 | Lịch ngày đặc biệt: CTE `VALUES` inline (hè 01/06–04/09, 01–02/09, 25/09, 20/10, 31/10 và các dịp 2027) + file CSV cùng nội dung, gồm cả `genre_group`, `slots` (ghi bằng giờ), `bonus`. Notebook chỉ dùng `bonus` để đối chiếu đáp án, **không** làm feature | EDIT seed, NEW `ML/calendar/special_days.csv` | — | 0.5h | Hai nguồn khớp từng dòng, đủ 8 cột |
| T1.3 | Khối "1. Showtime plan": 120 ngày; phim chỉ chọn khi trong vòng đời chiếu và hợp định dạng; xác suất theo độ hot; giờ bắt đầu `max(khung, hết suất trước + 15')`, bỏ nếu `end + 15' > 01:00`; công thức lấp đầy (bảng tham số trong comment); `hype_movie` ẩn | EDIT seed (khối 1) | T1.1, T1.2 | 4h | `tmp_plan` có cột `fill`; bước 2–6 (vé/đơn/F&B) sinh vé theo `fill` |
| T1.4 | Comment đầu file (quy luật sinh dữ liệu) + hướng dẫn cleanup (chỉ xóa phim `9001–9010` khi có phê duyệt riêng) | EDIT seed | T1.1 | 0.3h | Cleanup chạy sạch khi được duyệt |
| T1.5 | Test SQL: không trùng phòng (tính buffer), không quá 01:00, không suất trước `release_date`, vé ≤ ghế hoạt động, mọi suất lịch sử ở quá khứ, phim 9001–9010 là `ARCHIVED`, mỗi ngày ≥ 2 phim khác nhau (≥ 3 phim *đang chiếu* là ràng buộc thiết kế; số phim *có suất* phụ thuộc bốc ngẫu nhiên) | NEW `supabase/tests/database/uc17_history_seed.test.sql` | T1.3 | 1h | Mọi kiểm tra pass |
| T1.6 | Mô tả target `db-seed-analytics`: lịch sử 120 ngày cho UC18 và UC17 | EDIT `Makefile` (1 dòng) | — | 0.05h | — |
| T1.7 | Kiểm tra contract UC18 trên database/fixtures hiện có: apply migration/seed bổ sung an toàn → `make db-seed-analytics` → test SQL → dashboard (occupancy TB 40–60%, có doanh thu vé + F&B, top phim phân hóa) | — | T1.3–T1.5 | 1h | Bảng KPI và ảnh dashboard trong `history-seed-verification.md`; không reset volume hoặc xóa row nếu chưa được duyệt |
| T1.8 | RAG UC06 bỏ qua phim `ARCHIVED` khi index kho tri thức tĩnh: thêm `WHERE m.status <> 'ARCHIVED'` vào truy vấn phim trong `RAG/database.py`; thêm test trong `RAG/tests/` (phim ARCHIVED không thành document). **Không** đổi `RAG/live.py` (đã đi qua API public, vốn lọc ARCHIVED). Lý do: seed thêm 10 phim mô phỏng `ARCHIVED`, CinemBot không nên giới thiệu phim đã ngừng chiếu. (PR #25 `feat/db-pgvector-rag` đã merge trước; bộ lọc được thêm sau đó ở commit `a4fa6ab`) | EDIT `RAG/database.py`, NEW/EDIT test RAG | G6 | 0.5h | Test RAG pass; ingest không còn `database:movies/9001…9010` |
| T1.9 | Mở PR-1, review: duckyne1404 + người phụ trách UC06 (cho phần RAG) | — | T1.7, T1.8 | 0.2h | PR mở |

### Phase 2 — PR-2a ML notebook (`be`) · 06–08/12

| ID | Việc | File | Phụ thuộc | ⏱ | Xong khi |
|---|---|---|---|---|---|
| T2.1 | Khung thư mục: README (chạy, biến môi trường DB, retrain), `requirements.txt`, `.gitignore` **riêng trong `ML/`** (`data/`, `*.parquet`, `.ipynb_checkpoints/`) | NEW `ML/README.md`, `ML/requirements.txt`, `ML/.gitignore` | — | 0.5h | `pip install -r` chạy được |
| T2.2 | Query dữ liệu train: suất `COMPLETED`, `start_time < now()`; target vé / ghế `is_active` (bằng `total_seats` của UC18, đếm trực tiếp từ ghế) | NEW `ML/sql/uc17_training_rows.sql` | DB có seed PR-1 | 1h | Ra ~1.400 dòng |
| T2.3 | Module feature dùng chung cho notebook và xuất golden: one-hot, `decay`, ngày đặc biệt, lag "as-of thứ Hai" (trung bình toàn bộ lịch sử trước thứ Hai, không giới hạn số ngày), tương tác | NEW `ML/uc17/features.py` | T2.2 | 3h | Unit check: lag không dùng dữ liệu ≥ thứ Hai |
| T2.4 | Notebook EDA: heatmap ngày × khung giờ, thể loại × khung giờ, đường nguội | NEW `ML/uc17_demand_forecast.ipynb` | T2.3 | 2h | Có biểu đồ |
| T2.5 | Chia theo thời gian (train ~90 / val 14 / test 14 ngày); Baseline → Ridge không lag → Ridge có lag → GBM ✂; chọn `alpha`, `τ` trên val | notebook | T2.4 | 3h | Bảng MAE trên val |
| T2.6 | Mở test 1 lần; mốc Oracle; so hệ số Ridge với tham số seed | notebook | T2.5 | 1h | Bảng MAE/R² cuối cùng |
| T2.7 | Xuất model JSON (gồm `specialDays`, scaler, metrics) + 20 ca golden | NEW `cinem-backend/src/main/resources/ml/uc17-demand-model.json`, `uc17-golden.json` | T2.6 | 1h | 2 file hợp lệ |

> Phase 2 đã merge ở PR #28. Sau G7, T3.1 dời model JSON sang `ML/models/` và bỏ `uc17-golden.json`.

### Phase 3 — PR-2b Forecast service + Backend (`be`) · 06–09/12 · kiến trúc mục 4a (G7)

Python trong `ML/serving/` (dùng lại `ML/uc17/`); Java là file NEW trong `revenue/`.

| ID | Việc | File | Phụ thuộc | ⏱ | Xong khi |
|---|---|---|---|---|---|
| T3.1 | Dời model JSON sang `ML/models/`, sửa đường dẫn trong cell export của notebook (không train lại); xóa `resources/ml/` (gồm `uc17-golden.json`, không còn dùng) | NEW `ML/models/uc17-demand-model.json`, EDIT notebook, DEL `cinem-backend/src/main/resources/ml/` | G7 | 0.3h | Backend không còn đọc file ML |
| T3.2 | `queries.py` (chỉ đọc): phòng `ACTIVE` + ghế hoạt động, phim chiếu được trong tuần + định dạng + thể loại, suất đã có, lịch sử trước thứ Hai (cho lag, dùng lại `uc17_training_rows.sql`), giá base theo loại phòng, heatmap | NEW `ML/serving/queries.py` | — | 3h | Chạy được trên DB seed |
| T3.3 | `predictor.py`: nạp JSON lúc khởi động, kiểm tra đủ hệ số/scaler và `scale ≠ 0` (lỗi → `ready = false`); `clip(intercept + Σ coef·(x−mean)/scale, 0, 1)`; top 3 yếu tố | NEW `ML/serving/predictor.py` | T3.1 | 1.5h | Test T3.7 pass |
| T3.4 | `candidates.py`: sinh ứng viên (phim × phòng × ngày × khung giờ), ghép với lịch sử rồi gọi `build_features()` với `specialDays` của model; bỏ khung đã bắt đầu nếu là tuần hiện tại | NEW `ML/serving/candidates.py` | T3.2 | 1.5h | Lag của ứng viên chỉ dùng dữ liệu trước thứ Hai |
| T3.5 | `optimizer.py` (greedy): khối cố định (suất có sẵn), buffer 15', mở cửa 08:00, đóng cửa 01:00, định dạng phòng, ≥ 1 suất/phim/ngày khi capacity permits, cap final-state `max(1, floor(N / 2))` cho từng phim/ngày, không có single-movie exemption, so với xoay vòng; `warnings` cho phim chưa có lịch sử | NEW `ML/serving/optimizer.py` | T3.3, T3.4 | 3h | Test T3.7 pass |
| T3.6 | `app.py` (FastAPI): `POST /propose`, `GET /heatmap`, `GET /model`, `GET /health`; JSON đúng `data` của contract; model chưa nạp → 503 | NEW `ML/serving/app.py` | T3.5 | 2h | Chạy `uvicorn` local, gọi được 4 endpoint |
| T3.7 | Test Python: predictor (thiếu file, `scale = 0`, clip), optimizer (phim 166' ở 18:30, giữ suất có sẵn, phòng `MAINTENANCE` bị loại, IMAX, ràng buộc số suất), API (`TestClient`) | NEW `ML/tests/test_predictor.py`, `test_optimizer.py`, `test_api.py` | T3.6 | 2.5h | `python -m unittest discover -s ML/tests -t .` pass |
| T3.8 | Đóng gói: `requirements-serve.txt` (fastapi, uvicorn, numpy, pandas, psycopg, httpx); `Dockerfile`; service `uc17-forecast` trong compose (không publish port) + `UC17_BASE_URL` cho `backend` | NEW `ML/requirements-serve.txt`, `ML/Dockerfile`, EDIT `docker-compose.yml` | T3.6, G7 | 1h | `docker compose up` → backend gọi được `/health` |
| T3.9 | `ForecastClient` (`RestClient`, timeout ngắn, `UC17_BASE_URL`) + `ForecastUnavailableException` | NEW `revenue/service/optimization/*.java` | — | 1h | — |
| T3.10 | `AIShowtimeOptimizerService` + `Impl`: `propose`, `heatmap`, `modelInfo` gọi service Python (`modelInfo` lỗi → `ready:false`); `apply`: một `@Transactional`, lặp `ShowtimeSchedulingService.create()`, lỗi → rollback toàn bộ | `service/AIShowtimeOptimizerService.java`, `service/impl/...Impl.java` | T3.9 | 2h | Test: 1 suất trùng → 409, DB không có suất mới |
| T3.11 | DTO (record) + `ShowtimeOptimizationController` (`@PreAuthAdmin`, `@Valid`, `weekStart` là thứ Hai, handler 503) | `dto/*.java`, `controller/ShowtimeOptimizationController.java` | T3.10 | 1.5h | — |
| T3.12 | Test controller/service: STAFF/CUSTOMER → 403, `weekStart` sai → 400, apply trùng → 409, service Python chết → 503 | test `revenue/controller/ShowtimeOptimizationControllerTest.java`, `revenue/service/...ImplTest.java` | T3.11 | 1.5h | Pass |
| T3.13 ✂ | `ScheduleExplainer` (Java): Gemini qua `RestClient`, dùng `cinem.gemini.api-key`; timeout ngắn; lỗi → `explanation = null` | `service/optimization/ScheduleExplainer.java` | T3.10 | 1.5h | Không có key → proposal vẫn trả |
| T3.14 | Kiểm tra: `./mvnw compile test-compile` + `./mvnw test`; test Python (dán log vào PR vì CI chưa chạy test) | — | tất cả | 0.5h | Pass |
| T3.15 | Cập nhật `revenue/README.md` (kiến trúc + 503), UC17 trong `use-cases.md`, `ML/README.md` (chạy service, hạn chế dữ liệu mô phỏng); mở PR-2b | EDIT | T3.14 | 0.5h | PR mở, Lead review phần compose |

### Phase 4 — PR-3 Frontend (`fe`) · 09–10/12 (hoặc song song từ 05/12 nếu G5 có người)

| ID | Việc | File | Phụ thuộc | ⏱ | Xong khi |
|---|---|---|---|---|---|
| T4.1 | Service API theo mục 4 | NEW `src/services/showtimeOptimizationService.js` | T0.4 | 0.5h | — |
| T4.2 | Mock theo contract (chỉ dùng khi BE chưa có, bật bằng biến môi trường Vite) | NEW `src/services/showtimeOptimizationMock.js` | T0.4 | 0.5h | Panel chạy được không cần BE |
| T4.3 | Panel: chọn tuần (thứ Hai) → "Tạo đề xuất" (loading/error/503) → thẻ tóm tắt (doanh thu kỳ vọng, uplift, MAE, version) | NEW `src/components/admin/ShowtimeOptimizationPanel.jsx` (+ CSS riêng của component) | T4.1 | 3h | — |
| T4.4 | Lưới ngày × phòng: phim, giờ, % dự báo (màu theo mức), tooltip yếu tố; checkbox bỏ chọn; suất `locked` hiển thị mờ | panel | T4.3 | 3h | — |
| T4.5 | "Áp dụng": confirm → gọi apply → thông báo thành công; lỗi 409 hiển thị phòng/giờ | panel | T4.4 | 1h | — |
| T4.6 ✂ | Heatmap lịch sử | panel | T4.3 | 1.5h | — |
| T4.7 ✂ | Hiển thị `explanation` | panel | T4.3 | 0.3h | — |
| T4.8 | Gắn tab "Lịch chiếu" / "Gợi ý AI" vào trang UC14 (~15 dòng) | EDIT `src/pages/admin/AdminShowtimesPage.jsx` | G2, T4.3 | 0.5h | Tab cũ hoạt động y nguyên |
| T4.9 | `npm run lint && npm run build`; sửa `services/README.md`; tick `REMAINING_USE_CASES_PLAN.md`; mở PR-3, review: vancuong2703 + FE lead | EDIT | T4.8 | 0.5h | Pass, PR mở |

### Phase 5 — Tích hợp & bằng chứng (11/12)

| ID | Việc | Xong khi |
|---|---|---|
| T5.1 | E2E: dùng database/fixtures hiện có (không reset volume hoặc xoá row nếu chưa được duyệt) → `docker compose up` (gồm `uc17-forecast`) → backend → login `admin@cinem.vn` → propose tuần tới → bỏ chọn vài suất → apply → thấy suất mới ở tab "Lịch chiếu" → dashboard UC18 không đổi | Chạy trọn không lỗi |
| T5.2 | Lưu bằng chứng (bảng MAE, ảnh UI, log test) vào `docs/testing/evidence/uc17/` | Có thư mục evidence |
| T5.3 | Merge theo thứ tự PR-1 → PR-2 → PR-3 | 3 PR merged vào `dev` |
| T5.4 | 12/12: dự phòng | — |

**Thứ tự cắt khi trễ:** T3.13 Gemini → T4.6 heatmap → T4.7 → GBM trong T2.5 (giữ 1 dòng) → hệ số sự kiện trong T1.3.

---

## 6. Phạm vi v2 (ghi trong báo cáo là hướng phát triển)
| Hạng mục | Lý do để sau |
|---|---|
| Rating "as-of" + trung bình Bayes | Cần review rải theo thời gian từ UC09; không tự tạo user/review thay UC09 |
| Khuyến mãi theo suất | Thuộc định giá động (UC13/UC19) |
| Không thêm role Cinema Manager riêng | Codebase chỉ có `ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_ADMIN`; UC17 dùng `ROLE_ADMIN` và `manager@cinem.vn` (`ROLE_STAFF`) chỉ dùng cho negative RBAC test |
| Bảng `special_days` dùng chung | Thay đổi schema dùng chung |
| Lưu lịch sử proposal, retrain tự động | Không có trong SRS |

## 7. Rủi ro
| Rủi ro | Giảm thiểu |
|---|---|
| Review seed chậm | PR seed nhỏ, tách riêng khỏi PR ML/backend |
| Service `uc17-forecast` chết hoặc chậm | Java timeout ngắn → 503, tab "Lịch chiếu" vẫn chạy; `/model` trả `ready:false` |
| Lộ service nội bộ không xác thực | Không publish port trong compose; chỉ `backend` gọi qua mạng nội bộ |
| Image Python nặng | `requirements-serve.txt` riêng, không kèm Jupyter/sklearn/matplotlib |
| Leakage (lag dùng tương lai) | Lag "as-of thứ Hai"; MAE < Oracle ⇒ nghi leakage |
| CI không chạy test | Chạy local, dán log vào PR |
| Ít ngày lễ/sự kiện | `is_school_break` (~21 ngày) đủ mẫu; sự kiện ghi "ít mẫu" |
| Dữ liệu mô phỏng ≠ thật | Báo cáo nêu: mô phỏng kiểm chứng pipeline; dữ liệu thật cần train và đánh giá lại |
| Phòng nhỏ (24–40 ghế) → nhiễu cao | Nêu trong báo cáo; Oracle phản ánh mức nhiễu này |

## 8. Kết quả Gate 0
| # | Quyết định | Người chốt | Ngày |
|---|---|---|---|
| G1 | Đồng ý sửa `analytics-history.sql` theo phạm vi mục 2.1 | Nhóm | 04/12/2026 |
| G2 | Đồng ý thêm tab "Gợi ý AI" vào `AdminShowtimesPage` | Nhóm | 04/12/2026 |
| G3 | Actor = `ROLE_ADMIN` (theo tiền lệ UC11–UC14, UC18) | Người làm UC17 | 04/12/2026 |
| G4 | Chia 3 PR db → be → fe | Nhóm | 04/12/2026 |
| G6 | Được sửa RAG UC06 để bỏ qua phim `ARCHIVED` khi index (T1.8) | Lead | 04/12/2026 |
| G5 | Không có người làm song song → làm tuần tự PR-1 → PR-2 → PR-3; FE bắt đầu sau khi BE xong (T4.2 mock vẫn giữ để dev UI khi BE chưa chạy) | Nhóm | 04/12/2026 |
| G7 | Đổi serving sang lai Java + FastAPI (mục 4a); bỏ cam kết không đụng `docker-compose.yml`, thêm service `uc17-forecast` | Nhóm | 06/12/2026 |
