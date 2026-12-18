import { ArrowRight, Flag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OFFICIAL_EXAM_RULES } from '../../data/examRules.js';

const { minimumCorrectAnswers: goal, questionCount: total } = OFFICIAL_EXAM_RULES;

export default function PracticeHeader({ category, intent, firstName, progress, guidance, resuming }) {
  const { average, reason } = guidance;
  const attempts = progress?.totalIntentos;
  const change = intent === 'adaptive' || intent === 'exam' ? `&practice=${intent}` : '';
  const score = average == null ? null : (Math.floor(average * 10) / 10).toLocaleString('es-PE');
  const result = score != null ? `${score}/${total}`
    : Number.isFinite(progress?.promedioGeneral) ? `${progress.promedioGeneral}%` : null;

  return (
    <header>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
          <h1 className="font-display text-xl font-black sm:text-2xl">Licencia {category.title}</h1>
          <p className="text-sm text-slate-600 sm:text-base">{category.vehicle}</p>
        </div>
        <Link to={`/dashboard?chooseCategory=1${change}`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-bold text-brand underline underline-offset-4 sm:text-base">
          Cambiar licencia
        </Link>
      </div>
      <div className="grid items-center gap-3 rounded-2xl bg-brand-deep px-4 py-4 text-white md:grid-cols-[1.25fr_1fr] md:gap-6 md:px-6 md:py-5 lg:gap-10 lg:px-8">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h2 className="font-display text-2xl font-black leading-tight md:text-3xl">{firstName ? `¡Hola, ${firstName}!` : '¡Hola!'}</h2>
          {(resuming || reason) && <p className="mt-1 text-pretty text-blue-50 lg:text-lg">{resuming ? 'Retoma tu práctica donde la dejaste.' : reason}</p>}
        </div>
        {attempts > 0 ? (
          <div className="border-t border-white/20 pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-6 lg:pl-10">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              {result && <p className="text-sm">Promedio <strong className="ml-1 font-display text-xl font-black md:text-2xl">{result}</strong></p>}
              <p className="flex items-center gap-1 text-sm font-bold text-traffic-yellow">
                <Flag aria-hidden="true" className="h-4 w-4" /> Meta: {goal}/{total}
              </p>
            </div>
            {score != null && (
              <div className="relative mt-2 h-2.5 rounded-full bg-slate-600" role="meter" aria-label="Promedio de aciertos por simulacro"
                aria-valuemin={0} aria-valuemax={total} aria-valuenow={average} aria-valuetext={`${score} de ${total}; meta: ${goal}`}>
                <div className="h-full rounded-full bg-emerald-400" style={{ width: `${100 * average / total}%` }} />
                <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-traffic-yellow ring-2 ring-brand-deep" style={{ left: `${100 * goal / total}%` }} />
              </div>
            )}
            <div className="-mb-2 mt-1 flex flex-wrap items-center justify-between gap-x-2 text-sm">
              <span className="text-blue-100">{attempts} {attempts === 1 ? 'simulacro' : 'simulacros'}</span>
              <Link to="/resultados#historial" className="inline-flex min-h-11 items-center gap-1 font-bold text-white hover:underline focus-visible:outline-white">
                Ver historial <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/20 pt-3 md:gap-4 md:border-t-0 md:border-l md:pt-0 md:pl-6 lg:pl-10">
            <Flag aria-hidden="true" className="h-5 w-5 text-traffic-yellow md:h-9 md:w-9" />
            <p className="text-sm md:text-base">Meta para aprobar
              <strong className="ml-2 inline-block font-display text-base font-black text-emerald-300 max-[370px]:ml-0 max-[370px]:block md:ml-0 md:block md:text-2xl">{goal} de {total} aciertos</strong>
            </p>
          </div>
        )}
      </div>
    </header>
  );
}
