CREATE TABLE IF NOT EXISTS knowledge_card_supplements (
  kb_id TEXT PRIMARY KEY NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  textbook_ref TEXT NOT NULL DEFAULT '' CHECK (length(textbook_ref) <= 500),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  mother_q_id TEXT,
  mother_fingerprint TEXT NOT NULL DEFAULT '' CHECK (mother_fingerprint = '' OR
    (length(mother_fingerprint) = 64 AND mother_fingerprint NOT GLOB '*[^a-f0-9]*')),
  mother_source_ref TEXT NOT NULL DEFAULT '' CHECK (length(mother_source_ref) <= 500),
  mother_source_url TEXT NOT NULL DEFAULT '' CHECK (mother_source_url = '' OR mother_source_url LIKE 'https://%'),
  svg_diagram TEXT NOT NULL DEFAULT '' CHECK (length(svg_diagram) <= 40000),
  study_guide_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(study_guide_json) AND json_type(study_guide_json) = 'object'),
  review_status TEXT NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft', 'approved', 'rejected')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (review_status <> 'approved' OR (
    length(trim(COALESCE(reviewed_by, ''))) > 0 AND datetime(reviewed_at) IS NOT NULL
    AND length(trim(textbook_ref)) > 0 AND length(trim(svg_diagram)) > 0
    AND (
      (mother_q_id IS NULL AND mother_fingerprint = '' AND mother_source_ref = '' AND mother_source_url = ''
        AND COALESCE(json_extract(study_guide_json, '$.example.origin'), '') = 'authored')
      OR (length(trim(COALESCE(mother_q_id, ''))) > 0 AND length(mother_fingerprint) = 64
        AND length(trim(source_url)) > 0 AND length(trim(mother_source_ref)) > 0 AND length(trim(mother_source_url)) > 0)
    )
  ))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_supplement_status
  ON knowledge_card_supplements(review_status, kb_id);
