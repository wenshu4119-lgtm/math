// Compare raw counts. Percentages rounded for display never participate in grading.
export function accuracyLight(correct, total) {
  if (!Number.isFinite(correct) || !Number.isFinite(total) || total <= 0 || correct < 0 || correct > total) return 'gray';
  return correct * 10 >= total * 9 ? 'green' : correct * 10 >= total * 8 ? 'yellow' : 'red';
}

export function practiceLight(record) {
  return accuracyLight(Number(record?.correct || 0), Number(record?.attempts || 0));
}
