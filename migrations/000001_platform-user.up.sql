-- Platform schema
CREATE SCHEMA IF NOT EXISTS platform;

-- User role
CREATE TYPE platform.USER_ROLE AS ENUM (
    'anonymous',
    'guest',
    'registered',
    'admin'
    );

-- User entity
CREATE TABLE IF NOT EXISTS platform.user (
    id UUID PRIMARY KEY,
    login TEXT NOT NULL,
    pass_hash BYTEA NOT NULL,
    role platform.USER_ROLE NOT NULL,
    coins INTEGER NOT NULL DEFAULT 10000 CHECK ( coins >=0 ),
    created_at timestamp(0) with time zone NOT NULL DEFAULT NOW(),
    UNIQUE(login)
);