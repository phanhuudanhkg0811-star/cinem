# 🧪 Test Plan & Test Cases

## 1. Test Plan

### 1.1 Phạm vi kiểm thử

| Loại | Có kiểm thử | Công cụ |
|------|------------|---------|
| Unit Test | ✅ | JUnit 5, Vitest |
| Integration Test | ✅ | Spring Boot Test |
| API Test | ✅ | Postman |
| UI Test | | |
| Performance Test | | |

### 1.2 Môi trường kiểm thử

| Thành phần | Chi tiết |
|-----------|---------|
| OS | Windows 11 |
| Java | 21 |
| Node.js | 22 |
| Database | PostgreSQL 16 |
| Browser | Chrome, Firefox |

---

## 2. Test Cases

### Module: Authentication

| ID | Tên test case | Bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi | Kết quả thực tế | Pass/Fail |
|----|--------------|----------------|-------------------|-------------------|-----------------|-----------|
| TC-001 | Đăng ký thành công | 1. Mở trang đăng ký<br>2. Nhập thông tin<br>3. Bấm Đăng ký | email: test@mail.com, password: 123456 | Chuyển trang, hiện thông báo thành công | | |
| TC-002 | Đăng ký email trùng | 1. Mở trang đăng ký<br>2. Nhập email đã tồn tại<br>3. Bấm Đăng ký | email: existing@mail.com | Hiện lỗi "Email đã tồn tại" | | |
| TC-003 | Đăng nhập thành công | | | | | |
| TC-004 | Đăng nhập sai password | | | | | |

### Module: [Tên module]

| ID | Tên test case | Bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi | Kết quả thực tế | Pass/Fail |
|----|--------------|----------------|-------------------|-------------------|-----------------|-----------|
| TC-XXX | | | | | | |

---

## 3. Bug Report Template

### BUG-001: [Tên bug]
- **Mức độ**: Critical / Major / Minor / Trivial
- **Module**: 
- **Bước tái hiện**:
  1. 
  2. 
- **Kết quả thực tế**: 
- **Kết quả mong đợi**: 
- **Screenshot**: 
- **Người phát hiện**: 
- **Ngày**: 
- **Trạng thái**: Open / In Progress / Fixed / Closed

---

## 4. Tổng kết kiểm thử

| Module | Tổng TC | Pass | Fail | Tỷ lệ |
|--------|---------|------|------|--------|
| Auth | | | | |
| | | | | |
| **Tổng** | | | | |

---

## Lịch sử thay đổi

| Phiên bản | Ngày | Người thực hiện | Mô tả |
|-----------|------|-----------------|-------|
| 1.0 | | | Bản đầu tiên |
