# 🏗️ System Architecture & Design

## 1. Kiến trúc tổng quan (System Architecture)

### 1.1 Architecture Diagram

```mermaid
graph TB
    subgraph Client
        FE["React 19 + Vite 8<br/>Frontend SPA"]
    end

    subgraph Server
        BE["Spring Boot 4.1.1<br/>REST API"]
    end

    subgraph Database
        DB["PostgreSQL 16"]
    end

    FE -- "HTTP/REST" --> BE
    BE -- "JDBC/JPA" --> DB
```

### 1.2 Tech Stack

| Layer | Công nghệ | Phiên bản |
|-------|-----------|-----------|
| Frontend | React + Vite | 19 / 8 |
| Backend | Spring Boot | 4.1.1 |
| ORM | Hibernate (JPA) | 7.x |
| Database | PostgreSQL | 16 |
| Auth | Spring Security + JWT | |
| Container | Docker + Docker Compose | |

---

## 2. ERD (Entity Relationship Diagram)

> Team tự thiết kế ERD tại đây.
> Có thể dùng dbdiagram.io, draw.io, hoặc Mermaid:

```mermaid
erDiagram
    EXAMPLE_TABLE {
        bigint id PK
        varchar name
        timestamp created_at
    }
```

---

## 3. Class Diagram

> Mô tả các class chính trong hệ thống.

```mermaid
classDiagram
    class ExampleEntity {
        -Long id
        -String name
        +getId() Long
        +getName() String
    }
```

---

## 4. Sequence Diagram

> Mô tả luồng xử lý cho các chức năng quan trọng.

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant BE as Backend API
    participant DB as Database

    User->>FE: Thực hiện hành động
    FE->>BE: HTTP Request
    BE->>DB: Query
    DB-->>BE: Result
    BE-->>FE: HTTP Response
    FE-->>User: Hiển thị kết quả
```

---

## 5. Database Design

> Chi tiết thiết kế database (bảng, quan hệ, index...).

### 5.1 Danh sách bảng

| Bảng | Mô tả |
|------|-------|
| | |

### 5.2 Chi tiết từng bảng

#### Bảng: `example`

| Cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|-----|--------------|-----------|-------|
| id | BIGSERIAL | PK | |
| name | VARCHAR(255) | NOT NULL | |
| created_at | TIMESTAMP | DEFAULT NOW() | |

---

## Lịch sử thay đổi

| Phiên bản | Ngày | Người thực hiện | Mô tả |
|-----------|------|-----------------|-------|
| 1.0 | | | Bản đầu tiên |
