-- Preserve normal question and catalog deletion for the initial v1 data import.
-- Execute the complete file as one remote D1 import transaction.
SELECT CASE WHEN (SELECT count(*) FROM art_foundation_pack_items) <> 360
  OR EXISTS (SELECT 1 FROM art_foundation_pack_items WHERE q_id NOT GLOB 'art_foundation_pack_v1_*')
  THEN abs(-9223372036854775808) END;

CREATE TABLE art_foundation_pack_items_cascade (
  q_id TEXT NOT NULL PRIMARY KEY REFERENCES question_bank(q_id) ON DELETE CASCADE,
  node_id TEXT NOT NULL REFERENCES manual_nodes(node_id) ON DELETE CASCADE,
  tags TEXT NOT NULL CHECK (json_valid(tags) AND json_type(tags) = 'array' AND json_extract(tags, '$[0]') IS 'art_foundation_pack'),
  week INTEGER NOT NULL CHECK (week BETWEEN 1 AND 3),
  topic TEXT NOT NULL CHECK (length(trim(topic)) >= 2),
  process_svg TEXT NOT NULL DEFAULT ''
);

INSERT INTO art_foundation_pack_items_cascade (q_id, node_id, tags, week, topic, process_svg)
SELECT q_id, node_id, tags, week, topic, process_svg FROM art_foundation_pack_items;

SELECT CASE WHEN EXISTS (
  SELECT q_id, node_id, tags, week, topic, process_svg FROM art_foundation_pack_items
  EXCEPT SELECT q_id, node_id, tags, week, topic, process_svg FROM art_foundation_pack_items_cascade
) OR (SELECT count(*) FROM art_foundation_pack_items_cascade) <> 360
THEN abs(-9223372036854775808) END;

ALTER TABLE art_foundation_pack_items RENAME TO art_foundation_pack_items_before_cascade;
ALTER TABLE art_foundation_pack_items_cascade RENAME TO art_foundation_pack_items;
DROP TABLE art_foundation_pack_items_before_cascade;
