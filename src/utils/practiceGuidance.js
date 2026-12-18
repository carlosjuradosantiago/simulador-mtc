import { OFFICIAL_EXAM_RULES } from '../data/examRules.js';

// Un resultado tardío no debe reordenar los botones de práctica.
export async function waitForPracticeProgress(request, timeoutMs = 2000) {
  let timer;
  const deadline = new Promise((resolve) => { timer = setTimeout(resolve, timeoutMs, null); });
  try {
    return await Promise.race([request, deadline]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function getPracticeFirstName(name) {
  if (typeof name !== 'string' || name.includes('@')) return '';
  const first = name.trim().split(/\s+/, 1)[0].normalize();
  if (first.length > 30 || !/^\p{L}+(?:[-'’]\p{L}+)*$/u.test(first)) return '';
  if (first !== first.toUpperCase() && first !== first.toLowerCase()) return first;
  return first.toLowerCase().replace(/(^|[-'’])\p{L}/gu, (letter) => letter.toUpperCase());
}

function goalMessage(average) {
  if (average === null) return '';
  const gap = OFFICIAL_EXAM_RULES.minimumCorrectAnswers - average;
  if (gap <= 0) return 'Tu promedio ya alcanza la meta. ';
  if (!Number.isInteger(gap) || gap > 5) return '';
  return `Tu promedio está a ${gap} ${gap === 1 ? 'acierto' : 'aciertos'} de la meta. `;
}

export function getPracticeGuidance({ progress, intent, canQuick, canExam }) {
  const { totalIntentos, respuestasCorrectas, freePracticeCount, adaptivePracticeCount } = progress ?? {};
  const hasStats = Number.isInteger(totalIntentos) && totalIntentos >= 0;
  const hasHistory = totalIntentos > 0 || freePracticeCount > 0 || adaptivePracticeCount > 0;
  const average = hasStats && totalIntentos > 0
    && Number.isInteger(respuestasCorrectas) && respuestasCorrectas >= 0
    && respuestasCorrectas <= totalIntentos * OFFICIAL_EXAM_RULES.questionCount
    ? respuestasCorrectas / totalIntentos : null;
  const topic = progress?.weakTopics?.[0]?.topic;
  const weakTopic = typeof topic === 'string' ? topic.trim() || null : null;

  let mode = null;
  if (canExam && (intent === 'exam' || intent === 'adaptive')) mode = intent;
  else if (canQuick && intent === 'quick') mode = 'quick';
  else if (hasStats && canExam && progress.recommendTimedExam) mode = 'exam';
  else if (hasStats && canQuick && (!hasHistory || !canExam)) mode = 'quick';
  else if (hasStats && canExam) mode = 'adaptive';

  const rounds = progress?.adaptiveSinceLastTimed;
  let reason = mode ? goalMessage(average) : '';
  if (mode === 'exam') {
    if (progress?.recommendTimedExam) {
      const count = Number.isInteger(rounds) && rounds > 1 ? rounds : 'varios';
      reason += `Tras ${count} entrenamientos, mide tu nivel.`;
    } else reason += 'Mide tu nivel con un simulacro.';
  }
  if (mode === 'adaptive') reason += weakTopic
    ? `Refuerza ${weakTopic}.`
    : 'Entrena con explicaciones en cada respuesta.';
  if (mode === 'quick') reason += hasHistory
    ? 'Practica con una ronda de 5 preguntas.'
    : 'Empieza con 5 preguntas sin reloj y aprende de cada respuesta.';

  return { mode, hasHistory, average, weakTopic, reason };
}
