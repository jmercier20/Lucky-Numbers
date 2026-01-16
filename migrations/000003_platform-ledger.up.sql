-- Ledger entity
CREATE TABLE IF NOT EXISTS platform.ledger (
    uid UUID REFERENCES platform.user(id) ON DELETE CASCADE,
    gid UUID REFERENCES platform.game(id) ON DELETE CASCADE,
    sid UUID NOT NULL,
    debit INTEGER NOT NULL DEFAULT 0 CHECK ( debit >=0 ),
    credit INTEGER NOT NULL DEFAULT 0 CHECK ( credit >=0 ),
    created_at timestamp(0) with time zone NOT NULL DEFAULT NOW(),
    UNIQUE(uid, gid, sid)
);