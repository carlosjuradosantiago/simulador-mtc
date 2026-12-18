import { ArrowRight, BrainCircuit, Clock3, PlayCircle, Shuffle, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OFFICIAL_EXAM_RULES } from '../../data/examRules.js';
import { fallbackLicenseCategories } from '../../data/vehicleChoices.js';
import { usePracticeResume } from '../../hooks/useMobilePractice.js';
import { loadPracticeDraft } from '../../utils/practiceDraft.js';
import { cn } from '../../utils/cn.js';
import Button from '../ui/Button.jsx';
import PracticeHeader from './PracticeHeader.jsx';
import { trackFunnelEvent } from './VehicleStartPanel.jsx';

const { questionCount, durationMinutes } = OFFICIAL_EXAM_RULES;
const modes = { exam: 'Simulacro', quick: 'Práctica corta', adaptive: 'Entrenamiento' };

export default function MobilePracticePanel({
  category, userId, intent, progress, loading, quickRemaining, examRemaining, membership, price,
  quickTo, adaptiveTo, examTo, checkout, firstName, guidance, accessError, retryAccess,
}) {
  const resume = usePracticeResume(userId);
  const resumeCategory = fallbackLicenseCategories.find((item) => item.id === Number(resume?.categoryId));
  const resuming = (mode, strategy = mode === 'adaptive' ? 'adaptive' : 'random') =>
    resumeCategory?.id === Number(category.id) && resume.mode === mode && resume.strategy === strategy;
  const hasDraft = (mode, strategy = mode === 'adaptive' ? 'adaptive' : 'random') =>
    resume && loadPracticeDraft({ userId, categoryId: Number(category.id), mode, strategy });
  const recommended = resumeCategory ? null : guidance.mode;
  const selectMode = (mode, strategy) => trackFunnelEvent('practice_mode_selected', {
    categoryId: Number(category.id), mode, ...(strategy ? { strategy } : {}),
  });
  const exam = {
    mode: 'exam', icon: Clock3, to: examTo, label: 'Iniciar simulacro',
    detail: `${questionCount} preguntas · ${durationMinutes} min`,
  };
  const adaptive = {
    mode: 'adaptive', icon: BrainCircuit, to: adaptiveTo, label: 'Entrenar ahora',
    detail: `${questionCount} preguntas según tu avance`,
  };
  const quick = {
    mode: 'quick', icon: Shuffle, to: quickTo && `${quickTo}&strategy=random`, label: 'Empezar 5 preguntas',
    detail: 'Sin reloj · Corrección al instante',
  };
  const choices = [exam, adaptive, quick]
    .filter(({ mode, to }) => !resuming(mode) && (to || hasDraft(mode)))
    .sort((a, b) => Number(b.mode === recommended) - Number(a.mode === recommended));
  const draftPath = (mode) => `/simulacro/${category.id}?mode=${mode}&strategy=${mode === 'adaptive' ? 'adaptive' : 'random'}`;

  return (
    <section className="mx-auto max-w-2xl px-4 pb-6 pt-3 text-ink">
      <PracticeHeader category={category} intent={intent} firstName={firstName} progress={progress} guidance={guidance} resuming={resumeCategory} />
      {resume && resumeCategory ? (
        <Link to={resume.href} className="mt-3 flex min-h-14 items-center gap-3 rounded-lg bg-traffic-yellow px-3 py-3 font-bold">
          <PlayCircle className="h-6 w-6 shrink-0" />
          <span id={resuming('exam') ? 'official-exam-title' : undefined}>Continuar {resume.mode === 'quick' && resume.strategy === 'weak' ? 'con mis falladas' : modes[resume.mode].toLowerCase()} · {resumeCategory.title}
            <span className="block text-sm font-medium">Pregunta {resume.index + 1} de {resume.total}</span>
          </span>
        </Link>
      ) : null}
      {loading ? <p role="status" className="py-5">Revisando acceso...</p> : accessError ? (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p role="alert">No pudimos verificar tu plan ni tus prácticas disponibles.</p>
          <Button variant="secondary" className="mt-3 w-full" onClick={retryAccess}>Reintentar</Button>
        </div>
      ) : (
        <>
          <div className="mt-3 grid gap-3">
            {choices.map(({ mode, to, icon: Icon, label, detail }) => (
              <Link key={mode} to={to || draftPath(mode)} onClick={() => selectMode(mode, mode === 'quick' ? 'random' : null)}
                className={cn('flex min-h-16 items-center gap-3 rounded-xl border px-3 py-3 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  recommended === mode ? 'border-brand bg-brand text-white' : 'border-line bg-white text-brand active:bg-blue-50')}
              >
                <Icon className="h-6 w-6 shrink-0" />
                <span className="min-w-0 flex-1">
                  <strong id={mode === 'exam' ? 'official-exam-title' : undefined} className="block font-display text-lg font-black leading-6">
                    {hasDraft(mode) ? `Continuar ${modes[mode].toLowerCase()}` : label}
                  </strong>
                  <span className={cn('mt-0.5 block text-pretty text-sm leading-5', recommended === mode ? 'text-white' : 'text-slate-700')}>{detail}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </Link>
            ))}
          </div>
          {((quickTo && guidance.hasHistory) || hasDraft('quick', 'weak')) && !resuming('quick', 'weak') ? (
            <Link to={`${quickTo || `/simulacro/${category.id}?mode=quick`}&strategy=weak`} onClick={() => selectMode('quick', 'weak')} className="mt-1 flex min-h-11 items-center gap-2 text-sm font-bold text-brand">
              <Target className="h-5 w-5" /> {hasDraft('quick', 'weak') ? 'Continuar con mis falladas' : 'Practicar mis falladas'}
            </Link>
          ) : null}
          {membership?.isActive ? (
            <Link to="/mi-suscripcion" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand">
              Plan activo{membership.endDate ? ` hasta ${new Date(membership.endDate).toLocaleDateString('es-PE')}` : ''} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : examRemaining || quickRemaining ? (
            <p className="mt-3 text-sm leading-5 text-slate-700">
              <strong>Sin costo:</strong> {examRemaining} {examRemaining === 1 ? 'simulacro' : 'simulacros'} y {quickRemaining} {quickRemaining === 1 ? 'práctica corta' : 'prácticas cortas'} disponibles.
            </p>
          ) : null}
          {!examTo || !quickTo ? (
            <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h2 className="font-display text-lg font-black">{examTo ? 'Prácticas cortas' : quickTo ? 'Simulacros de 40 preguntas' : 'Simulacros y prácticas'}</h2>
              <p className="mt-1 text-sm leading-5">Necesitas un plan activo para continuar. S/ {Number(price) / 100} al mes.</p>
              <Button as={Link} to={checkout} onClick={() => selectMode('checkout')} variant={quickTo || examTo || resume ? 'secondary' : 'primary'} className="mt-3 w-full">Ver suscripción</Button>
            </div>
          ) : null}
        </>
      )}
      <a href="/metodologia-simulador-mtc" className="mt-2 flex min-h-11 items-center text-sm font-bold text-brand underline underline-offset-4">Cómo funciona el entrenamiento</a>
    </section>
  );
}
