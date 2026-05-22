CREATE TABLE IF NOT EXISTS cma_yanit_durum (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid_hash TEXT NOT NULL,
    anket_id INTEGER NOT NULL,
    personel_id INTEGER,
    durum TEXT DEFAULT 'bekliyor',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(uuid_hash, anket_id)
);
