CREATE TABLE IF NOT EXISTS trees (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  style      TEXT NOT NULL DEFAULT 'forest',
  topper     TEXT NOT NULL DEFAULT '⭐',
  scene      TEXT NOT NULL DEFAULT 'pines',
  owner_key  TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS wishes (
  id         SERIAL PRIMARY KEY,
  tree_id    TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
  author     TEXT NOT NULL,
  message    TEXT NOT NULL,
  ornament   TEXT NOT NULL,
  is_public  BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wishes_tree_id_idx ON wishes(tree_id);
