const presetSubjects = new Set(['cn','hist','geo']);
const juniorPresetSubjects = new Set(['en','phys','chem']);
const blankPattern = /[＿_]{4,}/gu;
const wantsPreset = row => {
  const subject=row?.subject_key || row?.subjectKey;
  return presetSubjects.has(subject) || (juniorPresetSubjects.has(subject) && String(row.item_id || row.itemId || '').startsWith('art_hubei_jun_v1_'));
};

function parseAnswers(value) {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(item => ({ answer:String(typeof item==='string' ? item : item?.answer || '').trim(),
      label:typeof item==='object' ? String(item?.label || '').trim() : '' }));
  } catch (_) { return []; }
}

export function getPresetRecitation(row) {
  if (!wantsPreset(row)) return null;
  const preset = String(row.blank_text || '').trim();
  const explicit = parseAnswers(row.blank_answers_json);
  if (preset && explicit.length && explicit.every(item=>item.answer) && [...preset.matchAll(blankPattern)].length===explicit.length) {
    return { clozeText:preset,answers:explicit.map((item,index)=>({ no:index+1,label:item.label||'预设考点',answer:item.answer })) };
  }

  // Older simulation imports preserve the exact prompt and the filled version as a pair.
  const prompt = String(row.prompt_text || row.promptText || '').trim();
  const full = String(row.content_text || row.contentText || '').trim();
  const matches = [...prompt.matchAll(blankPattern)];
  if (matches.length!==1 || !full) return null;
  const {index,0:gap} = matches[0];
  const prefix=prompt.slice(0,index);
  const suffix=prompt.slice(index+gap.length);
  if ((!prefix && !suffix) || !full.startsWith(prefix) || !full.endsWith(suffix) || full.length<=prefix.length+suffix.length) return null;
  const answer=full.slice(prefix.length,full.length-suffix.length).trim();
  if (!answer || /[＿_]{4,}/u.test(answer)) return null;
  return { clozeText:prompt,answers:[{no:1,label:'预设考点',answer}] };
}

export async function withExplicitRecitationFields(db, rows) {
  const candidates=rows.filter(row=>wantsPreset(row) && !row.blank_answers_json);
  if (!candidates.length) return rows;
  const ids=JSON.stringify(candidates.map(row=>row.item_id));
  const explicit=await db.prepare(`SELECT item_id,subject_key,blank_text,blank_answers_json FROM recitation_items
    WHERE item_id IN (SELECT value FROM json_each(?))`).bind(ids).all().catch(error=>{
    if (/no such table/i.test(error.message)) return {results:[]};
    throw error;
  });
  const index=new Map((explicit.results || []).map(row=>[row.item_id,row]));
  return rows.map(row=>{
    const saved=index.get(row.item_id);
    return saved?.subject_key===row.subject_key ? {...row,blank_text:saved.blank_text,blank_answers_json:saved.blank_answers_json} : row;
  });
}
