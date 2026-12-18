import assert from 'node:assert/strict';
import { getPracticeGuidance, getPracticeFirstName, waitForPracticeProgress } from '../src/utils/practiceGuidance.js';

const fresh = { totalIntentos: 0, respuestasCorrectas: 0, promedioGeneral: 0 };
const previous = {
  totalIntentos: 8, respuestasCorrectas: 257, promedioGeneral: 80,
  weakTopics: [{ topic: 'Señales de tránsito' }],
};
const guide = (progress, options) => getPracticeGuidance({ progress, canQuick: true, canExam: true, ...options });

assert.equal(getPracticeFirstName('  ÁNGELA Pérez '), 'Ángela');
assert.equal(getPracticeFirstName('josé luis'), 'José');
assert.equal(getPracticeFirstName('D’Angelo'), 'D’Angelo');
for (const name of [null, ' ', 'usuario@ejemplo.pe', '12345678', '<b>Nombre</b>', 'A'.repeat(80)]) {
  assert.equal(getPracticeFirstName(name), '');
}

assert.equal(guide(fresh).mode, 'quick');
assert.equal(guide(fresh).average, null);
assert.equal(guide({ ...fresh, freePracticeCount: 1 }).mode, 'adaptive');
assert.equal(guide({ ...fresh, adaptivePracticeCount: 1 }).mode, 'adaptive');
assert.equal(guide(previous).mode, 'adaptive');
assert.match(guide(previous).reason, /Señales de tránsito/);
assert.equal(guide(previous).average, 32.125);
assert.equal(guide({ totalIntentos: 20, respuestasCorrectas: 699 }).average, 34.95);
assert.equal(guide({ ...previous, respuestasCorrectas: 0 }).average, 0);
assert.equal(guide({ ...previous, respuestasCorrectas: 321 }).average, null);
assert.equal(guide({ totalIntentos: 1, promedioGeneral: 88 }).average, null);
assert.equal(guide({ ...previous, recommendTimedExam: true }).mode, 'exam');
assert.match(guide({ ...previous, recommendTimedExam: true, adaptiveSinceLastTimed: 4 }).reason, /Tras 4 entrenamientos/);
assert.match(guide({ ...previous, respuestasCorrectas: 256 }).reason, /3 aciertos de la meta. Refuerza Señales/);
assert.match(guide({ ...previous, respuestasCorrectas: 272 }).reason, /1 acierto de la meta/);
assert.match(guide({ ...previous, respuestasCorrectas: 280 }).reason, /promedio ya alcanza la meta/);
assert.doesNotMatch(guide({ totalIntentos: 20, respuestasCorrectas: 699 }).reason, /meta/);
assert.equal(guide({ ...previous, respuestasCorrectas: 280 }, { canQuick: false, canExam: false }).reason, '');

assert.equal(guide(fresh, { intent: 'exam' }).mode, 'exam');
assert.equal(guide(fresh, { intent: 'adaptive' }).mode, 'adaptive');
assert.equal(guide(previous, { intent: 'quick' }).mode, 'quick');
assert.equal(guide(fresh, { intent: 'invalid' }).mode, 'quick');
assert.equal(guide(fresh, { intent: 'quick', canQuick: false }).mode, 'adaptive');
assert.equal(guide(previous, { intent: 'exam', canExam: false }).mode, 'quick');
assert.equal(guide(previous, { canExam: false, canQuick: false }).mode, null);
assert.equal(guide(null).mode, null);
assert.equal(guide(null).reason, '');
assert.equal(guide({}).mode, null);
assert.equal(guide({ ...previous, weakTopics: [{ topic: {} }] }).weakTopic, null);

assert.equal(await waitForPracticeProgress(Promise.resolve(previous)), previous);
assert.equal(await waitForPracticeProgress(Promise.reject(new Error('Sin conexión'))), null);
const slow = Promise.withResolvers();
const snapshot = waitForPracticeProgress(slow.promise, 1);
assert.equal(await snapshot, null);
slow.resolve(previous);
assert.equal(await snapshot, null);

console.log('Orientación del panel: OK');
