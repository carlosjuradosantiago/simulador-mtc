import { ArrowRight, BrainCircuit, Clock3, LockKeyhole, PlayCircle, Shuffle, Target, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OFFICIAL_EXAM_RULES } from '../../data/examRules.js';
import { fallbackLicenseCategories } from '../../data/vehicleChoices.js';
import { usePracticeResume } from '../../hooks/useMobilePractice.js';
import { loadPracticeDraft } from '../../utils/practiceDraft.js';
import { cn } from '../../utils/cn.js';
import Button from '../ui/Button.jsx';
import { trackFunnelEvent } from './VehicleStartPanel.jsx';

const { questionCount, durationMinutes, minimumCorrectAnswers } = OFFICIAL_EXAM_RULES;
const modes = { exam: 'simulacro', adaptive: 'entrenamiento', quick: 'práctica corta' };

export default function DesktopPracticePanel({
  category, userId, progress, loading, accessError, retryAccess, quickRemaining, examRemaining, membership,
  price, quickTo, adaptiveTo, examTo, checkout,
}) {
  const resume = usePracticeResume(userId);
  const [strategy, setStrategy] = useState('random');
  const categoryId = Number(category.id);
  const activeCategory = fallbackLicenseCategories.find((item) => item.id === resume?.categoryId);
  const hasHistory = progress?.totalIntentos > 0 || progress?.freePracticeCount > 0 || progress?.adaptivePracticeCount > 0;
  const weakTopic = progress?.weakTopics?.[0];
  const recommended = resume ? null : !examTo || (!hasHistory && quickTo) ? 'quick'
    : progress?.recommendTimedExam ? 'exam' : 'adaptive';
  const locked = !accessError && (!examTo || !quickTo);
  const hasWeakDraft = resume && loadPracticeDraft({ userId, categoryId, mode: 'quick', strategy: 'weak' });
  const select = (mode, strategy) => trackFunnelEvent('practice_mode_selected', {
    categoryId, mode, ...(strategy ? { strategy } : {}),
  });

  function action(mode, to, label, selection = mode === 'adaptive' ? 'adaptive' : 'random') {
    const draft = resume && loadPracticeDraft({ userId, categoryId, mode, strategy: selection });
    const current = draft && categoryId === resume.categoryId && mode === resume.mode && selection === resume.strategy;
    if (current) return <span className="font-bold text-slate-600">En curso · Pregunta {resume.index + 1} de {resume.total}</span>;
    if (!draft && accessError) return null;
    if (!to && !draft) return <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-600"><LockKeyhole className="h-4 w-4" />Con suscripción</span>;
    return (
      <Button as={Link}
        to={to || `/simulacro/${categoryId}?mode=${mode}&strategy=${selection}`}
        onClick={() => select(mode, selection)}
        variant={recommended === mode ? 'primary' : 'secondary'}
        className="w-full px-3 text-center"
      >
        {draft ? `Continuar ${selection === 'weak' ? 'con mis falladas' : modes[mode]}` : label} <ArrowRight className="h-5 w-5 shrink-0" />
      </Button>
    );
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-6 text-ink lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black">Prepárate para tu licencia {category.title}</h1>
          <p className="mt-1 text-slate-600">{category.vehicle}</p>
        </div>
        <Link to="/dashboard?chooseCategory=1" className="inline-flex min-h-11 shrink-0 items-center font-bold text-brand underline underline-offset-4">Cambiar licencia</Link>
      </header>

      {activeCategory && (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-brand-deep px-5 py-3 text-white">
          <div>
            <h2 className="font-display text-lg font-black">En curso · {activeCategory.title} · {modes[resume.mode]}</h2>
            <p className="text-sm text-blue-100">Pregunta {resume.index + 1} de {resume.total} · {resume.answered} {resume.answered === 1 ? 'respondida' : 'respondidas'}</p>
          </div>
          <Button as={Link} to={resume.href} variant="warning" className="focus-visible:outline-white">
            <PlayCircle className="h-5 w-5" />Continuar
          </Button>
        </div>
      )}

      {loading ? <p role="status" className="py-8 text-slate-600">Revisando acceso...</p> : (
        <>
          {accessError && (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3">
              <p role="alert" className="font-bold">No pudimos verificar tu plan ni tus prácticas disponibles.</p>
              <Button variant="secondary" onClick={retryAccess}>Reintentar</Button>
            </div>
          )}
          {locked && (
            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3">
              <p className="text-sm text-slate-700">
                <strong className="block text-base text-ink">Agotaste tus {examTo ? 'prácticas cortas' : quickTo ? 'prácticas de 40 preguntas' : 'prácticas'} gratis.</strong>
                Accede a todos los modos por S/ {Number(price) / 100} al mes.
              </p>
              <Button as={Link} to={checkout} onClick={() => select('checkout')} variant={quickTo || examTo || resume ? 'secondary' : 'primary'}>Ver suscripción</Button>
            </div>
          )}
          <div className="mt-5 grid gap-4 md:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-6">
            <section className="flex flex-col rounded-xl border border-blue-200 bg-blue-50 p-5 lg:p-6" aria-labelledby="official-exam-title">
              <h2 id="official-exam-title" className="flex items-center gap-3 font-display text-2xl font-black">
                <Clock3 className="h-6 w-6 text-brand" />Simular examen
              </h2>
              <p className="mt-3 text-slate-700">Mide tu nivel sin pistas. Puedes cambiar tus respuestas hasta entregar y ver la corrección al final.</p>
              <dl className="my-auto grid grid-cols-3 divide-x divide-blue-200 py-5 text-center">
                {[[questionCount, 'preguntas'], [`${durationMinutes} min`, 'tiempo'], [`${minimumCorrectAnswers}/${questionCount}`, 'para aprobar']].map(([amount, label]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-sm text-slate-600">{label}</dt><dd className="font-display text-2xl font-black">{amount}</dd>
                  </div>
                ))}
              </dl>
              <p className="mb-3 text-sm font-bold text-slate-700">{recommended === 'exam' && examTo ? 'Recomendado para medir tu progreso.' : 'Cuenta para Mi avance.'}</p>
              {action('exam', examTo, 'Iniciar simulacro')}
            </section>
            <section className="rounded-xl border border-line p-5 lg:p-6" aria-labelledby="training-title">
              <h2 id="training-title" className="flex items-center gap-3 font-display text-2xl font-black">
                <BrainCircuit className="h-6 w-6 text-brand" />Entrenar
              </h2>
              <p className="mt-1 text-sm text-slate-600">Verás la explicación al confirmar cada respuesta.</p>
              <div className="mt-4 grid items-center gap-3 border-b border-line pb-4 lg:grid-cols-[1fr_200px]">
                <div>
                  <h3 className="font-bold">Inteligente · 40 preguntas</h3>
                  <p className="mt-1 text-sm text-slate-600">{weakTopic ? `Refuerza tus errores en ${weakTopic.topic} y otros temas.` : 'Preguntas según tu historial.'} {durationMinutes} min.</p>
                </div>
                {action('adaptive', adaptiveTo, 'Entrenar ahora')}
              </div>
              <div className="mt-4 grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold"><span className="inline-flex items-center gap-2"><Shuffle className="h-4 w-4 text-brand" />5 rápidas · Sin reloj</span></h3>
                  {(hasHistory && quickTo) || hasWeakDraft ? (
                    <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Preguntas de la práctica corta">
                      {['random', 'weak'].map((type) => (
                        <button type="button" key={type} aria-pressed={strategy === type} onClick={() => setStrategy(type)}
                          className={cn('min-h-9 rounded-md px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-brand',
                            strategy === type ? 'bg-white text-brand shadow-sm' : 'text-slate-600 hover:text-brand')}>
                          {type === 'weak' ? 'Mis falladas' : 'Aleatorias'}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                {!hasHistory && quickTo && <p className="text-sm text-slate-600">Empieza con una ronda corta de preguntas aleatorias.</p>}
                {action('quick', quickTo && `${quickTo}&strategy=${strategy}`, strategy === 'weak' ? 'Repasar errores · hasta 5' : 'Empezar 5 preguntas', strategy)}
              </div>
            </section>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            {membership?.isActive ? <p>Plan activo{membership.endDate ? ` hasta ${new Date(membership.endDate).toLocaleDateString('es-PE')}` : ''}</p>
              : examRemaining || quickRemaining ? <p><strong>Saldo gratis:</strong> {examRemaining} {examRemaining === 1 ? 'práctica' : 'prácticas'} de 40 preguntas y {quickRemaining} {quickRemaining === 1 ? 'ronda corta' : 'rondas cortas'}.</p> : null}
            <a href="/metodologia-simulador-mtc" className="ml-auto font-bold text-brand underline underline-offset-4">Cómo funciona el entrenamiento</a>
          </div>
        </>
      )}

      {progress?.totalIntentos > 0 && (
        <div className="mt-5 flex items-center gap-4 border-t border-line pt-4">
          <TrendingUp className="h-7 w-7 shrink-0 text-brand" />
          <div className="flex-1">
            <h2 className="font-bold">{progress.promedioGeneral}% de aciertos · {progress.totalIntentos} {progress.totalIntentos === 1 ? 'simulacro' : 'simulacros'}</h2>
            {weakTopic && <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><Target className="h-4 w-4 text-danger" />{weakTopic.topic} · {weakTopic.accuracy}% de aciertos</p>}
          </div>
          <Link to="/resultados#historial" className="inline-flex min-h-11 items-center gap-1 font-bold text-brand hover:underline">Ver historial <ArrowRight className="h-4 w-4" /></Link>
        </div>
      )}
    </section>
  );
}
