export function normalize(value) {
  return String(value ?? '').normalize('NFC').replace(/[’‘]/g, "'").trim()
    .replace(/^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu, '').replace(/\s+/gu, ' ').toLowerCase();
}

export function checkAnswer(question, answer) {
  if (Array.isArray(answer)) {
    const goal = [question.answer_tokens, ...(question.accepted_variants || [])].filter(a => a?.length)
      .map(tokens => tokens.map(normalize));
    const given = answer.map(normalize);
    if (goal.some(tokens => tokens.length === given.length && tokens.every((t, i) => t === given[i]))) return {correct: true};
    for (const tokens of goal) {
      if (given.length !== tokens.length + 1) continue;
      const extra = given.findIndex((_, i) => given.filter((__, j) => i !== j).every((t, k) => tokens[k] === t));
      if (extra !== -1) return {correct: false, extra: answer[extra]};
    }
    return {correct: false};
  }
  return {correct: Number.isInteger(answer) && answer >= 0 && answer < (question.options?.length || 0) && answer === question.correct_option};
}
