CREATE TABLE IF NOT EXISTS knowledge_lesson_model_links (
  section_id TEXT NOT NULL REFERENCES knowledge_textbook_lesson_guides(section_id) ON DELETE CASCADE,
  model_id TEXT NOT NULL,
  q_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (section_id,model_id,q_id),
  CHECK (length(model_id) BETWEEN 1 AND 128 AND model_id NOT GLOB '*[^A-Za-z0-9_:-]*'),
  CHECK (length(q_id) BETWEEN 1 AND 128 AND q_id NOT GLOB '*[^A-Za-z0-9_:-]*')
);

CREATE INDEX IF NOT EXISTS idx_knowledge_lesson_model_question ON knowledge_lesson_model_links(q_id,section_id,model_id);
