# 📏 Quy ước làm việc nhóm (Team Convention)

## 1. Branch Convention (Quy ước đặt tên nhánh)

### Cấu trúc

```
<type>/<scope>-<mô-tả-ngắn>
```

| Thành phần | Giải thích | Ví dụ |
|-----------|-----------|-------|
| `type` | Loại công việc | `feat`, `fix`, `hotfix`, `refactor`, `docs` |
| `scope` | Phạm vi | `fe` (frontend), `be` (backend), `db` (database) |
| `mô-tả` | Tên ngắn gọn, dùng dấu `-` | `login-page`, `add-jwt-auth` |

### Ví dụ

```
feat/fe-login-page           ← Tạo trang đăng nhập (frontend)
feat/be-auth-api              ← Tạo API xác thực (backend)
feat/be-movie-crud            ← CRUD phim (backend)
feat/fe-movie-list            ← Danh sách phim (frontend)
feat/db-init-schema           ← Tạo schema database
fix/fe-booking-button-crash   ← Fix lỗi nút đặt vé
fix/be-jwt-expired            ← Fix lỗi JWT hết hạn
docs/update-api-spec          ← Cập nhật tài liệu API
refactor/be-service-layer     ← Tái cấu trúc service layer
```

### Nhánh chính

```
main   ← Production — chỉ merge từ dev khi ổn định
dev    ← Development — team merge vào đây
```

### Luồng làm việc (Git Flow)

```
main ────────────────────────────────── ● release
  │                                    ↑
  └── dev ──────────────────────────── ● merge
           │         │         ↑   ↑
           ├── feat/fe-xxx ──→ ┘   │
           └── feat/be-yyy ──────→ ┘
```

1. Checkout từ `dev` → tạo nhánh mới
2. Code xong → commit theo convention bên dưới
3. Push nhánh → tạo **Pull Request** vào `dev`
4. Review → merge vào `dev`
5. Khi `dev` ổn định → merge vào `main`

```bash
# Ví dụ bắt đầu task mới
git checkout dev
git pull origin dev
git checkout -b feat/fe-login-page

# Code xong
git add .
git commit -m "feat(fe): add login page with form validation"
git push origin feat/fe-login-page

# Sau đó lên GitHub tạo Pull Request vào dev
```

---

## 2. Commit Convention (Quy ước commit message)

Theo chuẩn [Conventional Commits](https://www.conventionalcommits.org/).

### Cấu trúc

```
<type>(<scope>): <mô tả ngắn gọn>
```

### Type (Bắt buộc)

| Type | Khi nào dùng | Ví dụ |
|------|-------------|-------|
| `feat` | Thêm tính năng mới | `feat(be): add movie CRUD API` |
| `fix` | Sửa bug | `fix(fe): fix booking form crash on submit` |
| `docs` | Thay đổi tài liệu | `docs: update API specification` |
| `style` | Format code (không đổi logic) | `style(fe): format with prettier` |
| `refactor` | Tái cấu trúc (không thêm/sửa feature) | `refactor(be): extract booking service` |
| `test` | Thêm/sửa test | `test(be): add unit test for AuthService` |
| `chore` | Config, build, dependencies | `chore: update docker-compose ports` |

### Scope (Khuyến khích)

| Scope | Phạm vi |
|-------|---------|
| `fe` | Frontend |
| `be` | Backend |
| `db` | Database |
| _(bỏ trống)_ | Ảnh hưởng toàn bộ dự án |

### Ví dụ commit message

```bash
# ✅ Tốt
feat(be): add JWT authentication with refresh token
feat(fe): create movie detail page
fix(fe): fix seat selection not highlighting on click
fix(be): handle duplicate email registration error
docs: add testing documentation
chore: configure CORS for frontend proxy
refactor(be): split UserService into AuthService and UserService
test(be): add integration tests for booking API

# ❌ Không tốt
update code                    ← Quá chung chung
fix bug                        ← Không rõ fix bug gì
asdfasdf                       ← ???
feat: do many things           ← 1 commit chỉ nên làm 1 việc
```

### Quy tắc vàng

1. **1 commit = 1 việc** — Không gộp nhiều thay đổi không liên quan
2. **Viết tiếng Anh** — Giữ thống nhất trong repo
3. **Dùng thì hiện tại** — `add`, `fix`, `update` (không phải `added`, `fixed`)
4. **Không chấm cuối câu** — `feat(fe): add login page` ✅

---

## 3. Pull Request Convention

### Tên PR

```
[FE] Tạo trang đăng nhập
[BE] Thêm API xác thực JWT
[DB] Khởi tạo schema database
```

### Mô tả PR (template)

```markdown
## Mô tả
> Tóm tắt thay đổi.

## Loại thay đổi
- [ ] Tính năng mới (feat)
- [ ] Sửa lỗi (fix)
- [ ] Tài liệu (docs)
- [ ] Khác

## Checklist
- [ ] Code đã test trên local
- [ ] Không có conflict với dev
- [ ] Đã tự review code
```

---

## 4. Quy tắc chung

- **KHÔNG push trực tiếp vào `main` hoặc `dev`** — luôn tạo PR
- **KHÔNG commit file `.env`** — chỉ commit `.env.example`
- **Luôn pull `dev` mới nhất** trước khi tạo nhánh
- **Xóa nhánh** sau khi merge PR xong

---

> 📅 Cập nhật lần cuối: 2026-09-25
