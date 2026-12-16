const PREFIX = 'simulador:practice:v1:';
export const PRACTICE_CHANGE = 'simulador:practice-change';
const modes = { exam: 'CRONOMETRADO', quick: 'PRACTICA_CORTA', adaptive: 'PRACTICA_ADAPTATIVA' };
const validId = (id) => Number.isSafeInteger(id) && id > 0;
const keyFor = ({ userId, categoryId, mode, strategy }) => PREFIX + [userId, categoryId, mode, strategy].join(':');

export function secondsLeft(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function questionOrder(questions) {
  return questions.map((question) => [question.id, ...question.opciones.map(({ id }) => id)]);
}

function validDraft(draft, key) {
  return draft && validId(draft.userId) && validId(draft.categoryId) && validId(draft.sessionId)
    && keyFor(draft) === key && Object.hasOwn(modes, draft.mode)
    && (draft.editableExam == null || typeof draft.editableExam === 'boolean')
    && (!draft.editableExam || draft.mode === 'exam')
    && (draft.mode === 'adaptive' ? draft.strategy === 'adaptive' : ['random', 'weak'].includes(draft.strategy))
    && validId(draft.startedAt) && validId(draft.updatedAt)
    && (draft.mode === 'quick' ? draft.expiresAt === null : validId(draft.expiresAt))
    && Array.isArray(draft.order) && draft.order.length <= 40
    && draft.order.every((row) => Array.isArray(row) && row.length > 1 && row.every(validId))
    && Number.isInteger(draft.index) && draft.index >= 0 && draft.index < draft.order.length
    && Number.isInteger(draft.answered) && draft.answered >= 0 && draft.answered <= draft.order.length
    && Array.isArray(draft.marked) && draft.marked.every(validId)
    && draft.pendingAnswers && typeof draft.pendingAnswers === 'object';
}

function readDraft(key) {
  try {
    const draft = JSON.parse(window.localStorage.getItem(key));
    return validDraft(draft, key) ? draft : null;
  } catch {
    return null;
  }
}

export function loadPracticeDraft(scope) {
  return readDraft(keyFor(scope));
}

export function savePracticeDraft(draft) {
  const key = keyFor(draft);
  const snapshot = { ...draft, updatedAt: Date.now() };
  if (!validDraft(snapshot, key)) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(snapshot));
    window.dispatchEvent(new Event(PRACTICE_CHANGE));
    return true;
  } catch {
    return false;
  }
}

export function latestPractice(userId) {
  if (!validId(userId)) return null;
  let last = null;
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (!key.startsWith(PREFIX + userId + ':')) continue;
      const draft = readDraft(key);
      if (draft && (!last || draft.updatedAt > last.updatedAt)) last = draft;
    }
  } catch {
    return null;
  }
  if (!last) return null;
  const { categoryId, mode, strategy, index, answered, expiresAt, order } = last;
  const href = '/simulacro/' + categoryId + '?mode=' + mode + '&strategy=' + strategy;
  return { href, categoryId, mode, strategy, index, total: order.length, answered, expiresAt };
}

export function discardPracticeDraft(userId, categoryId, mode, strategy, sessionId) {
  const key = keyFor({ userId, categoryId, mode, strategy });
  if (sessionId && readDraft(key)?.sessionId !== sessionId) return;
  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new Event(PRACTICE_CHANGE));
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

let recentMedia;

export function clearPracticeDrafts() {
  recentMedia = null;
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(PREFIX) || key.startsWith('simulamanejo:results:')) window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new Event(PRACTICE_CHANGE));
  } catch {
    // Do not block logout.
  }
}

export function rememberReviewMedia(userId, attemptId, questions) {
  const media = new Map();
  for (const question of questions) {
    if (question.imagenBase64) {
      media.set(question.id, {
        src: question.imagenBase64,
        mediaType: question.multimedia?.[0]?.tipoMultimedia ?? question.multimedia?.[0]?.tipo_multimedia,
      });
    }
  }
  recentMedia = { userId, attemptId, media };
}

export function getReviewQuestionMedia(userId, attemptId, questionId) {
  if (!recentMedia || recentMedia.userId !== userId || recentMedia.attemptId !== Number(attemptId)) return null;
  return recentMedia.media.get(Number(questionId)) ?? null;
}

export function completedAttempt(state, draft) {
  if (state.practiceSessionId !== draft.sessionId || state.categoryId !== draft.categoryId
    || state.tipoSesion !== modes[draft.mode]) {
    throw new Error('No pudimos verificar tu práctica. Vuelve a intentarlo.');
  }
  if (state.estado === 'COMENZADO') return null;
  if (state.estado === 'FINALIZADO' && validId(state.intentoId)) return state.intentoId;
  throw new Error('La práctica ya no está abierta. Vuelve a consultar el resultado en unos instantes.');
}

export function restorePractice(draft, questions, savedAnswers) {
  const mismatch = () => { throw new Error('No pudimos recuperar todas tus preguntas y respuestas. Vuelve a intentarlo.'); };
  if (questions.length !== draft.order.length || !Array.isArray(savedAnswers)) mismatch();
  const byId = new Map(questions.map((question) => [question.id, question]));
  const answers = {};
  const feedback = {};
  const pendingAnswers = {};
  const ordered = draft.order.map(([id, ...optionIds]) => {
    const question = byId.get(id);
    if (!question || question.opciones.length !== optionIds.length || new Set(optionIds).size !== optionIds.length) mismatch();
    byId.delete(id);
    const opciones = optionIds.map((optionId) => question.opciones.find((option) => option.id === optionId));
    if (opciones.includes(undefined)) mismatch();
    const saved = savedAnswers.find((answer) => answer.idPregunta === id);
    if (saved) {
      if (!optionIds.includes(saved.idOpcionSeleccionada) || !optionIds.includes(saved.opcionCorrecta?.id)) mismatch();
      answers[id] = saved.idOpcionSeleccionada;
      feedback[id] = saved;
    } else if (optionIds.includes(draft.pendingAnswers?.[id])) {
      if (draft.editableExam) answers[id] = draft.pendingAnswers[id];
      else pendingAnswers[id] = draft.pendingAnswers[id];
    }
    return { ...question, opciones };
  });
  if (draft.editableExam) {
    if (savedAnswers.length || Object.keys(answers).length !== draft.answered) mismatch();
  } else if (Object.keys(answers).length !== savedAnswers.length) mismatch();
  return { questions: ordered, answers, feedback, pendingAnswers };
}
