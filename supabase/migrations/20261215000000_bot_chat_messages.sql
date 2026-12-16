-- CinemBot conversation history per account, so a logged-in user keeps the
-- same chat (and the bot's long-term context) across devices and logins.
CREATE TABLE IF NOT EXISTS bot_chat_messages (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    sources_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bot_chat_messages_user_id_id ON bot_chat_messages(user_id, id);
