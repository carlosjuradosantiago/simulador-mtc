const ROUND_KEY = 'simuladormtc:guest-round:v1';

export function readStoredRound(questionsByCategory) {
  try {
    return parseGuestRound(window.localStorage.getItem(ROUND_KEY), questionsByCategory);
  } catch {
    return null;
  }
}

export function storeRound(round) {
  try {
    window.localStorage.setItem(ROUND_KEY, JSON.stringify(round));
  } catch {
    // El resultado sigue visible en esta pestaña.
  }
}

export function parseGuestRound(raw, questionsByCategory) {
  try {
    const stored = JSON.parse(raw);
    if (!Number.isInteger(stored?.categoryId) || !Array.isArray(stored.answers)) return null;
    const questions = questionsByCategory?.[stored.categoryId];
    if (questionsByCategory && !questions) return null;
    // La portada solo necesita validar el formato de la ronda sin cargar el banco.
    if (stored.answers.length !== (questions?.length ?? 5)) return null;
    if (!stored.answers.every((answer, i) => Number.isInteger(answer) && answer >= 0 && answer < (questions?.[i].options.length ?? 4))) return null;
    return { categoryId: stored.categoryId, answers: stored.answers };
  } catch {
    return null;
  }
}

export function scoreGuestRound(questions, answers) {
  return questions.reduce((total, question, i) => total + Number(answers[i] === question.correctIndex), 0);
}
