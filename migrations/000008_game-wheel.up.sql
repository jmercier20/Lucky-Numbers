-- Wheel entity
CREATE TABLE IF NOT EXISTS game.wheel (
    sid UUID REFERENCES game.state(id),
    win INTEGER NOT NULL CHECK (win >= 0),
    roulette JSONB,
    UNIQUE(sid)
);