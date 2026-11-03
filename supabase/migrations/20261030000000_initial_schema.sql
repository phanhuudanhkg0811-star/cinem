-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261030000000_initial_schema.sql (V2 - SAD Bounded Contexts)
-- Description: Master relational & vector schema for 6 Architectural Components
-- Compatibility: PostgreSQL 16+ with pgvector & UUID
-- ====================================================================

-- --------------------------------------------------------------------
-- 0. EXTENSIONS
-- --------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

DO $$ 
BEGIN
    CREATE EXTENSION IF NOT EXISTS "vector";
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Extension vector could not be loaded immediately (will be active on Supabase/pgvector runtime).';
END $$;

-- --------------------------------------------------------------------
-- 1. COMPONENT 4.1: IDENTITY ACCESS (com.cinem.identity) - UC01, UC18
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    role VARCHAR(30) NOT NULL DEFAULT 'ROLE_CUSTOMER' 
        CHECK (role IN ('ROLE_CUSTOMER', 'ROLE_STAFF', 'ROLE_ADMIN')),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' 
        CHECK (status IN ('ACTIVE', 'LOCKED', 'SUSPENDED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(50) NOT NULL,
    entity_id VARCHAR(50),
    details JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 2. COMPONENT 4.2: THEATER CATALOG (com.cinem.catalog) - UC02, UC11, UC12, UC14
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS genres (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    slug VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS movies (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    synopsis TEXT,
    duration_minutes INT NOT NULL CHECK (duration_minutes > 0),
    release_date DATE NOT NULL,
    poster_url VARCHAR(500),
    trailer_url VARCHAR(500),
    age_rating VARCHAR(10) NOT NULL DEFAULT 'P' 
        CHECK (age_rating IN ('P', 'K', 'T13', 'T16', 'T18')),
    status VARCHAR(20) NOT NULL DEFAULT 'COMING_SOON' 
        CHECK (status IN ('NOW_SHOWING', 'COMING_SOON', 'ARCHIVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movie_genres (
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    genre_id INT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (movie_id, genre_id)
);

CREATE TABLE IF NOT EXISTS screening_rooms (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    room_type VARCHAR(20) NOT NULL DEFAULT 'ROOM_2D' 
        CHECK (room_type IN ('ROOM_2D', 'ROOM_3D', 'ROOM_IMAX')),
    total_seats INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' 
        CHECK (status IN ('ACTIVE', 'MAINTENANCE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS physical_seats (
    id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES screening_rooms(id) ON DELETE CASCADE,
    seat_row VARCHAR(5) NOT NULL,
    seat_column INT NOT NULL CHECK (seat_column > 0),
    seat_code VARCHAR(10) NOT NULL, -- e.g. "A01", "B05"
    seat_type VARCHAR(20) NOT NULL DEFAULT 'STANDARD' 
        CHECK (seat_type IN ('STANDARD', 'VIP', 'SWEETBOX', 'BLOCKED')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_room_seat_position UNIQUE (room_id, seat_row, seat_column)
);

CREATE TABLE IF NOT EXISTS showtimes (
    id BIGSERIAL PRIMARY KEY,
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE RESTRICT,
    room_id BIGINT NOT NULL REFERENCES screening_rooms(id) ON DELETE RESTRICT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    base_price INT NOT NULL CHECK (base_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' 
        CHECK (status IN ('SCHEDULED', 'OPEN_BOOKING', 'CANCELLED', 'COMPLETED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_showtime_duration CHECK (end_time > start_time)
);

-- --------------------------------------------------------------------
-- 3. COMPONENT 4.3: TICKETING RESERVATION (com.cinem.ticketing) - UC03, UC08, UC04, UC05, UC15
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS booking_orders (
    id BIGSERIAL PRIMARY KEY,
    order_code VARCHAR(32) NOT NULL UNIQUE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    showtime_id BIGINT NOT NULL REFERENCES showtimes(id) ON DELETE RESTRICT,
    seat_subtotal INT NOT NULL DEFAULT 0 CHECK (seat_subtotal >= 0),
    fnb_subtotal INT NOT NULL DEFAULT 0 CHECK (fnb_subtotal >= 0),
    discount_amount INT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_amount INT NOT NULL CHECK (total_amount >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT' 
        CHECK (status IN ('PENDING_PAYMENT', 'PAID', 'PAYMENT_FAILED', 'CANCELLED', 'PENDING_RECONCILIATION')),
    guest_email VARCHAR(255),
    guest_phone VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tickets (
    ticket_uuid UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_code VARCHAR(32) NOT NULL UNIQUE,
    booking_order_id BIGINT NOT NULL REFERENCES booking_orders(id) ON DELETE CASCADE,
    showtime_id BIGINT NOT NULL REFERENCES showtimes(id) ON DELETE RESTRICT,
    seat_id BIGINT NOT NULL REFERENCES physical_seats(id) ON DELETE RESTRICT,
    seat_code VARCHAR(10) NOT NULL,
    unit_price INT NOT NULL CHECK (unit_price >= 0),
    qr_payload TEXT NOT NULL,
    hmac_signature VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED' 
        CHECK (status IN ('ISSUED', 'CHECKED_IN', 'EXPIRED', 'CANCELLED')),
    checked_in_at TIMESTAMPTZ,
    checked_in_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    gate_id VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- CRITICAL ANTI-DOUBLE-BOOKING CONSTRAINT AT DB LAYER
    CONSTRAINT uk_showtime_physical_seat UNIQUE (showtime_id, seat_id)
);

CREATE TABLE IF NOT EXISTS payment_transactions (
    id BIGSERIAL PRIMARY KEY,
    booking_order_id BIGINT NOT NULL REFERENCES booking_orders(id) ON DELETE RESTRICT,
    gateway_txn_ref VARCHAR(100) NOT NULL UNIQUE,
    payment_channel VARCHAR(30) NOT NULL 
        CHECK (payment_channel IN ('VNPAY', 'MOMO', 'VIETQR', 'MOCK_FALLBACK')),
    amount INT NOT NULL CHECK (amount >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' 
        CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
    gateway_response JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 4. COMPONENT 4.4: POINT OF SALE (com.cinem.pos) - UC16
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS fnb_items (
    id BIGSERIAL PRIMARY KEY,
    item_name VARCHAR(100) NOT NULL,
    item_type VARCHAR(20) NOT NULL 
        CHECK (item_type IN ('POPCORN', 'DRINK', 'COMBO')),
    unit_price INT NOT NULL CHECK (unit_price >= 0),
    stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    image_url VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fnb_orders (
    id BIGSERIAL PRIMARY KEY,
    pos_receipt_code VARCHAR(32) NOT NULL UNIQUE,
    booking_order_id BIGINT REFERENCES booking_orders(id) ON DELETE SET NULL, -- nullable for counter walk-in
    staff_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    total_amount INT NOT NULL CHECK (total_amount >= 0),
    payment_method VARCHAR(30) NOT NULL 
        CHECK (payment_method IN ('CASH', 'CARD', 'INTEGRATED_ONLINE')),
    fulfillment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' 
        CHECK (fulfillment_status IN ('PENDING', 'FULFILLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fnb_order_lines (
    id BIGSERIAL PRIMARY KEY,
    fnb_order_id BIGINT NOT NULL REFERENCES fnb_orders(id) ON DELETE CASCADE,
    fnb_item_id BIGINT NOT NULL REFERENCES fnb_items(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    subtotal_price INT NOT NULL CHECK (subtotal_price >= 0)
);

-- --------------------------------------------------------------------
-- 5. COMPONENT 4.5: CUSTOMER ENGAGEMENT (com.cinem.engagement) - UC06, UC07, UC09, UC10
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chat_sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
    id BIGSERIAL PRIMARY KEY,
    session_id VARCHAR(64) NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
    sender_role VARCHAR(10) NOT NULL CHECK (sender_role IN ('USER', 'BOT')),
    message_content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movie_reviews (
    id BIGSERIAL PRIMARY KEY,
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating_stars INT NOT NULL CHECK (rating_stars >= 1 AND rating_stars <= 5),
    review_text TEXT,
    is_verified_buyer BOOLEAN NOT NULL DEFAULT FALSE,
    sentiment_score DOUBLE PRECISION DEFAULT 0.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_user_movie_review UNIQUE (movie_id, user_id)
);

CREATE TABLE IF NOT EXISTS review_ai_summaries (
    id BIGSERIAL PRIMARY KEY,
    movie_id BIGINT NOT NULL UNIQUE REFERENCES movies(id) ON DELETE CASCADE,
    summary_text TEXT NOT NULL,
    pros_cons_json JSONB DEFAULT '{}'::jsonb,
    total_analyzed_reviews INT NOT NULL DEFAULT 0,
    last_updated TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS loyalty_accounts (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    current_points INT NOT NULL DEFAULT 0 CHECK (current_points >= 0),
    membership_tier VARCHAR(20) NOT NULL DEFAULT 'SILVER' 
        CHECK (membership_tier IN ('SILVER', 'GOLD', 'PLATINUM')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
    txn_id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES loyalty_accounts(user_id) ON DELETE CASCADE,
    booking_order_id BIGINT REFERENCES booking_orders(id) ON DELETE SET NULL,
    point_delta INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    transaction_time TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS knowledge_documents (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL 
        CHECK (category IN ('POLICY', 'FAQ', 'THEATER_INFO', 'PRICING_INFO')),
    content TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
        CREATE TABLE IF NOT EXISTS knowledge_embeddings (
            id BIGSERIAL PRIMARY KEY,
            document_id BIGINT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
            chunk_content TEXT NOT NULL,
            embedding vector(768),
            metadata JSONB,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_embeddings_hnsw_cosine 
            ON knowledge_embeddings USING hnsw (embedding vector_cosine_ops);
    ELSE
        CREATE TABLE IF NOT EXISTS knowledge_embeddings (
            id BIGSERIAL PRIMARY KEY,
            document_id BIGINT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
            chunk_content TEXT NOT NULL,
            embedding_fallback TEXT,
            metadata JSONB,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    END IF;
END $$;

-- --------------------------------------------------------------------
-- 6. COMPONENT 4.6: REVENUE OPTIMIZATION (com.cinem.revenue) - UC13, UC17, UC18
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS pricing_rules (
    id BIGSERIAL PRIMARY KEY,
    rule_name VARCHAR(100) NOT NULL,
    room_type VARCHAR(20) NOT NULL 
        CHECK (room_type IN ('ROOM_2D', 'ROOM_3D', 'ROOM_IMAX')),
    seat_type VARCHAR(20) NOT NULL 
        CHECK (seat_type IN ('STANDARD', 'VIP', 'SWEETBOX')),
    surcharge_amount INT NOT NULL DEFAULT 0,
    discount_percentage DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    applies_on_weekend BOOLEAN NOT NULL DEFAULT FALSE,
    peak_start_hour INT NOT NULL DEFAULT 18,
    peak_end_hour INT NOT NULL DEFAULT 22,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS revenue_reports (
    report_id BIGSERIAL PRIMARY KEY,
    report_date DATE NOT NULL UNIQUE,
    total_ticket_sales BIGINT NOT NULL DEFAULT 0,
    total_fnb_sales BIGINT NOT NULL DEFAULT 0,
    average_occupancy_rate DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 7. PERFORMANCE INDEXES
-- --------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_movies_status ON movies(status);
CREATE INDEX IF NOT EXISTS idx_movies_title_trgm ON movies USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_physical_seats_room ON physical_seats(room_id);
CREATE INDEX IF NOT EXISTS idx_showtimes_movie ON showtimes(movie_id);
CREATE INDEX IF NOT EXISTS idx_showtimes_conflict ON showtimes(room_id, start_time, end_time);

CREATE INDEX IF NOT EXISTS idx_booking_orders_code ON booking_orders(order_code);
CREATE INDEX IF NOT EXISTS idx_booking_orders_user ON booking_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_booking_orders_showtime ON booking_orders(showtime_id);
CREATE INDEX IF NOT EXISTS idx_booking_orders_status ON booking_orders(status);

CREATE INDEX IF NOT EXISTS idx_tickets_order ON tickets(booking_order_id);
CREATE INDEX IF NOT EXISTS idx_tickets_showtime ON tickets(showtime_id);
CREATE INDEX IF NOT EXISTS idx_tickets_seat ON tickets(seat_id);

CREATE INDEX IF NOT EXISTS idx_fnb_orders_receipt ON fnb_orders(pos_receipt_code);
CREATE INDEX IF NOT EXISTS idx_fnb_order_lines_order ON fnb_order_lines(fnb_order_id);

CREATE INDEX IF NOT EXISTS idx_movie_reviews_movie ON movie_reviews(movie_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);
