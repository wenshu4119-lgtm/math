const audioDirections = [
  '听力', '听说考试', '听力测试', '听下面', '听录音', '听对话', '听短文', '根据录音', '根据所听',
  'listening test', 'listening comprehension', 'listening practice', 'listening exercise', 'listening section',
  'listen to the recording', 'listen to the conversation', 'listen to the dialogue', 'listen to the audio',
  'listen to the following', 'listen to each', 'you will hear', 'you are going to hear'
];

const englishAudio = /听\s*力|听说考试|英语听说|口语考试|听录音|听对话|听短文|听下面|根据录音|根据所听|\blistening\s+(?:test|comprehension|practice|exercise|section)\b|\blisten\s+to\s+(?:the|each|an?)\s+(?:(?:following\s+)?(?:recording|dialogue|conversation|audio)|following)\b|\byou\s+(?:will|are going to)\s+hear\b/iu;

export function containsEnglishAudio(value) {
  const content = String(value || '').replace(/(?:不含|不涉及|不考|没有|排除|去除|[无非])(?:英语)?听\s*力/gu, '');
  return /^\s*listening\s*$/iu.test(content) || englishAudio.test(content);
}

const text = "LOWER(COALESCE(q.stem_text, ''))";
// The prefilters are necessary conditions for a match, never a replacement
// for the original phrase rules. Skip dozens of LOWER scans on ordinary stems.
const guards = audioDirections.map(direction => `instr(${text}, '${direction}')=0`).join(' AND ');
const writtenStem = `CASE WHEN instr(coalesce(q.stem_text,''),'听')=0
    AND instr(coalesce(q.stem_text,''),'录音')=0
    AND instr(${text},'listen')=0 AND instr(${text},'hear')=0
    THEN 1 ELSE (${guards}) END`;

export const ENGLISH_WRITTEN_QUESTION_SQL = `(q.subject_key <> 'en' OR (
  COALESCE(q.manual_node_id, '') <> 'senior_en_c26'
  AND COALESCE(q.manual_node_id, '') NOT GLOB 'senior_en_c26_*'
  AND COALESCE(q.manual_node_id, '') NOT IN (
    WITH RECURSIVE english AS MATERIALIZED (
      SELECT node_id,parent_id,stage,title FROM manual_nodes WHERE subject_key='en'
    ), audio_nodes(node_id, stage) AS (
      SELECT n.node_id, n.stage FROM english n WHERE (n.title LIKE '%听力%' OR n.title LIKE '%听说考试%' OR lower(n.title) LIKE '%listening%')
      UNION
      SELECT n.node_id, n.stage FROM audio_nodes a CROSS JOIN english n ON n.parent_id=a.node_id AND n.stage=a.stage
    ) SELECT node_id FROM audio_nodes
  )
  AND ${writtenStem}
))`;
