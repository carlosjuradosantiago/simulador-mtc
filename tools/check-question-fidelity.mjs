import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withCurrentTrafficAnswer } from './current-traffic-answer.mjs';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [practiceHandler, timedHandler, answerHandler, api, simulator, questionMedia, extractor, importer] = await Promise.all([
  read('supabase/functions/api/handlers/practica.ts'),
  read('supabase/functions/api/handlers/preguntas.ts'),
  read('supabase/functions/api/handlers/respuestas.ts'),
  read('src/services/api.js'),
  read('src/pages/SimulatorPage.jsx'),
  read('src/components/ui/QuestionMedia.jsx'),
  read('tools/mtc_import/extract_mtc_bank.py'),
  read('tools/mtc_import/import_mtc_bank.py'),
]);

assert.match(practiceHandler, /texto:\s*p\.texto/);
assert.match(practiceHandler, /texto:\s*o\.texto/);
assert.match(api, /texto:\s*question\.texto/);
assert.match(api, /texto:\s*option\.texto/);
assert.match(api, /\.filter\(\(option\) => String\(option\.texto/);
assert.match(extractor, /if not option_text and not option_media:\s*\n\s*continue/);
assert.match(extractor, /if len\(options\) < 3:/);
assert.match(importer, /if len\(options\) not in \{3, 4\}:/);
assert.match(importer, /contiene una alternativa sin texto ni imagen/);

const questionTitle = simulator.match(/<h1 id="question-title"[\s\S]*?<\/h1>/)?.[0] ?? '';
assert.match(questionTitle, /\{currentQuestion\.texto\}/);
assert.doesNotMatch(questionTitle, /line-clamp|truncate|max-h-|overflow-hidden|text-overflow/);
assert.match(questionTitle, /whitespace-pre-wrap/);

const timedQuestionPayload = timedHandler.match(/const preguntasTransformadas[\s\S]*?\/\/ ============ PASO 7/)?.[0] ?? '';
assert.doesNotMatch(timedQuestionPayload, /es_correcta|explicacion/);
assert.match(practiceHandler, /const includeAnswerDetails = session\.tipo_sesion !== TIMED_SESSION_TYPE;/);
assert.match(practiceHandler, /explicacion: includeAnswerDetails \? p\.explicacion : undefined/);
assert.match(practiceHandler, /esCorrecta: includeAnswerDetails \? o\.es_correcta : undefined/);
assert.match(answerHandler, /normalizeSessionQuestionIds\(session\.ids_preguntas\)\.includes\(questionId\)/);
assert.match(answerHandler, /opcionCorrecta/);
assert.match(answerHandler, /explicacion:/);
assert.match(answerHandler, /correctOptionResult\.error \|\| !opcionCorrecta \|\| questionResult\.error \|\| !pregunta/);

assert.match(simulator, /const isRevealed = isAnswered && Boolean\(currentFeedback\);/);
assert.match(simulator, /currentFeedback\?\.opcionCorrecta\?\.id/);
assert.match(simulator, /<strong>Marcaste:<\/strong>/);
assert.match(simulator, /<strong>Respuesta correcta:<\/strong>/);
assert.match(simulator, /<p className="font-bold">Explicación<\/p>/);

const optionContent = questionMedia.match(/export function OptionContent[\s\S]*$/)?.[0] ?? '';
assert.doesNotMatch(optionContent, /\.trim\(\)/);
assert.match(optionContent, /\{text\}/);
assert.match(optionContent, /whitespace-pre-wrap/);

const official = JSON.parse(await read('tools/seo-question-page-bank.json')).pages.flatMap((page) => page.variants);
const guides = JSON.parse(await read('tools/seo-category-question-bank.json')).categories.flatMap((category) => category.questions);
const limits = { avenidas: [60, 50], 'calles y jirones': [40, 30] };
for (const [road, [historical, current]] of Object.entries(limits)) {
  const matches = (question) => question.text.includes(`límite máximo de velocidad en ${road} es de`);
  assert.equal(official.filter(matches).length, 2);
  for (const source of [...official, ...guides].filter(matches)) {
    const corrected = withCurrentTrafficAnswer(source);
    assert.equal(parseInt(source.correctAnswer, 10), historical);
    assert.equal(corrected.historicalAnswer, source.correctAnswer);
    assert.equal(parseInt(corrected.correctAnswer, 10), current);
    const labels = corrected.options.map((option) => option.text ?? option);
    assert.deepEqual(labels.map((label) => parseInt(label, 10)), [30, 40, current === 50 ? 50 : 60, 80]);
    assert.equal(labels.filter((text) => text === corrected.correctAnswer).length, 1);
    if (typeof corrected.options[0] !== 'string') {
      assert.deepEqual(corrected.options.filter((option) => option.isCorrect).map((option) => option.text), [corrected.correctAnswer]);
    }
    assert.equal(withCurrentTrafficAnswer(corrected), corrected);
  }
}
for (const source of official.filter((question) => question.sources.some((s) => s.number === 160))) {
  assert.equal(withCurrentTrafficAnswer(source), source);
}

console.log('question fidelity checks passed');
