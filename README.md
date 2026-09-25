# 🎬 Cinem - Cinema Ticket Booking

Hệ thống đặt vé xem phim trực tuyến.

## Tech Stack

| Layer | Công nghệ |
|-------|-----------|
| **Frontend** | React 19 + Vite 8 |
| **Backend** | Spring Boot 4.1.1 (Java 21) |
| **Database** | PostgreSQL 16 |
| **Containerization** | Docker + Docker Compose |

## Cấu trúc dự án

```
cinem/
├── cinem-backend/       # Spring Boot REST API
├── ticket-frontend/     # React SPA
├── database/            # SQL scripts (tự động chạy khi init DB)
├── docker-compose.yml   # Orchestrate tất cả services
├── Makefile             # Shortcut commands
├── .env.example         # Template biến môi trường
└── README.md
```

## Bắt đầu nhanh

### 1. Clone & cấu hình

```bash
git clone <repo-url>
cd cinem
cp .env.example .env     # Chỉnh sửa .env nếu cần
```

### 2. Chạy bằng Docker (khuyên dùng)

```bash
# Khởi động tất cả (PostgreSQL + Backend + Frontend)
make up

# Hoặc không có Make:
docker compose up -d --build
```

Truy cập:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8080
- **PostgreSQL**: localhost:5432

### 3. Chạy riêng từng service (Development)

```bash
# Terminal 1 - Database
make dev-db

# Terminal 2 - Backend
make dev-backend

# Terminal 3 - Frontend
make dev-frontend
```

## Lệnh hữu ích

```bash
make help          # Xem tất cả commands
make logs          # Xem logs
make db-shell      # Kết nối vào PostgreSQL
make db-reset      # Reset database
make down          # Dừng tất cả
make clean         # Xóa sạch containers + volumes
```

## Cấu hình

Xem [`.env.example`](.env.example) để biết các biến môi trường cần thiết.

## Team

> _Thêm thông tin team tại đây_
