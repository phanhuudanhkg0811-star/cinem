# 🗄️ Database

Thư mục chứa các script khởi tạo database PostgreSQL.

## Cấu trúc

```
database/
├── init.sql       # Script khởi tạo schema (team tự thiết kế)
└── README.md
```

## Cách hoạt động

- Khi chạy `docker compose up`, container PostgreSQL sẽ tự động thực thi tất cả file `.sql` trong thư mục này (theo thứ tự alphabet) **lần đầu tiên** khởi tạo.
- Nếu muốn tách schema thành nhiều file, đặt tên theo thứ tự:
  ```
  01_create_tables.sql
  02_seed_data.sql
  03_indexes.sql
  ```

## Lưu ý

- Script **chỉ chạy khi volume `postgres_data` chưa tồn tại**.
- Muốn reset database hoàn toàn:
  ```bash
  docker compose down -v
  docker compose up -d postgres
  ```
- Kết nối trực tiếp vào database:
  ```bash
  docker compose exec postgres psql -U cinem_user -d cinem_db
  ```
