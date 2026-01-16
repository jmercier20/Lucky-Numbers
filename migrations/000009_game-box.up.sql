-- Box entity
CREATE TABLE IF NOT EXISTS game.box (
    sid UUID REFERENCES game.state(id),
    win INTEGER NOT NULL CHECK (win >= 0),
    strides JSONB,
    UNIQUE(sid)
);