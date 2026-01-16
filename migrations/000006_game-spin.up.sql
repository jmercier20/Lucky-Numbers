-- SPIN entity
CREATE TABLE IF NOT EXISTS game.spin (
    sid UUID REFERENCES game.state(id),
    win INTEGER NOT NULL CHECK (win >= 0),
    board JSONB,
    UNIQUE(sid)
);