import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withoutRepeatedAnswer } from '../src/components/practice/explanation.js';

const [source, hookSource, startPanelSource, authSource, callbackSource, landingSource, resultsSource, modalSource, appSource] = await Promise.all([
  readFile(new URL('../src/pages/SimulatorPage.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/hooks/useExam.js', import.meta.url), 'utf8'),
  readFile(new URL('../src/components/practice/VehicleStartPanel.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/components/auth/AuthModal.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/pages/AuthCallbackPage.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/pages/LandingPage.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/components/ui/Modal.jsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/App.jsx', import.meta.url), 'utf8'),
]);

assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesisUtterance|Escuchar pregunta/);
assert.doesNotMatch(source, /Navega y corrige tus respuestas/);
assert.match(source, /aria-expanded=\{navigatorOpen\}/);
assert.match(source, /id="question-navigator"/);
assert.match(source, /<PracticeDialog title="Ir a una pregunta"/);
assert.match(source, /event\.target\.closest\?\.\('button, input, textarea, select,/);
assert.match(source, /event\.defaultPrevented[\s\S]*?\|\| dialog[\s\S]*?\|\| navigatorOpen/);
assert.match(source, /requiresExplicitSubmit = retryFinish \|\| \(isLastQuestion && \(editableExam \|\| isRevealed\)\)/);
assert.match(source, /requiresExplicitSubmit \|\| event.target === document.body/);
const practiceDialog = await readFile(new URL('../src/components/practice/PracticeDialog.jsx', import.meta.url), 'utf8');
assert.match(practiceDialog, /useLayoutEffect\(\(\) => \{[\s\S]*?dialog\.showModal\(\);[\s\S]*?dialog\.close\(\);/);
assert.match(source, /sticky top-0[\s\S]*?\{timedSession \? mapButton[\s\S]*?\{timer\}[\s\S]*?<\/header>/);
assert.match(source, /setNavigatorOpen\(false\)/);
assert.match(source, /goToQuestion\(index\)/);
assert.match(source, /grid-cols-8/);
assert.match(source, /const isRevealed = isAnswered && Boolean\(currentFeedback\)/);
assert.match(source, /const canContinue = editableExam \|\| isRevealed \|\| hasAnswer\(pendingAnswer\)/);
assert.match(source, /setPendingAnswers\(\(current\) => \(\{ \.\.\.current, \[currentQuestion\.id\]: optionId \}\)\)/);
assert.match(source, /disabled=\{isRevealed \|\| busy\}/);
assert.match(source, /'Confirmar respuesta'/);
assert.doesNotMatch(source, /instantFeedbackPractice/);
assert.match(source, /<strong>Marcaste:<\/strong>/);
assert.match(source, /<strong>Respuesta correcta:<\/strong>/);
assert.match(source, />Explicación<\/p>/);
assert.match(source, /El cronómetro sigue avanzando\./);
assert.match(source, /deadlineReached && !expiredOnResume && !savingAnswer && !finishError/);
assert.match(source, /finishedRef\.current \|\| finishing \|\| savingAnswer/);
assert.match(source, /if \(progress\.unanswered > 0\) \{\s*setDialog\('pending'\)/);
assert.match(source, /const currentFeedback = !editableExam && currentQuestion/);
assert.match(source, /if \(editableExam\) \{\s*void selectAnswer\(currentQuestion.id, optionId\);\s*return;/);
assert.match(source, /'Entregar simulacro'/);
assert.match(hookSource, /if \(draft\.editableExam\)[\s\S]*?setAnswers\([\s\S]*?return null;\s*}[\s\S]*?api\.savePracticeAnswer/);
assert.match(source, /Volver a la primera pendiente/);
assert.match(source, /onClick=\{handleFinish\}>Entregar de todos modos/);
assert.match(source, /questions\.findIndex\(\(question\) => !hasAnswer\(answers\[question\.id\]\)\)/);
assert.match(source, /feedbackRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
assert.match(source, /questionRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
assert.match(source, /<footer[\s\S]*?role="alert"[\s\S]*?\{actionLabel\}/);
assert.match(source, /retryFinish\) actionLabel = 'Reintentar entrega'/);
assert.match(source, /else if \(saveError\) actionLabel = 'Reintentar respuesta'/);
assert.match(source, /navigate\(`\/resultados\/\$\{result.id\}`, \{ replace: true \}\)/);
assert.match(source, /Salir y retomar luego/);
assert.match(source, /Descartar práctica y salir/);
assert.equal(withoutRepeatedAnswer('Respuesta correcta: A. Explicación completa.', 'A.'), 'Explicación completa.');
assert.equal(withoutRepeatedAnswer('Respuesta correcta: A', 'A'), '');
assert.equal(withoutRepeatedAnswer('Respuesta correcta: Auto', 'A'), 'Respuesta correcta: Auto');
assert.equal(withoutRepeatedAnswer('Por seguridad.', 'A'), 'Por seguridad.');
assert.match(resultsSource, /getReviewQuestionMedia\(user.id, result.id, question.idPregunta\)/);
assert.match(resultsSource, /onToggle=\{!image/);
assert.match(resultsSource, /api\.getAttemptDetail\(result.id, \{ reviewMedia: true \}\)/);
assert.match(resultsSource, /<QuestionImage/);
assert.match(resultsSource, /const image = getReviewQuestionMedia/);
assert.doesNotMatch(resultsSource, /'simulamanejo:results'/);
const userHandler = await readFile(new URL('../supabase/functions/api/handlers/user.ts', import.meta.url), 'utf8');
assert.match(userHandler, /\.eq\('id_usuario', user.userId\)\.single\(\);[\s\S]*?searchParams.get\('reviewMedia'\) === '1'[\s\S]*?attachReviewMedia\(supabase, respuestasDetalle\)/);
assert.match(userHandler, /answer.sinResponder \|\| answer.esCorrecta === false/);
assert.match(userHandler, /from\('multimedia_pregunta'\)[\s\S]*?\.in\('id_pregunta', ids\)[\s\S]*?\.limit\(40\)/);
assert.doesNotMatch(hookSource, /timedSession \|\| !sessionId/);
assert.match(hookSource, /api\.savePracticeAnswer\(sessionId, questionId, optionId\)/);
assert.ok(
  hookSource.indexOf('setAnswers((currentAnswers)')
    > hookSource.indexOf('await api.savePracticeAnswer(sessionId, questionId, optionId)'),
  'Practices with immediate feedback only count a confirmed answer.',
);
assert.match(startPanelSource, /showQuickFirst = !hasPracticeHistory/);
assert.match(startPanelSource, /effectivePracticeMode = showQuickFirst \? 'random' : practiceMode/);
assert.match(startPanelSource, /setPracticeMode\('random'\);[\s\S]*?\[selectedCategoryId\]/);
assert.match(
  startPanelSource,
  /\{showQuickFirst \? \([\s\S]*?aria-label="Modo de la primera práctica"[\s\S]*?\) : \(\s*<fieldset>/,
  'A new user must start with random questions without an unavailable weak-question choice.',
);
assert.ok(
  startPanelSource.indexOf('{showQuickFirst ? quickPracticeSection : null}')
    < startPanelSource.indexOf('id="adaptive-practice-title"'),
  'A new user must see the five-question win before long practice modes.',
);
assert.match(startPanelSource, /trackFunnelEvent\('vehicle_selected'/);
assert.match(startPanelSource, /trackFunnelEvent\('practice_mode_selected'/);
assert.match(authSource, /trackAuthEvent\('auth_opened'/);
assert.match(authSource, /trackAuthEvent\('registration_completed'/);
assert.match(callbackSource, /type: 'google_auth_completed'/);
assert.doesNotMatch(callbackSource, /type: 'registration_completed'/);
assert.match(hookSource, /type: 'practice_started'/);
assert.match(hookSource, /if \(nextSessionId && nextQuestions\.length > 0\)/);
assert.match(hookSource, /questionCount: nextQuestions\.length/);
assert.match(hookSource, /sessionId: nextSessionId/);
assert.match(landingSource, /const practiceDestination = `\/simulacro\/\$\{selectedCategoryId\}\?mode=quick&strategy=\$\{practiceMode\}`/);
assert.match(landingSource, /navigate\(`\/practica-invitado\/\$\{selectedCategoryId\}`\)/);
assert.match(landingSource, /const \{ isAuthenticated, loading, openAuthModal \} = useAuth\(\)/);
assert.match(landingSource, /const canNavigateDirectly = loading \|\| isAuthenticated/);
assert.match(landingSource, /if \(canNavigateDirectly\) \{\s*navigate\(practiceDestination\);\s*return;\s*\}/);
assert.match(landingSource, /const fullExamTo = canNavigateDirectly\s*\? fullExamDestination/);
assert.match(landingSource, /const adaptiveTo = canNavigateDirectly\s*\? adaptiveDestination/);
assert.match(landingSource, /if \(!authRequest \|\| loading\) return;/);
assert.match(landingSource, /if \(\(authMode !== 'login' && authMode !== 'register'\) \|\| loading\) return;/);
assert.match(landingSource, /if \(isAuthenticated\) \{\s*navigate\(authRequest\.redirectTo, \{ replace: true \}\);\s*return;/);
assert.match(landingSource, /if \(selectedCategoryId\) window\.scrollTo\(\{ top: 0, left: 0, behavior: 'instant' \}\)/);
assert.match(modalSource, /previouslyFocused\.focus\(\{ preventScroll: true \}\)/);
assert.match(startPanelSource, /width="450"/);
assert.match(startPanelSource, /height="300"/);
assert.match(startPanelSource, /grid-cols-\[128px_minmax\(0,1fr\)\]/);
assert.match(startPanelSource, /h-24 w-32 sm:h-\[220px\] sm:w-full/);
assert.match(appSource, /lazy\(\(\) => import\('\.\/components\/auth\/AuthModal\.jsx'\)\)/);
assert.match(appSource, /authModal\.open \? \(/);
assert.match(resultsSource, /Primera meta completada/);
assert.match(resultsSource, /Continuar con entrenamiento inteligente/);

console.log('Simulator navigation, quick-win retention, and funnel analytics checks passed.');
