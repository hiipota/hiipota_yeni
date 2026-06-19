export function parseBands(bandsStr: string) {
  try {
    const parsed = JSON.parse(bandsStr || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function resolveBand(score: number, bandsStr: string, examType: string) {
  const bands = parseBands(bandsStr);
  const examBands = bands.find((b: any) => b.examType === examType) || bands.find((b: any) => b.examType === 'DEFAULT') || {
    ranges: [
      { min: 0, max: 49, label: 'Yetersiz', color: 'red' },
      { min: 50, max: 69, label: 'Orta', color: 'amber' },
      { min: 70, max: 100, label: 'Ba�ar�l�', color: 'green' }
    ]
  };

  const range = examBands.ranges.find((r: any) => score >= r.min && score <= r.max);
  return range || { label: 'Bilinmiyor', color: 'slate' };
}
