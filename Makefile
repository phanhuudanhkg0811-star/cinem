.PHONY: help dev up down restart logs db-shell db-check-rag-pgvector clean rag-ingest dev-rag logs-rag rag-db-role rag-db-check

help: ## Hiển thị danh sách commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-15s\033[0m %s\n", $$1, $$2}'

# ---- Development (chạy từng service riêng) ----

dev-db: ## Chạy PostgreSQL và Redis bằng Docker
	docker compose up -d postgres redis

dev-redis: ## Chạy Redis bằng Docker
	docker compose up -d redis

dev-backend: ## Chạy backend (cần Java 21)
	cd cinem-backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

dev-frontend: ## Chạy frontend (cần Node.js)
	cd ticket-frontend && npm run dev

dev-rag: ## Chạy RAG trên máy (cần RAG/.venv); backend Docker cần RAG_BASE_URL=http://host.docker.internal:8001
	docker compose stop rag
	RAG/.venv/bin/python -m RAG serve --host 0.0.0.0 --port 8001

# ---- Docker Compose (chạy tất cả) ----

up: ## Khởi động tất cả services
	docker compose up -d --build

down: ## Dừng tất cả services
	docker compose down

restart: ## Restart tất cả services
	docker compose restart

logs: ## Xem logs tất cả services
	docker compose logs -f

logs-backend: ## Xem logs backend
	docker compose logs -f backend

logs-frontend: ## Xem logs frontend
	docker compose logs -f frontend

logs-rag: ## Xem logs CinemBot RAG
	docker compose logs -f rag

rag-ingest: ## Nạp lại dữ liệu phim/review/chính sách/giá vào pgvector cho CinemBot
	docker compose exec rag python -m RAG ingest

rag-db-role: ## Tạo lại tài khoản DB của CinemBot (cinem_rag: chỉ đọc, chỉ ghi chỉ mục của nó)
	docker compose run --rm rag-db-role

rag-db-check: ## Chứng minh CinemBot chỉ đọc được dữ liệu, không sửa/xóa/tạo bảng được
	docker compose run --rm --no-deps --entrypoint sh rag-db-role -c 'PGUSER=cinem_rag PGPASSWORD="$$RAG_DB_PASSWORD" psql -q -f /rag-sql/check_rag_role.sql'

# ---- Database & Supabase ----

db-shell: ## Kết nối vào PostgreSQL shell
	docker compose exec postgres psql -U cinem_user -d cinem_db

db-check-rag-pgvector: ## Xác nhận migration pgvector 384 đã áp dụng vào PostgreSQL
	powershell -NoProfile -ExecutionPolicy Bypass -File scripts/check-rag-pgvector.ps1 -DockerContext desktop-linux

db-migrate: ## Chạy tuần tự tất cả migrations mới vào PostgreSQL
	docker compose exec -T postgres sh -c 'for f in $$(ls /supabase/migrations/*.sql | sort); do echo "Applying $$f..."; psql -U cinem_user -d cinem_db -f "$$f"; done'

db-seed: ## Nạp toàn bộ dữ liệu mẫu (demo seed data)
	docker compose exec -T postgres psql -U cinem_user -d cinem_db -f /supabase/seeds/demo-data.sql

db-seed-analytics: ## Nạp dữ liệu lịch sử 120 ngày cho dashboard analytics (UC18) và model dự báo UC17 (idempotent)
	docker compose exec -T postgres psql -U cinem_user -d cinem_db -f /supabase/seeds/analytics-history.sql

seed: ## Nạp toàn bộ dữ liệu mẫu (demo seed data)
	docker compose exec -T postgres psql -U cinem_user -d cinem_db -f /supabase/seeds/demo-data.sql

db-reset: ## Reset database (xóa volume và khởi tạo lại)
	docker compose down -v
	docker compose up -d postgres redis

supabase-start: ## Khởi động Supabase local
	npx supabase start

supabase-stop: ## Dừng Supabase local
	npx supabase stop

supabase-reset: ## Reset Supabase DB và nạp seeds
	npx supabase db reset

# ---- Cleanup ----

clean: ## Xóa tất cả containers, volumes, images
	docker compose down -v --rmi local
