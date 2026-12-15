import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseGuestRound, scoreGuestRound } from '../src/utils/guestPractice.js';

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
}

const [guest, published] = await Promise.all([
  readJson('../src/data/guestPracticeQuestions.json'),
  readJson('./seo-category-question-bank.json'),
]);
assert.equal(Object.keys(guest).length, published.categories.length);
for (const { categoryId, slug, questions } of published.categories) {
  const round = guest[categoryId];
  assert.equal(round.length, 5, slug);
  assert.equal(new Set(round.map(({ id }) => id)).size, 5, slug);
  for (const item of round) {
    assert.equal(item.options.length, 4, slug);
    const position = questions.findIndex(({ id }) => id === item.id);
    assert.notEqual(position, -1, slug);
    const source = questions[position];
    assert.equal(item.text, source.text);
    assert.deepEqual(item.options, source.options);
    assert.equal(item.options[item.correctIndex], source.correctAnswer);
    assert.equal(item.source, `/simulador-mtc-${slug}#pregunta-${slug}-${position + 1}`);
    assert.ok(item.explanation.length > 20, slug);
    assert.doesNotMatch(item.id, /^(594dad5d|5de57b36)/);
  }
  const answers = round.map(({ correctIndex }) => correctIndex);
  answers[0] = (answers[0] + 1) % round[0].options.length;
  const completed = { categoryId, answers };
  const restored = parseGuestRound(JSON.stringify(completed), guest);
  assert.deepEqual(restored, completed);
  assert.deepEqual(parseGuestRound(JSON.stringify(completed)), completed);
  assert.equal(scoreGuestRound(round, restored.answers), 4);
}

for (const raw of [null, '{', '{"categoryId":999,"answers":[0,0,0,0,0]}', '{"categoryId":25,"answers":[0,0,0,0,6]}', '{"categoryId":25,"answers":[0]}']) {
  assert.equal(parseGuestRound(raw, guest), null);
}
assert.equal(parseGuestRound('{"categoryId":25,"answers":[0,0,0,0,4]}'), null);
assert.equal(parseGuestRound('{"categoryId":25,"answers":[0,0,0,0]}'), null);
console.log('Guest practice uses five curated public questions per category and restores valid results.');
