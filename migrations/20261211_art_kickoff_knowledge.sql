CREATE TABLE IF NOT EXISTS knowledge_base (
  kb_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL CHECK (subject_key IN ('cn','math','en','phys','chem','politics','bio','hist','geo')),
  node_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (length(trim(category)) > 0),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  plain_definition TEXT NOT NULL CHECK (length(trim(plain_definition)) BETWEEN 1 AND 150),
  textbook_ref TEXT NOT NULL CHECK (length(trim(textbook_ref)) > 0),
  formula_or_template TEXT NOT NULL CHECK (length(trim(formula_or_template)) > 0),
  trap_comparison TEXT NOT NULL CHECK (json_valid(trap_comparison)),
  svg_diagram TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_base_subject_node
  ON knowledge_base(subject_key, node_id, kb_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_base_subject_category
  ON knowledge_base(subject_key, category, kb_id);
