-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261030000000_initial_schema.sql
-- Description: Master relational & vector schema for all 18 core use cases
-- Compatibility: PostgreSQL 16+ with pgvector & UUID
-- ====================================================================

-- --------------------------------------------------------------------
-- 0. EXTENSIONS
-- --------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Enable pgvector for UC06 CinemBot RAG vector similarity search
DO $$ 
BEGIN
    CREATE EXTENSION IF NOT EXISTS "vector";
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Extension vector could not be loaded immediately (will be active on Supabase/pgvector runtime).';
END $$;

-- --------------------------------------------------------------------
-- 1. SECURITY & ACCESS CONTROL (RBAC) - UC01, UC18
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role_id INT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    loyalty_points INT NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'LOCKED')),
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
-- 2. MOVIE CATALOG & METADATA - UC02, UC11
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
    end_date DATE,
    age_rating VARCHAR(10) NOT NULL DEFAULT 'P' CHECK (age_rating IN ('P', 'K', 'T13', 'T16', 'T18')),
    poster_url VARCHAR(500),
    trailer_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'COMING_SOON' CHECK (status IN ('COMING_SOON', 'NOW_SHOWING', 'ENDED', 'ARCHIVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movie_genres (
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    genre_id INT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (movie_id, genre_id)
);

-- --------------------------------------------------------------------
-- 3. AUDITORIUMS, SEATS & FLEXIBLE PRICING - UC12, UC13
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS auditoriums (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    format VARCHAR(20) NOT NULL DEFAULT '2D' CHECK (format IN ('2D', '3D', 'IMAX_LASER', '4DX')),
    total_seats INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS seats (
    id BIGSERIAL PRIMARY KEY,
    auditorium_id BIGINT NOT NULL REFERENCES auditoriums(id) ON DELETE CASCADE,
    seat_row VARCHAR(5) NOT NULL,
    seat_col INT NOT NULL CHECK (seat_col > 0),
    seat_type VARCHAR(20) NOT NULL DEFAULT 'STANDARD' CHECK (seat_type IN ('STANDARD', 'VIP', 'COUPLE', 'BLOCKED')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_auditorium_seat_position UNIQUE (auditorium_id, seat_row, seat_col)
);

CREATE TABLE IF NOT EXISTS pricing_rules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    day_type VARCHAR(20) NOT NULL DEFAULT 'ALL' CHECK (day_type IN ('ALL', 'WEEKDAY', 'WEEKEND', 'HOLIDAY')),
    time_slot VARCHAR(20) NOT NULL DEFAULT 'ALL' CHECK (time_slot IN ('ALL', 'MORNING', 'REGULAR', 'GOLDEN_HOUR')),
    seat_type VARCHAR(20) NOT NULL DEFAULT 'STANDARD' CHECK (seat_type IN ('STANDARD', 'VIP', 'COUPLE')),
    format VARCHAR(20) NOT NULL DEFAULT '2D' CHECK (format IN ('2D', '3D', 'IMAX_LASER', '4DX')),
    surcharge NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    multiplier NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 4. SHOWTIMES & SCHEDULING - UC14
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS showtimes (
    id BIGSERIAL PRIMARY KEY,
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE RESTRICT,
    auditorium_id BIGINT NOT NULL REFERENCES auditoriums(id) ON DELETE RESTRICT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    base_price NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'OPEN', 'CLOSED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_showtime_duration CHECK (end_time > start_time)
);

-- --------------------------------------------------------------------
-- 5. CONCESSIONS & F&B POINT OF SALE (POS) - UC04, UC16
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS fnb_items (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(30) NOT NULL CHECK (category IN ('POPCORN', 'DRINK', 'COMBO', 'SNACK')),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    stock_quantity INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    image_url VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 6. BOOKINGS, TICKETS & GATE CHECK-IN - UC03, UC04, UC05, UC15
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS bookings (
    id BIGSERIAL PRIMARY KEY,
    order_code VARCHAR(32) NOT NULL UNIQUE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    guest_email VARCHAR(255),
    guest_phone VARCHAR(20),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
    final_amount NUMERIC(12, 2) NOT NULL CHECK (final_amount >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT' 
        CHECK (status IN ('PENDING_PAYMENT', 'PAID', 'CANCELLED', 'EXPIRED', 'PENDING_RECONCILIATION')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tickets (
    id BIGSERIAL PRIMARY KEY,
    ticket_code VARCHAR(32) NOT NULL UNIQUE,
    booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    showtime_id BIGINT NOT NULL REFERENCES showtimes(id) ON DELETE RESTRICT,
    seat_id BIGINT NOT NULL REFERENCES seats(id) ON DELETE RESTRICT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    qr_payload TEXT NOT NULL,
    qr_signature VARCHAR(255) NOT NULL, -- Cryptographic HMAC-SHA256 signature
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED' CHECK (status IN ('ISSUED', 'CHECKED_IN', 'CANCELLED')),
    checked_in_at TIMESTAMPTZ,
    checked_in_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- CRITICAL GUARANTEE: Impossible to double-book a seat for the same showtime at DB layer!
    CONSTRAINT uk_showtime_seat_booking UNIQUE (showtime_id, seat_id)
);

CREATE TABLE IF NOT EXISTS booking_fnb (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    fnb_item_id BIGINT NOT NULL REFERENCES fnb_items(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PREPARED', 'COLLECTED', 'CANCELLED'))
);

-- --------------------------------------------------------------------
-- 7. PAYMENTS & GATEWAYS - UC04
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('VNPAY', 'MOMO', 'VIETQR', 'MOCK_PAYMENT')),
    transaction_code VARCHAR(100) NOT NULL UNIQUE,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
    gateway_response JSONB,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 8. REVIEWS & LOYALTY PROGRAM - UC09, UC10, UC07
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS loyalty_ledgers (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    points_change INT NOT NULL,
    current_balance INT NOT NULL CHECK (current_balance >= 0),
    reason VARCHAR(50) NOT NULL CHECK (reason IN ('TICKET_PURCHASE', 'VOUCHER_REDEMPTION', 'SIGNUP_BONUS', 'ADMIN_ADJUSTMENT')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
    id BIGSERIAL PRIMARY KEY,
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    is_verified_buyer BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' CHECK (status IN ('PENDING', 'APPROVED', 'FLAGGED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_user_movie_review UNIQUE (user_id, movie_id, booking_id)
);

CREATE TABLE IF NOT EXISTS movie_ai_summaries (
    id BIGSERIAL PRIMARY KEY,
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE UNIQUE,
    pros TEXT[] NOT NULL DEFAULT '{}',
    cons TEXT[] NOT NULL DEFAULT '{}',
    consensus TEXT NOT NULL,
    total_reviews_analyzed INT NOT NULL DEFAULT 0,
    average_rating NUMERIC(3, 2),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------------------------
-- 9. AI RAG KNOWLEDGE BASE (CINEMBOT) - UC06
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS knowledge_documents (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('POLICY', 'FAQ', 'THEATER_INFO', 'PRICING_INFO')),
    content TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Dynamic conditional table creation for vector embeddings
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
        CREATE TABLE IF NOT EXISTS knowledge_embeddings (
            id BIGSERIAL PRIMARY KEY,
            document_id BIGINT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
            chunk_content TEXT NOT NULL,
            embedding vector(768), -- Standard dimensionality for Google Gemini text-embedding-004
            metadata JSONB,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        -- Build HNSW index for sub-second cosine distance searches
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
-- 10. PERFORMANCE INDEXES
-- --------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_movies_status ON movies(status);
CREATE INDEX IF NOT EXISTS idx_movies_release_date ON movies(release_date);
CREATE INDEX IF NOT EXISTS idx_movies_title_trgm ON movies USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_seats_auditorium ON seats(auditorium_id);
CREATE INDEX IF NOT EXISTS idx_showtimes_movie_time ON showtimes(movie_id, start_time);
CREATE INDEX IF NOT EXISTS idx_showtimes_conflict_detector ON showtimes(auditorium_id, start_time, end_time);

CREATE INDEX IF NOT EXISTS idx_bookings_order_code ON bookings(order_code);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

CREATE INDEX IF NOT EXISTS idx_tickets_booking ON tickets(booking_id);
CREATE INDEX IF NOT EXISTS idx_tickets_showtime ON tickets(showtime_id);
CREATE INDEX IF NOT EXISTS idx_tickets_code ON tickets(ticket_code);

CREATE INDEX IF NOT EXISTS idx_reviews_movie ON reviews(movie_id);
CREATE INDEX IF NOT EXISTS idx_fnb_category ON fnb_items(category);
