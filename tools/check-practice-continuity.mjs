import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import {
  clearPracticeDrafts, completedAttempt, discardPracticeDraft, getReviewQuestionMedia, latestPractice,
  loadPracticeDraft, questionOrder, rememberReviewMedia, restorePractice, savePracticeDraft, secondsLeft,
} from '../src/utils/practiceDraft.js';

const localStorage = {
  getItem(key) { return this[key] ?? null; },
  setItem(key, value) { this[key] = value; },
  removeItem(key) { delete this[key]; },
};
globalThis.window = Object.assign(new EventTarget(), { localStorage });

const questions = [2, 1].map((id) => ({
  id, imagenBase64: 'not-stored', opciones: [id * 10 + 2, id * 10 + 1].map((id) => ({ id })),
}));
const draft = {
  userId: 1, categoryId: 24, mode: 'exam', strategy: 'random', sessionId: 90,
  order: questionOrder(questions), index: 1, pendingAnswers: { 1: 12 }, answered: 1,
  marked: [], startedAt: 1000, expiresAt: 2401000,
};
assert.equal(savePracticeDraft(draft), true);
assert.equal(loadPracticeDraft(draft).index, 1);
assert.equal(latestPractice(1).href, '/simulacro/24?mode=exam&strategy=random');
assert.equal(latestPractice(2), null);
for (const change of [{ mode: 'quick' }, { userId: 2 }, { categoryId: 25 }, { strategy: 'weak' }]) {
  assert.equal(loadPracticeDraft({ ...draft, ...change }), null);
}
assert.equal(secondsLeft(draft.expiresAt, 301000), 2100);
assert.equal(secondsLeft(draft.expiresAt, 2402000), 0);
rememberReviewMedia(1, 70, questions);
assert.equal(getReviewQuestionMedia(1, 70, 2).src, 'not-stored');
assert.equal(getReviewQuestionMedia(2, 70, 2), null);
assert.equal(JSON.stringify(localStorage).includes('not-stored'), false);
discardPracticeDraft(1, 24, 'exam', 'random', 91);
assert.ok(latestPractice(1));
clearPracticeDrafts();
assert.equal(latestPractice(1), null);
assert.equal(getReviewQuestionMedia(1, 70, 2), null);
localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
assert.equal(savePracticeDraft(draft), false);

// Run only the GET handler, without loading remote Deno imports or opening a connection.
const source = await readFile(new URL('../supabase/functions/api/handlers/practica.ts', import.meta.url), 'utf8');
const handler = source.slice(source.indexOf('async function handleGetEstadoPractica'), source.indexOf('export async function handleFinalizarPractica'));
const session = {
  id: 90, id_usuario: 1, id_categoria: 24, estado: 'COMENZADO', tipo_sesion: 'CRONOMETRADO',
  ids_preguntas: [2, 1], respuestas_detalle: [{ id_pregunta: 2, id_opcion_seleccionada: 22, es_correcta: false }],
};
const rows = questions.map(({ id, opciones }) => ({
  id, fundamento: 'Norma local', opcion_pregunta: opciones.map(({ id }) => ({ id, es_correcta: id % 2 === 1 })),
})).reverse();
const attempts = [];
const getState = runInNewContext('(' + handler + ')', {
  URL, console, TIMED_SESSION_TYPE: 'CRONOMETRADO', getUserFromToken: () => ({ userId: 1 }),
  jsonResponse: (data) => JSON.parse(JSON.stringify(data)),
  errorResponse: (_, status) => ({ status }), unauthorizedResponse: () => ({ status: 401 }),
  getSupabaseClient: () => ({
    from: (table) => ({
      select() { return this; },
      keys: {},
      eq(key, value) { this.keys[key] = value; return this; },
      single: () => ({ data: session }),
      in: () => ({ data: rows }),
      maybeSingle() { attempts.push({ table, ...this.keys }); return { data: { id: 70 } }; },
    }),
  }),
});
const state = (params = '?resume=1') => getState({ url: 'https://example.invalid/practica/estado/90' + params }, '90');
assert.equal((await state('')).respuestasGuardadas, undefined);
const open = await state();
assert.equal(completedAttempt(open, draft), null);
assert.equal(open.preguntas[0].opciones[0].esCorrecta, undefined);
assert.equal(open.preguntas[0].explicacion, undefined);
assert.equal(open.respuestasGuardadas.length, 1);
const restored = restorePractice(draft, open.preguntas, open.respuestasGuardadas);
assert.deepEqual(questionOrder(restored.questions), draft.order);
assert.deepEqual(restored.answers, { 2: 22 });
assert.deepEqual(restored.pendingAnswers, { 1: 12 });
assert.equal(restored.feedback[2].opcionCorrecta.id, 21);
assert.equal(restored.feedback[2].explicacion, 'Norma local');
assert.throws(() => restorePractice(draft, [], []));
session.estado = 'FINALIZADO';
assert.equal((await state('')).intentoId, undefined);
assert.equal(attempts.length, 0);
const closed = await state();
assert.equal(completedAttempt(closed, draft), 70);
for (const change of [{ intentoId: null }, { practiceSessionId: 99 }, { categoryId: 25 }, { tipoSesion: 'PRACTICA_CORTA' }]) {
  assert.throws(() => completedAttempt({ ...closed, ...change }, draft));
}
session.id_usuario = 2;
assert.equal((await state()).status, 401);
assert.deepEqual(attempts, [{ table: 'intento', id_sesion_practica: 90, id_usuario: 1 }]);
console.log('Practice continuity and GET resume checks passed.');
