import { readFileSync } from 'node:fs';

// Las claves provienen del PDF histórico y permiten conservar sus IDs.
const urbanLimits = JSON.parse(readFileSync(new URL('./urban-speed-limits.json', import.meta.url), 'utf8'));

export function withCurrentTrafficAnswer(question) {
  const correctAnswer = urbanLimits[question.id];
  if (!correctAnswer || question.correctAnswer === correctAnswer) return question;

  const historicalAnswer = question.correctAnswer;
  const avenue = correctAnswer === '50 km/h';
  const options = question.options.map((option) => {
    const original = typeof option === 'string' ? option : option.text;
    const text = avenue && original === historicalAnswer ? correctAnswer : original;
    return typeof option === 'string' ? text : { ...option, text, isCorrect: text === correctAnswer };
  });
  return { ...question, correctAnswer, historicalAnswer, options };
}
