CREATE TABLE IF NOT EXISTS featured_projects (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  lead_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  left_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  right_id TEXT REFERENCES projects(id) ON DELETE SET NULL
);
