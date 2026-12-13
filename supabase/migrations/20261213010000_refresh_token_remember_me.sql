-- Preserve the browser-session versus persistent-cookie choice during token rotation.
-- Sessions issued by earlier versions keep their previous persistent behavior.
ALTER TABLE refresh_tokens
    ADD COLUMN IF NOT EXISTS remember_me BOOLEAN NOT NULL DEFAULT TRUE;
