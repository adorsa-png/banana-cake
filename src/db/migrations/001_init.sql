CREATE TABLE IF NOT EXISTS simulations (
  id             TEXT    PRIMARY KEY,
  label          TEXT,
  algorithm      TEXT    NOT NULL CHECK (algorithm IN ('SSTF', 'CSCAN')),
  disk_size      INTEGER NOT NULL CHECK (disk_size >= 2),
  initial_head   INTEGER NOT NULL CHECK (initial_head >= 0 AND initial_head < disk_size),
  direction      TEXT    CHECK (direction IN ('UP', 'DOWN')),
  requests       TEXT    NOT NULL,
  request_count  INTEGER NOT NULL,
  total_movement INTEGER NOT NULL,
  average_seek   REAL    NOT NULL,
  result         TEXT    NOT NULL,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT    NOT NULL,

  CHECK (
    (algorithm = 'CSCAN' AND direction IS NOT NULL) OR
    (algorithm = 'SSTF'  AND direction IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_simulations_created_at
  ON simulations (created_at);

CREATE INDEX IF NOT EXISTS idx_simulations_algorithm_created_at
  ON simulations (algorithm, created_at);
