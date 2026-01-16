-- Game schema
CREATE SCHEMA IF NOT EXISTS game;

-- STATE action
CREATE TYPE game.STATE_ACTION AS ENUM (
    'play',
    'treasure',
    'clover',
    'free-spin',
    're-spin',
    're-base'
    );

-- STATE type
CREATE TYPE game.STATE_TYPE AS ENUM (
    'trivial',
    'composed'
    );


-- updateState entity
CREATE TABLE IF NOT EXISTS game.state (
    id UUID PRIMARY KEY,
    gid UUID NOT NULL,
    uid UUID NOT NULL,
    credit INTEGER NOT NULL CHECK (credit >= 0),
    next_action game.STATE_ACTION NOT NULL,
    prev_action game.STATE_ACTION NOT NULL,
    type game.STATE_TYPE,
    base_id UUID REFERENCES game.state(id),
    re_base_id UUID REFERENCES game.state(id),
    free_spins INTEGER NOT NULL CHECK (free_spins >= 0),
    created_at timestamp(0) with time zone NOT NULL,
    stage JSONB
);

CREATE INDEX user_idx ON game.state (uid);

