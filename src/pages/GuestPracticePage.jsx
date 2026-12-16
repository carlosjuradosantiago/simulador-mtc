import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import questionsByCategory from '../data/guestPracticeQuestions.json';
import { fallbackLicenseCategories } from '../data/vehicleChoices.js';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';
import { cn } from '../utils/cn.js';
import { entryMetadata, getVisitorId } from '../utils/analytics.js';
import { readStoredRound, scoreGuestRound, storeRound } from '../utils/guestPractice.js';

function trackGuest(type, categoryId) {
  api.trackEvent({
    type, visitorId: getVisitorId(), path: window.location.pathname,
    metadata: { categoryId, mode: 'guest', ...entryMetadata() },
  });
}

function guestToQuick(categoryId) {
  return `/simulacro/${categoryId}?mode=quick&strategy=random`;
}

function GuestRound({ category }) {
  const { openAuthModal } = useAuth();
  const [stored, setStored] = useState(() => readStoredRound(questionsByCategory));
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const [answers, setAnswers] = useState([]);
  const headingRef = useRef(null);
  const feedbackRef = useRef(null);
  const resultCategory = stored
    ? fallbackLicenseCategories.find(({ id }) => id === stored.categoryId) ?? category
    : category;
  const questions = questionsByCategory[resultCategory.id];
  const question = questions[index];
  const revealed = answers.length > index;
  const score = stored ? scoreGuestRound(questions, stored.answers) : null;
  const finished = Boolean(stored);

  useEffect(() => {
    const showFeedback = revealed && !finished;
    if (!window.matchMedia('(width < 48rem)').matches) {
      if (!showFeedback) headingRef.current?.focus();
      return;
    }
    if (!showFeedback) {
      headingRef.current?.focus({ preventScroll: true });
      if (index > 0) window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    const feedback = feedbackRef.current;
    const form = feedback.closest('form');
    feedback.focus({ preventScroll: true });
    const available = window.innerHeight - parseFloat(getComputedStyle(feedback).scrollMarginTop);
    const fits = form.getBoundingClientRect().bottom - feedback.getBoundingClientRect().top <= available;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (fits) form.scrollIntoView({ block: 'end', behavior });
    else feedback.scrollIntoView({ block: 'start', behavior });
  }, [index, finished, revealed]);

  function confirmAnswer(event) {
    event.preventDefault();
    if (choice === null || revealed) return;
    if (index === 0) {
      trackGuest('guest_practice_started', category.id);
      trackGuest('practice_first_answer', category.id);
    }
    setAnswers([...answers, choice]);
  }

  function advance() {
    if (!revealed) return;
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setChoice(null);
      return;
    }
    const round = { categoryId: category.id, answers };
    setStored(round);
    storeRound(round);
    trackGuest('guest_practice_completed', category.id);
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-3 md:px-6 md:py-12" aria-labelledby="guest-practice-title">
      <header className="mb-2 md:mb-5">
        <p className="text-xs font-black uppercase tracking-wide text-brand md:text-sm">{resultCategory.title} · {resultCategory.vehicle}</p>
        <h1 id="guest-practice-title" className="mt-1 font-display text-xl font-black leading-tight text-ink md:text-4xl">
          Práctica sin cuenta
        </h1>
        <p className="mt-2 text-slate-700 max-md:sr-only">Cinco preguntas del balotario de tu licencia, sin cronómetro.</p>
      </header>

      {stored ? (
        <>
          <div className="rounded-lg border-2 border-brand bg-blue-50 p-5 sm:p-6">
            <h2 ref={headingRef} tabIndex={-1} className="font-display text-2xl font-black text-ink">
              {score} de {questions.length} respuestas correctas
            </h2>
            {resultCategory.id !== category.id ? (
              <p className="mt-2 font-semibold text-slate-700">Ya usaste tu ronda de invitado. Estás viendo el resultado anterior de {resultCategory.title}.</p>
            ) : null}
            <p className="mt-2 text-slate-700">Esta ronda no se guarda en tu cuenta. Crea una cuenta gratis para guardar el avance de tus próximas prácticas.</p>
            <Button className="mt-4 w-full sm:w-auto" onClick={() => {
              trackGuest('guest_practice_register_clicked', resultCategory.id);
              openAuthModal('register', { category: resultCategory.id, redirectTo: guestToQuick(resultCategory.id) });
            }}>
              Crear cuenta gratis y seguir practicando
            </Button>
          </div>
          <h2 className="mb-3 mt-7 font-display text-xl font-black text-ink">Revisa tus respuestas</h2>
          <ol className="space-y-3">
            {questions.map((item, i) => (
              <li key={item.id}>
                <details className="rounded-lg border border-line bg-white p-4">
                  <summary className="cursor-pointer font-bold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                    {i + 1}. {item.text}
                    <span className={cn('mt-1 block text-sm', stored.answers[i] === item.correctIndex ? 'text-emerald-800' : 'text-red-800')}>
                      {stored.answers[i] === item.correctIndex ? 'Correcta' : 'Incorrecta'}
                    </span>
                  </summary>
                  <div className="mt-3 space-y-2 text-slate-700">
                    <p><strong>Marcaste:</strong> {item.options[stored.answers[i]]}</p>
                    <p><strong>Respuesta correcta:</strong> {item.options[item.correctIndex]}</p>
                    <p>{item.explanation}</p>
                    <a className="inline-flex min-h-11 items-center font-bold text-brand underline" href={item.source}>Ver pregunta {item.number} · página {item.sourcePage} del balotario</a>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="bg-white max-md:flex max-md:min-h-[calc(100dvh-8rem)] max-md:flex-col md:rounded-lg md:border md:border-line md:p-6">
          <div className="max-md:flex max-md:items-center max-md:gap-3">
            <p className="text-sm font-bold text-slate-700 md:mb-2">Pregunta {index + 1} de {questions.length}</p>
            <div className="max-md:flex-1" aria-hidden="true"><ProgressBar value={answers.length * 100 / questions.length} /></div>
          </div>
          <form className="mt-3 max-md:flex max-md:flex-1 max-md:flex-col md:mt-5" onSubmit={confirmAnswer}>
            <fieldset className="min-w-0" disabled={revealed} aria-labelledby="guest-question">
              <legend className="sr-only">Elige una respuesta</legend>
              <h2 ref={headingRef} id="guest-question" tabIndex={-1} className="font-display text-lg font-black leading-snug text-ink max-md:wrap-anywhere md:text-2xl">
                {question.text}
              </h2>
              <div className="mt-3 space-y-2 md:mt-4 md:space-y-3">
                {question.options.map((option, i) => (
                  <label key={i} className={cn(
                    'flex min-h-12 min-w-0 items-start gap-2 rounded-lg border-2 px-3 py-2.5 font-semibold text-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand max-md:leading-snug md:gap-3 md:py-3',
                    revealed && i === question.correctIndex ? 'border-emerald-600 bg-emerald-50'
                      : revealed && i === choice ? 'border-red-500 bg-red-50'
                        : i === choice ? 'border-brand bg-blue-50' : 'border-line bg-white',
                    !revealed && 'cursor-pointer hover:bg-blue-50',
                  )}>
                    <input className="mt-1 h-4 w-4 shrink-0 accent-brand max-md:scroll-mt-24 max-md:scroll-mb-[calc(6rem+env(safe-area-inset-bottom))]" type="radio" name="guest-answer" checked={choice === i} onChange={() => setChoice(i)} />
                    <span className="max-md:min-w-0 max-md:wrap-anywhere">{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div role="status" aria-live="polite" aria-atomic="true" className="max-md:pb-3">
              {revealed ? (
                <div ref={feedbackRef} tabIndex={-1} className="mt-3 rounded-lg border border-line bg-slate-50 p-3 text-slate-800 max-md:scroll-mt-20 max-md:wrap-anywhere md:mt-5 md:p-4">
                  <p className={cn('font-black', choice === question.correctIndex ? 'text-emerald-800' : 'text-red-800')}>
                    {choice === question.correctIndex ? '¡Correcto!' : 'Respuesta incorrecta'}
                  </p>
                  <p className="mt-1"><strong>Respuesta correcta:</strong> {question.options[question.correctIndex]}</p>
                  <p className="mt-2">{question.explanation}</p>
                </div>
              ) : null}
            </div>
            <div className="max-md:sticky max-md:bottom-0 max-md:z-20 max-md:-mx-4 max-md:mt-auto max-md:border-t max-md:border-line max-md:bg-white max-md:px-4 max-md:pt-3 max-md:pb-[max(0.875rem,env(safe-area-inset-bottom))] md:mt-5">
              {revealed ? (
                <Button className="w-full md:w-auto" onClick={advance}>
                  {index + 1 === questions.length ? 'Ver mi resultado' : 'Siguiente pregunta'}
                </Button>
              ) : (
                <Button className="w-full md:w-auto" type="submit" disabled={choice === null}>Confirmar respuesta</Button>
              )}
            </div>
          </form>
        </div>
      )}
      <Link className="mt-5 inline-flex min-h-11 items-center font-bold text-brand underline" to="/">Volver al simulador</Link>
    </section>
  );
}

export default function GuestPracticePage() {
  const { categoria } = useParams();
  const { isAuthenticated, loading } = useAuth();
  const category = fallbackLicenseCategories.find(({ id }) => String(id) === categoria);
  if (!category || !questionsByCategory[category.id]) {
    return (
      <section className="mx-auto max-w-xl px-4 py-12">
        <h1 className="font-display text-3xl font-black text-ink">Elige tu licencia</h1>
        <p className="mb-5 mt-2 text-slate-700">No encontramos esa categoría. Vuelve al simulador para elegir la que vas a rendir.</p>
        <Button as={Link} to="/">Elegir categoría</Button>
      </section>
    );
  }
  if (loading) return <p className="mx-auto max-w-3xl px-4 py-12 font-bold text-slate-700" role="status">Preparando la práctica…</p>;
  if (isAuthenticated) return <Navigate to={guestToQuick(category.id)} replace />;
  return <GuestRound key={category.id} category={category} />;
}
