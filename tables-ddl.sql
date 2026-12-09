CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(120) NOT NULL,
    email varchar(255) NOT NULL UNIQUE,
    password varchar(255) NOT NULL,
    role varchar(32) NOT NULL DEFAULT 'user',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS refresh_token (
    refresh_token text PRIMARY KEY,
    expired_at timestamp with time zone,
    user_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE characters (
    id uuid DEFAULT gen_random_uuid(),
    name varchar(255) NOT NULL,
    age_label varchar(64) NOT NULL DEFAULT '18 tahun',
    appearance text NOT NULL DEFAULT '',
    traits text NOT NULL,
    personality text NOT NULL,
    background_story text NOT NULL,
    greeting text NOT NULL,
    tags text NOT NULL DEFAULT '',
    avatar_url text,
    user_id uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE chats (
    id uuid DEFAULT gen_random_uuid(),
    character_id uuid NOT NULL,
    title varchar(255) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    user_id uuid,
    PRIMARY KEY (id),
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (character_id) REFERENCES characters (id) ON DELETE CASCADE
);

CREATE TABLE messages (
    id uuid DEFAULT gen_random_uuid(),
    chat_id uuid NOT NULL,
    role varchar(32) NOT NULL,
    content text NOT NULL,
    kind varchar(32) NOT NULL DEFAULT 'text',
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (chat_id) REFERENCES chats (id) ON DELETE CASCADE,
    CONSTRAINT messages_role_check CHECK ((role)::text = ANY (ARRAY['user'::text, 'assistant'::text, 'system'::text])),
    CONSTRAINT messages_kind_check CHECK ((kind)::text = ANY (ARRAY['text'::text, 'image_prompt'::text]))
);

CREATE TABLE memory_notes (
    id uuid DEFAULT gen_random_uuid(),
    character_id uuid NOT NULL,
    chat_id uuid,
    content text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id),
    FOREIGN KEY (character_id) REFERENCES characters (id) ON DELETE CASCADE,
    FOREIGN KEY (chat_id) REFERENCES chats (id) ON DELETE CASCADE
);

CREATE INDEX idx_chats_character_id ON chats (character_id);
CREATE INDEX idx_messages_chat_id ON messages (chat_id);
CREATE INDEX idx_memory_notes_character_id ON memory_notes (character_id);
CREATE INDEX idx_memory_notes_chat_id ON memory_notes (chat_id);
CREATE INDEX IF NOT EXISTS idx_characters_user_id ON characters (user_id);
CREATE INDEX IF NOT EXISTS idx_chats_user_id ON chats (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_token_user_id ON refresh_token (user_id);
