CREATE TABLE IF NOT EXISTS knowledge_textbook_lesson_guides (
  section_id TEXT PRIMARY KEY NOT NULL REFERENCES knowledge_textbook_sections(section_id) ON DELETE CASCADE,
  textbook_ref TEXT NOT NULL DEFAULT '' CHECK (length(textbook_ref) <= 500),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  lesson_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(lesson_json) AND json_type(lesson_json) = 'object'),
  review_status TEXT NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft','approved','rejected')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (length(section_id) BETWEEN 1 AND 128 AND section_id NOT GLOB '*[^A-Za-z0-9_:-]*'),
  CHECK (review_status <> 'approved' OR (
    length(trim(COALESCE(reviewed_by,''))) > 0 AND datetime(reviewed_at) IS NOT NULL
    AND length(trim(textbook_ref)) > 0
    AND COALESCE(json_type(lesson_json,'$.topics'),'')='array'
    AND json_array_length(lesson_json,'$.topics') BETWEEN 1 AND 16
    AND length(trim(COALESCE(json_extract(lesson_json,'$.overview'),''))) > 0
  ))
);

CREATE TABLE IF NOT EXISTS knowledge_lesson_node_links (
  section_id TEXT NOT NULL REFERENCES knowledge_textbook_lesson_guides(section_id) ON DELETE CASCADE,
  node_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (section_id,node_id,topic_id),
  CHECK (length(node_id) BETWEEN 1 AND 128 AND node_id NOT GLOB '*[^A-Za-z0-9_:-]*'),
  CHECK (length(topic_id) BETWEEN 1 AND 128 AND topic_id NOT GLOB '*[^A-Za-z0-9_:-]*')
);

CREATE INDEX IF NOT EXISTS idx_knowledge_lesson_nodes_reverse ON knowledge_lesson_node_links(node_id,section_id,topic_id);
