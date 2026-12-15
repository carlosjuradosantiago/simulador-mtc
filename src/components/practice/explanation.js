export function withoutRepeatedAnswer(explanation, answer) {
  if (!explanation || !answer) return explanation;
  const prefix = `Respuesta correcta: ${answer.trim()}`;
  if (!explanation.startsWith(prefix)) return explanation;
  const rest = explanation.slice(prefix.length);
  return /^($|\s|\.\s|\.$)/.test(rest) ? rest.replace(/^\./, '').trimStart() : explanation;
}
