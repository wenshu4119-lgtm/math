CREATE TABLE IF NOT EXISTS knowledge_textbook_books (
  book_id TEXT PRIMARY KEY NOT NULL,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  edition TEXT NOT NULL CHECK (length(trim(edition)) > 0),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  CHECK (
    (stage = 'junior' AND subject_key IN ('cn','math','en','phys','chem'))
    OR (stage = 'senior' AND subject_key IN ('cn','math','en','phys','chem','bio','hist','geo','politics'))
  )
);

CREATE INDEX IF NOT EXISTS idx_knowledge_textbook_books_scope ON knowledge_textbook_books(stage, subject_key, sort_order, book_id);

CREATE TABLE IF NOT EXISTS knowledge_textbook_chapters (
  chapter_id TEXT PRIMARY KEY NOT NULL,
  book_id TEXT NOT NULL REFERENCES knowledge_textbook_books(book_id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_knowledge_textbook_chapters_book ON knowledge_textbook_chapters(book_id, sort_order, chapter_id);

CREATE TABLE IF NOT EXISTS knowledge_textbook_sections (
  section_id TEXT PRIMARY KEY NOT NULL,
  chapter_id TEXT NOT NULL REFERENCES knowledge_textbook_chapters(chapter_id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_knowledge_textbook_sections_chapter ON knowledge_textbook_sections(chapter_id, sort_order, section_id);

CREATE TABLE IF NOT EXISTS knowledge_card_placements (
  kb_id TEXT PRIMARY KEY NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  section_id TEXT NOT NULL REFERENCES knowledge_textbook_sections(section_id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_knowledge_card_placements_section ON knowledge_card_placements(section_id, sort_order, kb_id);

CREATE TABLE IF NOT EXISTS knowledge_card_practice_links (
  kb_id TEXT NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  q_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kb_id, q_id)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_card_practice_order ON knowledge_card_practice_links(kb_id, sort_order, q_id);
