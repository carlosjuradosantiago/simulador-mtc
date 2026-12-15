import { ArrowRight, BrainCircuit, Clock3, PlayCircle, Shuffle, Target, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OFFICIAL_EXAM_RULES } from '../../data/examRules.js';
import { fallbackLicenseCategories } from '../../data/vehicleChoices.js';
import { usePracticeResume } from '../../hooks/useMobilePractice.js';
import { loadPracticeDraft } from '../../utils/practiceDraft.js';
import { cn } from '../../utils/cn.js';
import { trackFunnelEvent } from './VehicleStartPanel.jsx';

const { questionCount, durationMinutes, minimumCorrectAnswers } = OFFICIAL_EXAM_RULES;
const modes = { exam: 'Simulacro', quick: 'Práctica corta', adaptive: 'Entrenamiento' };

export default function MobilePracticePanel({
  category, userId, intent, progress, loading, quickRemaining, examRemaining, membership, price,
  quickTo, adaptiveTo, examTo, checkout,
}) {
  const resume = usePracticeResume(userId);
  const resumeCategory = fallbackLicenseCategories.find((item) => item.id === Number(resume?.categoryId));
  const resuming = (mode, strategy = mode === 'adaptive' ? 'adaptive' : 'random') =>
    resumeCategory?.id === Number(category.id) && resume.mode === mode && resume.strategy === strategy;
  const hasDraft = (mode, strategy = mode === 'adaptive' ? 'adaptive' : 'random') =>
    resume && loadPracticeDraft({ userId, categoryId: Number(category.id), mode, strategy });
  const hasHistory = progress?.totalIntentos > 0 || progress?.freePracticeCount > 0;
  const selectMode = (mode, strategy) => trackFunnelEvent('practice_mode_selected', {
    categoryId: Number(category.id), mode, ...(strategy ? { strategy } : {}),
  });
  const exam = {
    mode: 'exam', icon: Clock3, to: examTo, label: 'Iniciar simulacro',
    detail: `${questionCount} preguntas · ${durationMinutes} min · Meta:\u00a0${minimumCorrectAnswers}`,
  };
  const adaptive = {
    mode: 'adaptive', icon: BrainCircuit, to: adaptiveTo, label: 'Entrenar ahora',
    detail: '40 preguntas según tu avance',
  };
  const quick = {
    mode: 'quick', icon: Shuffle, to: `${quickTo}&strategy=random`, label: 'Empezar 5 preguntas',
    detail: 'Sin reloj · Corrección al instante',
  };
  const choices = examTo ? (intent === 'adaptive' ? [adaptive, exam] : [exam, adaptive]) : [];
  if (quickTo) choices.push(quick);

  return (
    <section className="mx-auto max-w-2xl px-4 pb-6 pt-3 text-ink">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-black leading-tight">Licencia {category.title}</h1>
          <p className="text-sm text-slate-600">{category.vehicle}</p>
        </div>
        <Link className="inline-flex min-h-11 items-center px-1 text-sm font-bold text-brand underline underline-offset-4" to={`/dashboard?chooseCategory=1${intent === 'adaptive' || intent === 'exam' ? `&practice=${intent}` : ''}`}>
          Cambiar licencia
        </Link>
      </div>
      {resume && resumeCategory ? (
        <Link to={resume.href} className="mt-3 flex min-h-14 items-center gap-3 rounded-lg bg-traffic-yellow px-3 py-3 font-bold">
          <PlayCircle className="h-6 w-6 shrink-0" />
          <span id={resuming('exam') ? 'official-exam-title' : undefined}>Continuar {resume.mode === 'quick' && resume.strategy === 'weak' ? 'con mis falladas' : modes[resume.mode].toLowerCase()} · {resumeCategory.title}
            <span className="block text-sm font-medium">Pregunta {resume.index + 1} de {resume.total}</span>
          </span>
        </Link>
      ) : null}
      {loading ? <p role="status" className="py-5">Revisando acceso...</p> : (
        <>
          {membership?.isActive ? (
            <Link to="/mi-suscripcion" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand">
              Plan activo{membership.endDate ? ` hasta ${new Date(membership.endDate).toLocaleDateString('es-PE')}` : ''} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : <div className="mt-3" />}
          <div className="grid gap-3">
            {choices.filter(({ mode }) => !resuming(mode)).map(({ mode, to, icon: Icon, label, detail }, index) => (
              <Link key={mode} to={to} onClick={() => selectMode(mode, mode === 'quick' ? 'random' : null)}
                className={cn('flex min-h-16 items-center gap-3 rounded-xl border px-3 py-3 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  index === 0 ? 'border-brand bg-brand text-white' : 'border-line bg-white text-brand active:bg-blue-50')}
              >
                <Icon className="h-6 w-6 shrink-0" />
                <span className="min-w-0 flex-1">
                  <strong id={mode === 'exam' ? 'official-exam-title' : undefined} className="block font-display text-lg font-black leading-6">
                    {hasDraft(mode) ? `Continuar ${modes[mode].toLowerCase()}` : label}
                  </strong>
                  <span className={cn('mt-0.5 block text-pretty text-sm leading-5', index === 0 ? 'text-white' : 'text-slate-700')}>{detail}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </Link>
            ))}
          </div>
          {quickTo && hasHistory && !resuming('quick', 'weak') ? (
            <Link to={`${quickTo}&strategy=weak`} onClick={() => selectMode('quick', 'weak')} className="mt-1 flex min-h-11 items-center gap-2 text-sm font-bold text-brand">
              <Target className="h-5 w-5" /> {hasDraft('quick', 'weak') ? 'Continuar con mis falladas' : 'Practicar mis falladas'}
            </Link>
          ) : null}
          {examRemaining || quickRemaining ? (
            <p className="mt-3 text-sm leading-5 text-slate-700">
              <strong>Sin costo:</strong> {examRemaining} {examRemaining === 1 ? 'simulacro' : 'simulacros'} y {quickRemaining} {quickRemaining === 1 ? 'práctica corta' : 'prácticas cortas'} disponibles.
            </p>
          ) : null}
          {!examTo || !quickTo ? (
            <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h2 className="font-display text-lg font-black">{examTo ? 'Prácticas cortas' : quickTo ? 'Simulacros de 40 preguntas' : 'Simulacros y prácticas'}</h2>
              <p className="mt-1 text-sm leading-5">Necesitas un plan activo para continuar. S/ {Number(price) / 100} al mes.</p>
              <Link to={checkout} onClick={() => selectMode('checkout')} className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-brand px-3 font-bold text-white">Ver suscripción</Link>
            </div>
          ) : null}
        </>
      )}
      {progress?.totalIntentos > 0 ? (
        <Link to="/resultados#historial" className="mt-2 flex min-h-12 items-center gap-2 border-t border-line py-2 font-bold text-brand">
          <TrendingUp className="h-5 w-5 shrink-0" />
          <span>Ver historial de simulacros
            <span className="block text-sm font-medium text-slate-700">{progress.promedioGeneral}% de aciertos en promedio</span>
          </span>
        </Link>
      ) : null}
      <a href="/metodologia-simulador-mtc" className="mt-2 flex min-h-11 items-center text-sm font-bold text-brand underline underline-offset-4">Cómo funciona el entrenamiento</a>
    </section>
  );
}
