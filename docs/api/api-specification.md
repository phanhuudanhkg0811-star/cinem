# 🔌 API Specification

## Base URL

| Môi trường | URL |
|-----------|-----|
| Development | `http://localhost:8080/api` |
| Production | `https://your-domain.com/api` |

## Authentication

> Mô tả cơ chế xác thực (JWT, session...).

### Headers chung

```
Authorization: Bearer <token>
Content-Type: application/json
```

---

## Danh sách API

### 🔐 Auth

| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| POST | `/auth/register` | Đăng ký tài khoản | ❌ |
| POST | `/auth/login` | Đăng nhập | ❌ |

### 📝 [Module Name]

| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| GET | `/example` | Lấy danh sách | ✅ |
| GET | `/example/:id` | Lấy chi tiết | ✅ |
| POST | `/example` | Tạo mới | ✅ |
| PUT | `/example/:id` | Cập nhật | ✅ |
| DELETE | `/example/:id` | Xóa | ✅ |

---

## Chi tiết API

### POST `/auth/register`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "fullName": "Nguyen Van A"
}
```

**Response 201:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "fullName": "Nguyen Van A",
  "role": "USER",
  "createdAt": "2026-09-25T22:00:00"
}
```

**Response 400:**
```json
{
  "status": 400,
  "message": "Email already exists",
  "timestamp": "2026-09-25T22:00:00"
}
```

---

## Error Response Format

```json
{
  "status": 400,
  "message": "Mô tả lỗi",
  "errors": [
    {
      "field": "email",
      "message": "Email không hợp lệ"
    }
  ],
  "timestamp": "2026-09-25T22:00:00"
}
```

## HTTP Status Codes

| Code | Ý nghĩa |
|------|---------|
| 200 | Thành công |
| 201 | Tạo thành công |
| 400 | Bad Request — dữ liệu không hợp lệ |
| 401 | Unauthorized — chưa đăng nhập |
| 403 | Forbidden — không có quyền |
| 404 | Not Found |
| 500 | Internal Server Error |

---

## Lịch sử thay đổi

| Phiên bản | Ngày | Người thực hiện | Mô tả |
|-----------|------|-----------------|-------|
| 1.0 | | | Bản đầu tiên |
