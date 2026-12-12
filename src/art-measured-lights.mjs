// Legacy sprint planning assigns A/B/C/D priorities before the first answer.
// These priorities drive lesson placement only. Reports consume measured rows.
// Some historical tables predate planning tags. Read these rows without
// requiring the new columns, and filter only tagged, unmeasured priorities.
export function isPlannedOnly(row) {
  return ['巩固保分','强化抢分','重点攻克','战略放弃'].includes(row.strategy_tag) &&
    !['pending','cleared','second_review'].includes(row.review_queue_status) &&
    !row.variant_passed && !row.recitation_passed && !row.cleared_at && !row.red_since_at;
}

export const measuredArtLight = `(
  strategy_tag IN ('大考核验','周测核验') OR review_queue_status IN ('pending','cleared','second_review')
  OR variant_passed=1 OR recitation_passed=1 OR cleared_at<>'' OR red_since_at<>''
)`;
