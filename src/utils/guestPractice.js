export function parseGuestRound(raw, questionsByCategory) {
  try {
    const stored = JSON.parse(raw);
    if (!Number.isInteger(stored?.categoryId) || !Array.isArray(stored.answers)) return null;
    const questions = questionsByCategory[stored.categoryId];
    if (!questions || stored.answers.length !== questions.length) return null;
    if (!stored.answers.every((answer, i) => Number.isInteger(answer) && answer >= 0 && answer < questions[i].options.length)) return null;
    return { categoryId: stored.categoryId, answers: stored.answers };
  } catch {
    return null;
  }
}

export function scoreGuestRound(questions, answers) {
  return questions.reduce((total, question, i) => total + Number(answers[i] === question.correctIndex), 0);
}
