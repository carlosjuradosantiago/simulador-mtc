import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import questionsByCategory from '../data/guestPracticeQuestions.json';
import { fallbackLicenseCategories } from '../data/vehicleChoices.js';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';
import { cn } from '../utils/cn.js';
import { parseGuestRound, scoreGuestRound } from '../utils/guestPractice.js';

const ROUND_KEY = 'simuladormtc:guest-round:v1';
const VISITOR_KEY = 'simuladormtc:visitorId';

function readStoredRound() {
  try {
    return parseGuestRound(window.localStorage.getItem(ROUND_KEY), questionsByCategory);
  } catch {
    return null;
  }
}

function storeRound(round) {
  try {
    window.localStorage.setItem(ROUND_KEY, JSON.stringify(round));
  } catch {
    // El resultado sigue visible en esta pestaña.
  }
}

function trackGuest(type, categoryId) {
  let visitorId = null;
  try {
    visitorId = window.localStorage.getItem(VISITOR_KEY);
  } catch {
  }
  api.trackEvent({ type, visitorId, path: window.location.pathname, metadata: { categoryId } });
}

function guestToQuick(categoryId) {
  return `/simulacro/${categoryId}?mode=quick&strategy=random`;
}

function GuestRound({ category }) {
  const { openAuthModal } = useAuth();
  const [stored, setStored] = useState(readStoredRound);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null);
  const [answers, setAnswers] = useState([]);
  const headingRef = useRef(null);
  const resultCategory = stored
    ? fallbackLicenseCategories.find(({ id }) => id === stored.categoryId) ?? category
    : category;
  const questions = questionsByCategory[resultCategory.id];
  const question = questions[index];
  const revealed = answers.length > index;
  const score = stored ? scoreGuestRound(questions, stored.answers) : null;
  const finished = Boolean(stored);

  useEffect(() => {
    headingRef.current?.focus();
  }, [index, finished]);

  function confirmAnswer(event) {
    event.preventDefault();
    if (choice === null || revealed) return;
    if (index === 0) trackGuest('guest_practice_started', category.id);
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
    <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12" aria-labelledby="guest-practice-title">
      <header className="mb-5">
        <p className="text-sm font-black uppercase tracking-wide text-brand">{resultCategory.title} · {resultCategory.vehicle}</p>
        <h1 id="guest-practice-title" className="mt-1 font-display text-3xl font-black leading-tight text-ink sm:text-4xl">
          Práctica sin cuenta
        </h1>
        <p className="mt-2 text-slate-700">Cinco preguntas del balotario de tu licencia, sin cronómetro.</p>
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
        <div className="rounded-lg border border-line bg-white p-4 sm:p-6">
          <p className="mb-2 text-sm font-bold text-slate-700">Pregunta {index + 1} de {questions.length}</p>
          <div aria-hidden="true"><ProgressBar value={answers.length * 100 / questions.length} /></div>
          <form className="mt-5" onSubmit={confirmAnswer}>
            <fieldset className="min-w-0" disabled={revealed} aria-labelledby="guest-question">
              <legend className="sr-only">Elige una respuesta</legend>
              <h2 ref={headingRef} id="guest-question" tabIndex={-1} className="font-display text-xl font-black leading-snug text-ink sm:text-2xl">
                {question.text}
              </h2>
              <div className="mt-4 space-y-3">
                {question.options.map((option, i) => (
                  <label key={i} className={cn(
                    'flex min-h-12 min-w-0 items-start gap-3 rounded-lg border-2 px-3 py-3 font-semibold text-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand',
                    revealed && i === question.correctIndex ? 'border-emerald-600 bg-emerald-50'
                      : revealed && i === choice ? 'border-red-500 bg-red-50'
                        : i === choice ? 'border-brand bg-blue-50' : 'border-line bg-white',
                    !revealed && 'cursor-pointer hover:bg-blue-50',
                  )}>
                    <input className="mt-1 h-4 w-4 shrink-0 accent-brand" type="radio" name="guest-answer" checked={choice === i} onChange={() => setChoice(i)} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div role="status" aria-live="polite" aria-atomic="true">
              {revealed ? (
                <div className="mt-5 rounded-lg border border-line bg-slate-50 p-4 text-slate-800">
                  <p className={cn('font-black', choice === question.correctIndex ? 'text-emerald-800' : 'text-red-800')}>
                    {choice === question.correctIndex ? '¡Correcto!' : 'Respuesta incorrecta'}
                  </p>
                  <p className="mt-1"><strong>Respuesta correcta:</strong> {question.options[question.correctIndex]}</p>
                  <p className="mt-2">{question.explanation}</p>
                </div>
              ) : null}
            </div>
            <div className="mt-5">
              {revealed ? (
                <Button className="w-full sm:w-auto" onClick={advance}>
                  {index + 1 === questions.length ? 'Ver mi resultado' : 'Siguiente pregunta'}
                </Button>
              ) : (
                <Button className="w-full sm:w-auto" type="submit" disabled={choice === null}>Confirmar respuesta</Button>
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
