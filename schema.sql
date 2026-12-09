CREATE TABLE IF NOT EXISTS photo_content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  content TEXT NOT NULL,
  revision TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  space TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  email_sent INTEGER NOT NULL DEFAULT 0
);

