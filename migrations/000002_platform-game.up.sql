-- Game entity
CREATE TABLE IF NOT EXISTS platform.game (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL ,
    created_at timestamp(0) with time zone NOT NULL DEFAULT NOW(),
    UNIQUE(title)
);