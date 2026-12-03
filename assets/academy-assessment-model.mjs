const choiceTypes = new Set(['single', 'multiple', 'boolean', 'scenario', 'chart']);

export function gradeAssessment(items, answers) {
  const review = [];
  let correctCount = 0, questionCount = 0;
  for (const item of items) {
    const input = answers[item.id];
    if (item.type === 'open') {
      if (typeof input !== 'string' || !input.trim() || input.length > 4000) return { invalid: item.id };
      review.push({ id: item.id, answer: input.trim(), correct: null });
      continue;
    }
    if (!choiceTypes.has(item.type) || !Array.isArray(input) || !input.length ||
        (item.type !== 'multiple' && input.length !== 1) ||
        new Set(input).size !== input.length || input.some(id => !item.options.some(option => option.id === id))) {
      return { invalid: item.id };
    }
    const correct = input.length === item.correct.length && input.every(id => item.correct.includes(id));
    const answer = item.options.map(option => option.id).filter(id => input.includes(id));
    questionCount += 1;
    if (correct) correctCount += 1;
    review.push({ id: item.id, answer, correct });
  }
  return {
    review, correctCount, questionCount, score: questionCount ? 100 * correctCount / questionCount : null,
  };
}

export function assessmentStats(values) {
  const sorted = [...values].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const scores = sorted.map(row => row.score).filter(Number.isFinite);
  const gaps = new Map();
  for (const row of sorted) {
    const byId = new Map(row.items.map(item => [item.id, item]));
    for (const answer of row.review) {
      if (answer.correct !== false) continue;
      const item = byId.get(answer.id);
      if (!item) continue;
      const gap = gaps.get(item.concept) || { id: item.concept, label: item.conceptTitle, missed: 0 };
      gap.missed += 1;
      gaps.set(item.concept, gap);
    }
  }
  return {
    sorted, latest: sorted[0]?.score ?? null,
    best: scores.length ? scores.reduce((best, score) => Math.max(best, score), 0) : null,
    average: scores.length ? scores.reduce((total, score) => total + score, 0) / scores.length : null,
    gaps: [...gaps.values()].sort((a, b) => b.missed - a.missed || a.id.localeCompare(b.id)),
  };
}
