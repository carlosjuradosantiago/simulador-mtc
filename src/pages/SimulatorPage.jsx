import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Clock3,
  LayoutGrid,
  LockKeyhole,
  LogOut,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import BrandMark from '../components/layout/BrandMark.jsx';
import PracticeDialog from '../components/practice/PracticeDialog.jsx';
import { withoutRepeatedAnswer } from '../components/practice/explanation.js';
import Button from '../components/ui/Button.jsx';
import { OptionContent, QuestionImage } from '../components/ui/QuestionMedia.jsx';
import { FULL_EXAM_IS_FREE } from '../data/examRules.js';
import { useExam } from '../hooks/useExam.js';
import { normalizeCategoryName } from '../services/api.js';
import { cn } from '../utils/cn.js';
import { formatTime } from '../utils/formatTime.js';

function hasAnswer(answerId) {
  return answerId !== null && answerId !== undefined;
}

export default function SimulatorPage() {
  const { categoria = '25' } = useParams();
  const [searchParams] = useSearchParams();
  const requestedMode = searchParams.get('mode');
  const mode = requestedMode === 'exam' ? 'exam' : requestedMode === 'adaptive' ? 'adaptive' : 'quick';
  const strategy = mode === 'adaptive' ? 'adaptive' : searchParams.get('strategy') === 'weak' ? 'weak' : 'random';
  const navigate = useNavigate();
  const finishedRef = useRef(false);
  const {
    questions,
    currentQuestion,
    currentIndex,
    answers,
    pendingAnswers,
    setPendingAnswers,
    mobilePractice,
    editableExam,
    resumed,
    canResume,
    recoveredAttemptId,
    discardPractice,
    deadlineReached,
    expiredOnResume,
    clearSaveError,
    timeRemaining,
    loading,
    error,
    errorStatus,
    saveError,
    feedbackByQuestion,
    savingAnswer,
    quickPractice,
    adaptivePractice,
    timedSession,
    progress,
    selectAnswer,
    goToQuestion,
    finishExam,
  } = useExam(categoria.toUpperCase(), mode, strategy);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [dialog, setDialog] = useState(null);
  const [resumeNoticeHidden, setResumeNoticeHidden] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const questionRef = useRef(null);
  const feedbackRef = useRef(null);
  const feedbackQuestionRef = useRef(null);

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : null;
  const pendingAnswer = !editableExam && currentQuestion ? pendingAnswers[currentQuestion.id] : null;
  const currentFeedback = !editableExam && currentQuestion ? feedbackByQuestion[currentQuestion.id] : null;
  const isAnswered = hasAnswer(currentAnswer);
  const isRevealed = isAnswered && Boolean(currentFeedback);
  const selectedAnswerId = isRevealed ? currentAnswer : (hasAnswer(pendingAnswer) ? pendingAnswer : currentAnswer);
  const selectedOption = currentQuestion?.opciones.find((option) => String(option.id) === String(currentAnswer));
  const correctOption = currentQuestion?.opciones.find((option) => (
    String(option.id) === String(currentFeedback?.opcionCorrecta?.id)
    || option.esCorrecta
    || option.isCorrect
  ));
  const feedbackCorrectness = currentFeedback?.esCorrecta ?? currentFeedback?.es_correcta;
  const answeredCorrectly = Boolean(
    isRevealed
    && (feedbackCorrectness ?? selectedOption?.esCorrecta ?? selectedOption?.isCorrect),
  );
  const fullExplanation = currentFeedback?.explicacion || currentQuestion?.explicacion || currentQuestion?.fundamento || '';
  const explanation = withoutRepeatedAnswer(fullExplanation, correctOption?.texto || currentFeedback?.opcionCorrecta?.texto);
  const selectedOptionIndex = currentQuestion?.opciones.indexOf(selectedOption) ?? -1;
  const correctOptionIndex = currentQuestion?.opciones.indexOf(correctOption) ?? -1;
  const selectedAnswerLabel = selectedOption
    ? `${String.fromCharCode(65 + selectedOptionIndex)}. ${selectedOption.texto || 'Respuesta con imagen'}`
    : currentFeedback?.opcionSeleccionada?.texto || 'Sin respuesta';
  const correctAnswerLabel = correctOption
    ? `${String.fromCharCode(65 + correctOptionIndex)}. ${correctOption.texto || 'Respuesta con imagen'}`
    : currentFeedback?.opcionCorrecta?.texto || currentQuestion?.respuestaCorrecta || 'No disponible';
  const isLastQuestion = currentIndex === questions.length - 1;
  const canContinue = editableExam || isRevealed || hasAnswer(pendingAnswer);
  const retryFinish = Boolean(finishError);
  const desktopExam = editableExam && !mobilePractice;
  const busy = finishing || savingAnswer || deadlineReached || retryFinish;
  const primaryActionDisabled = finishing || savingAnswer || (!retryFinish && (!canContinue || deadlineReached));
  let actionLabel = 'Confirmar respuesta';
  if (finishing || (deadlineReached && !retryFinish)) actionLabel = 'Guardando resultado...';
  else if (savingAnswer) actionLabel = 'Revisando respuesta...';
  else if (retryFinish) actionLabel = 'Reintentar entrega';
  else if (saveError) actionLabel = 'Reintentar respuesta';
  else if (editableExam) actionLabel = isLastQuestion ? 'Entregar simulacro' : isAnswered ? 'Siguiente pregunta' : 'Dejar pendiente';
  else if (isRevealed) actionLabel = isLastQuestion ? 'Ver mi resultado' : 'Siguiente pregunta';
  const examLabel = normalizeCategoryName(categoria);
  const practiceLabel = adaptivePractice
    ? 'Entrenamiento inteligente'
    : strategy === 'weak'
      ? 'Solo mis falladas'
      : 'Preguntas aleatorias';

  useEffect(() => {
    finishedRef.current = false;
    feedbackQuestionRef.current = null;
    setFinishError('');
    setDialog(null);
    setResumeNoticeHidden(false);
    setNavigatorOpen(false);
  }, [categoria, mode, strategy]);

  useEffect(() => {
    questionRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [currentIndex, loading, mobilePractice]);

  useEffect(() => {
    if (
      !isRevealed
      || feedbackQuestionRef.current !== currentQuestion?.id
      || !feedbackRef.current
    ) return undefined;

    feedbackQuestionRef.current = null;
    const frameId = window.requestAnimationFrame(() => {
      feedbackRef.current?.focus({ preventScroll: true });
      feedbackRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: mobilePractice ? 'start' : 'nearest',
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [currentQuestion?.id, isRevealed, mobilePractice]);

  const handleFinish = useCallback(async () => {
    if (finishedRef.current || finishing || savingAnswer || loading || !questions.length || recoveredAttemptId) return;

    finishedRef.current = true;
    setNavigatorOpen(false);
    setDialog(null);
    setFinishing(true);
    setFinishError('');
    try {
      const result = await finishExam();
      if (!result?.id) throw new Error('No se recibió el resultado.');
      navigate(`/resultados/${result.id}`, { replace: true });
    } catch {
      finishedRef.current = false;
      setFinishing(false);
      setFinishError('No pudimos confirmar tu resultado. Revisa tu conexión.');
    }
  }, [finishExam, finishing, loading, navigate, questions.length, recoveredAttemptId, savingAnswer]);

  useEffect(() => {
    if (deadlineReached && !expiredOnResume && !savingAnswer && !finishError) {
      void handleFinish();
    }
  }, [deadlineReached, expiredOnResume, finishError, handleFinish, savingAnswer]);

  const chooseAnswer = (optionId) => {
    if (busy || !currentQuestion || isRevealed) return;
    if (saveError) clearSaveError();
    if (resumed) setResumeNoticeHidden(true);
    if (editableExam) {
      void selectAnswer(currentQuestion.id, optionId);
      return;
    }
    setPendingAnswers((current) => ({ ...current, [currentQuestion.id]: optionId }));
  };

  const revealAnswer = async () => {
    if (!currentQuestion || !hasAnswer(pendingAnswer)) return;
    feedbackQuestionRef.current = currentQuestion.id;
    const feedback = await selectAnswer(currentQuestion.id, pendingAnswer);
    if (!feedback) return;
    setPendingAnswers((current) => {
      const next = { ...current };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handlePrimaryAction = () => {
    if (resumed) setResumeNoticeHidden(true);
    if (retryFinish) {
      void handleFinish();
      return;
    }
    if (!editableExam && !isRevealed) {
      void revealAnswer();
      return;
    }
    if (isLastQuestion) {
      if (progress.unanswered > 0) {
        setDialog('pending');
        return;
      }
      void handleFinish();
      return;
    }
    goToQuestion(currentIndex + 1);
  };

  const requiresExplicitSubmit = retryFinish || (isLastQuestion && (editableExam || isRevealed));

  useEffect(() => {
    const handleEnter = (event) => {
      if (
        event.key !== 'Enter'
        || event.repeat
        || event.isComposing
        || event.altKey
        || event.ctrlKey
        || event.metaKey
        || event.shiftKey
        || primaryActionDisabled
        || event.defaultPrevented
        || dialog
        || navigatorOpen
        || expiredOnResume
        || (!mobilePractice && (requiresExplicitSubmit || event.target === document.body))
        || event.target.closest?.('button, input, textarea, select, [contenteditable], a[href], [role="button"]')
      ) return;

      event.preventDefault();
      handlePrimaryAction();
    };

    window.addEventListener('keydown', handleEnter);
    return () => window.removeEventListener('keydown', handleEnter);
  }, [handlePrimaryAction, primaryActionDisabled]);

  const exitPractice = () => {
    discardPractice();
    navigate('/dashboard', { replace: true });
  };

  if (recoveredAttemptId) return <Navigate to={`/resultados/${recoveredAttemptId}`} replace />;

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-white px-6 text-center">
        <div>
          <span className="mx-auto block h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-brand" />
          <p className="mt-4 text-lg font-bold text-slate-600">Preparando tus preguntas...</p>
        </div>
      </div>
    );
  }

  if (!FULL_EXAM_IS_FREE && errorStatus === 402) {
    return <Navigate to={`/checkout?category=${categoria}`} replace />;
  }

  if (error || !currentQuestion) {
    const membershipRequired = !FULL_EXAM_IS_FREE && errorStatus === 402;
    const noFailedQuestions = quickPractice && strategy === 'weak' && errorStatus === 409;
    return (
      <div className="grid min-h-screen place-items-center bg-white p-6 text-center">
        <div className="max-w-lg">
          {membershipRequired
            ? <LockKeyhole className="mx-auto h-12 w-12 text-brand" />
            : <X className="mx-auto h-12 w-12 text-danger" />}
          <h1 className="mt-4 font-display text-3xl font-black text-ink">
            {membershipRequired
              ? 'Necesitas una suscripcion activa'
              : noFailedQuestions
                ? 'Aún no tienes preguntas falladas'
                : 'No pudimos iniciar la práctica'}
          </h1>
          <p className="mt-3 text-lg leading-7 text-slate-600">
            {membershipRequired
              ? 'Tu suscripcion mensual no esta activa. Suscribete para volver a rendir simulacros completos.'
              : error || 'No encontramos preguntas para esta licencia.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {canResume ? (
              <>
                <Button onClick={() => window.location.reload()}>Reintentar recuperación</Button>
                <Button variant="secondary" onClick={exitPractice}>
                  Descartar práctica y salir
                </Button>
              </>
            ) : null}
            {membershipRequired ? (
              <Button as={Link} to={`/checkout?category=${categoria}`}>
                Ver suscripcion
                <ArrowRight className="h-5 w-5" />
              </Button>
            ) : null}
            {noFailedQuestions ? (
              <Button as={Link} to={`/simulacro/${categoria}?mode=quick&strategy=random`}>
                Practicar preguntas aleatorias
                <ArrowRight className="h-5 w-5" />
              </Button>
            ) : null}
            <Button as={Link} to="/dashboard" variant={membershipRequired || noFailedQuestions ? 'secondary' : 'primary'}>
              <ArrowLeft className="h-5 w-5" />
              Volver al inicio
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const navControl = mobilePractice
    ? 'grid size-11 place-items-center rounded-lg'
    : 'inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-bold';
  const timer = timedSession ? (
    <div className={cn('inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-50 px-3 text-lg font-black tabular-nums text-brand', mobilePractice && 'min-h-9 gap-1 px-1.5 text-base')} aria-label={`Tiempo restante ${formatTime(timeRemaining)}`}>
      <Clock3 className={mobilePractice ? 'size-4' : 'h-5 w-5'} />
      {formatTime(timeRemaining)}
    </div>
  ) : null;

  const mapButton = timedSession ? (
    <button
      type="button"
      onClick={() => setNavigatorOpen((open) => !open)}
      aria-expanded={navigatorOpen}
      disabled={busy}
      aria-haspopup="dialog"
      aria-label={mobilePractice ? `Ir a una pregunta. Pregunta ${currentIndex + 1} de ${questions.length}. ${progress.answered} respondidas` : undefined}
      aria-controls="question-navigator"
      className={cn('inline-flex h-11 items-center gap-1.5 rounded-md px-2 text-sm font-black text-brand-dark hover:bg-slate-100 hover:text-brand focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand', mobilePractice && 'gap-1 px-1.5')}
    >
      <LayoutGrid className="h-4 w-4" aria-hidden="true" />
      {!mobilePractice ? <span className="hidden sm:inline">Preguntas</span> : null}
      <span>{currentIndex + 1}/{questions.length}</span>
    </button>
  ) : null;
  const mapGrid = navigatorOpen ? (
    <>
      <div className={cn('mt-2 grid gap-1', mobilePractice ? 'grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))]' : 'grid-cols-8')} aria-label="Preguntas del 1 al 40">
        {questions.map((question, index) => {
          const answered = hasAnswer(answers[question.id]);
          const current = index === currentIndex;
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => {
                goToQuestion(index);
                setNavigatorOpen(false);
              }}
              aria-label={`Ir a la pregunta ${index + 1}${answered ? ', respondida' : ', pendiente'}`}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'grid h-11 min-w-0 scroll-mt-16 place-items-center rounded-md border text-sm font-black transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand',
                current && 'border-brand bg-brand text-white',
                !current && answered && 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
                !current && !answered && 'border-transparent bg-slate-50 text-slate-500 hover:bg-blue-50 hover:text-brand',
              )}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3 text-[11px] font-bold text-slate-500" aria-hidden="true">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand" /> Actual</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-100" /> Respondida</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-slate-100" /> Pendiente</span>
      </div>
    </>
  ) : null;

  const firstPending = (navigatorOpen || dialog === 'pending')
    ? questions.findIndex((question) => !hasAnswer(answers[question.id]))
    : -1;
  const goToFirstPending = () => {
    setDialog(null);
    setNavigatorOpen(false);
    if (firstPending >= 0) goToQuestion(firstPending);
  };

  if (expiredOnResume) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 bg-white p-5 text-ink">
        <h1 className="font-display text-2xl font-black">Se acabó el tiempo</h1>
        <p>{editableExam ? 'Marcaste' : 'Confirmaste'} {progress.answered} de {questions.length} respuestas. Puedes entregar {editableExam ? 'tus respuestas' : 'lo confirmado'} o descartar esta práctica.</p>
        {finishError ? <p role="alert" className="rounded-lg bg-amber-50 p-3 font-bold text-amber-950">{finishError}</p> : null}
        <Button onClick={handleFinish} disabled={finishing}>
          {finishing ? 'Guardando resultado...' : finishError ? 'Reintentar entrega' : 'Entregar respuestas'}
        </Button>
        <Button variant="secondary" disabled={finishing} onClick={exitPractice}>Descartar práctica y salir</Button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className={mobilePractice
          ? 'flex min-h-12 items-center justify-between gap-1 px-2 pt-[env(safe-area-inset-top)]'
          : 'mx-auto flex min-h-16 max-w-6xl items-center gap-3 px-6 lg:gap-5'}>
          <BrandMark className={mobilePractice ? 'size-8' : 'size-10'} />
          {!mobilePractice ? (
            <div className="mr-auto">
              <p className="font-display font-black">{quickPractice ? practiceLabel : 'Simulacro completo'} · {examLabel}</p>
              <p className="text-sm font-medium text-slate-600">
                {progress.answered} de {questions.length} respondidas · {progress.unanswered === 1 ? '1 pendiente' : `${progress.unanswered} pendientes`}
              </p>
            </div>
          ) : null}
          {timedSession ? mapButton : <p className="font-bold text-brand-dark">Pregunta {currentIndex + 1} de {questions.length}</p>}
          {timer}
          <nav className={mobilePractice ? 'flex' : 'flex items-center gap-1 border-l border-line pl-2'} aria-label="Acciones de la práctica">
            <Link
              to="/clases"
              state={{ fromPractice: true }}
              aria-disabled={busy}
              onClick={(event) => { if (busy) event.preventDefault(); }}
              aria-label="Ayuda"
              className={cn(navControl, 'text-brand hover:bg-blue-50')}
            >
              <CircleHelp className="size-5" />
              {!mobilePractice ? <span className="hidden lg:inline">Ayuda</span> : null}
            </Link>
            <button
              type="button"
              aria-label="Salir de la práctica"
              onClick={() => setDialog('exit')}
              disabled={savingAnswer || finishing}
              className={cn(navControl, 'text-slate-600 hover:bg-slate-100 hover:text-ink')}
            >
              <LogOut className="size-5" />
              {!mobilePractice ? <span className="hidden lg:inline">Salir</span> : null}
            </button>
          </nav>
        </div>
        <div className="h-1 overflow-hidden bg-slate-200" aria-label={`${progress.answered} de ${questions.length} respondidas`} role="progressbar" aria-valuenow={progress.percent}>
          <div className="h-full bg-brand" style={{ width: `${progress.percent}%` }} />
        </div>
      </header>

      <main className={mobilePractice
        ? cn('mx-auto w-full max-w-3xl px-3 pb-[calc(4.75rem+env(safe-area-inset-bottom))] pt-3', (saveError || finishError) && 'pb-[calc(12rem+env(safe-area-inset-bottom))]')
        : cn(
          'mx-auto w-full max-w-6xl px-6 pb-28',
          desktopExam ? 'pt-[clamp(1.5rem,calc(15vh-4.5rem),6rem)]' : 'pt-5 [@media(min-height:900px)]:pt-10',
          (saveError || finishError) && 'pb-40',
        )}>
        {mobilePractice && resumed && !resumeNoticeHidden ? (
          <p role="status" className="mb-2 text-sm font-bold text-brand-dark">Práctica reanudada.</p>
        ) : null}
        {mobilePractice && adaptivePractice && !progress.answered ? (
          <p className="mb-2 text-sm text-slate-600">Puedes cambiar tu elección hasta confirmar. Después solo podrás revisarla.</p>
        ) : null}
        <section
          className={cn(
            !mobilePractice && 'grid items-start gap-y-4',
            desktopExam && 'gap-y-6',
            !mobilePractice && currentQuestion.imagenBase64 && 'grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)] gap-x-5',
            mobilePractice && currentQuestion.imagenBase64 && '[@media(min-width:600px)_and_(max-height:500px)]:grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-x-3',
          )}
          aria-labelledby="question-title"
        >
          <div className={mobilePractice ? undefined : 'contents'}>
            {currentQuestion.imagenBase64 ? (
              <QuestionImage
                src={currentQuestion.imagenBase64}
                mediaType={currentQuestion.multimedia?.[0]?.tipoMultimedia || currentQuestion.multimedia?.[0]?.tipo_multimedia}
                className={mobilePractice ? 'mb-2 min-h-0 p-1' : 'min-h-0 self-stretch'}
                imgClassName={mobilePractice ? 'max-h-32' : 'max-h-64'}
              />
            ) : null}

            <h1 id="question-title" ref={questionRef} tabIndex={-1} className={cn(
              'whitespace-pre-wrap break-words font-display text-xl font-black leading-tight text-ink outline-none sm:text-2xl',
              !mobilePractice && 'col-span-full row-start-1 [@media(min-height:900px)]:text-[28px]',
            )}>
              {currentQuestion.texto}
            </h1>
          </div>

          <div className={cn(
            mobilePractice ? 'mt-3 grid gap-2 [@media(min-width:600px)_and_(max-height:500px)]:gap-1.5' : 'grid min-w-0 gap-2 [@media(min-height:900px)]:gap-3',
            desktopExam && 'gap-3 [@media(min-height:900px)]:gap-4',
            mobilePractice && (currentQuestion.imagenBase64
              ? '[@media(min-width:600px)_and_(max-height:500px)]:mt-0!'
              : '[@media(min-width:600px)_and_(max-height:500px)]:grid-cols-2'),
          )}>
            {currentQuestion.opciones.map((option, index) => {
              const selected = hasAnswer(selectedAnswerId) && String(selectedAnswerId) === String(option.id);
              const optionIsCorrect = (
                String(option.id) === String(currentFeedback?.opcionCorrecta?.id)
                || option.esCorrecta
                || option.isCorrect
              );
              const showCorrect = isRevealed && optionIsCorrect;
              const showIncorrect = isRevealed && selected && !optionIsCorrect;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  data-testid="answer-option"
                  disabled={isRevealed || busy}
                  onClick={() => chooseAnswer(option.id)}
                  className={cn(
                    'flex min-h-14 w-full items-start gap-3 rounded-lg border-2 border-line bg-white px-3 py-3 text-left text-base leading-6 text-ink transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-default sm:min-h-16 sm:items-center sm:px-4 sm:text-lg',
                    mobilePractice && 'min-h-12 scroll-my-20 items-center gap-2 px-2 py-1.5 sm:min-h-12 sm:px-2 [@media(min-width:600px)_and_(max-height:500px)]:min-h-11 [@media(min-width:600px)_and_(max-height:500px)]:py-1',
                    !mobilePractice && 'scroll-my-24',
                    !mobilePractice && !editableExam && 'py-2 sm:min-h-14 sm:text-[17px] [@media(min-height:900px)]:min-h-16 [@media(min-height:900px)]:text-lg',
                    desktopExam && 'sm:min-h-[clamp(4rem,9vh,5.5rem)] [@media(min-height:900px)]:text-xl',
                    selected && !isRevealed && 'border-brand bg-blue-50 ring-2 ring-blue-100',
                    showCorrect && 'border-success bg-emerald-50',
                    showIncorrect && 'border-danger bg-red-50',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 font-black text-slate-600 sm:mt-0 sm:h-10 sm:w-10',
                      mobilePractice && 'mt-0 h-7 w-7 sm:h-7 sm:w-7',
                      !mobilePractice && 'sm:size-9',
                      selected && !isRevealed && 'bg-brand text-white',
                      showCorrect && 'bg-success text-white',
                      showIncorrect && 'bg-danger text-white',
                    )}
                  >
                    {showCorrect ? <Check className="h-5 w-5" /> : showIncorrect ? <X className="h-5 w-5" /> : String.fromCharCode(65 + index)}
                  </span>
                  <OptionContent option={option} />
                </button>
              );
            })}
          </div>

          {isRevealed ? (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              data-testid="answer-feedback"
              className={cn(
                'mt-3 scroll-mt-20 border-l-4 px-4 py-4 text-base leading-6',
                'col-span-full min-w-0 outline-none [overflow-wrap:anywhere]',
                mobilePractice ? 'scroll-mt-[calc(4rem+env(safe-area-inset-top))] px-3 py-3' : 'mt-0 scroll-mb-24 rounded-r-lg py-3',
                answeredCorrectly
                  ? 'border-success bg-emerald-50 text-emerald-950'
                  : 'border-danger bg-red-50 text-red-950',
              )}
              aria-live="polite"
            >
              <p className="flex items-center gap-2 font-display text-lg font-black">
                {answeredCorrectly ? <Check className="h-5 w-5 text-success" /> : <X className="h-5 w-5 text-danger" />}
                {answeredCorrectly ? 'Respuesta correcta' : 'Respuesta incorrecta'}
              </p>
              <div className={mobilePractice ? 'mt-3 grid gap-2' : 'mt-1 grid gap-1'}>
                {!answeredCorrectly ? (
                  <p className="whitespace-pre-wrap break-words">
                    <strong>Marcaste:</strong> {selectedAnswerLabel}
                  </p>
                ) : null}
                <p className="whitespace-pre-wrap break-words">
                  {answeredCorrectly ? null : <strong>Respuesta correcta:</strong>} {correctAnswerLabel}
                </p>
              </div>
              {explanation ? (
                <div className={mobilePractice ? 'mt-3 border-t border-current/15 pt-3' : 'mt-2 border-t border-current/15 pt-2'}>
                  <p className="font-bold">Explicación</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{explanation}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      </main>

      <footer
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 shadow-[0_-8px_24px_rgba(16,35,63,0.08)] backdrop-blur"
        style={{ paddingBottom: mobilePractice ? 'max(0.625rem, env(safe-area-inset-bottom))' : 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {finishError || (saveError && !deadlineReached) ? (
          <p role="alert" className={cn('bg-amber-50 px-3 py-2 text-sm font-bold text-amber-950', !mobilePractice && 'text-center')}>
            {finishError || 'No se guardó tu respuesta. Revisa tu conexión y vuelve a intentarlo.'}
          </p>
        ) : null}
        <div className={mobilePractice
          ? 'mx-auto flex w-full max-w-3xl items-center gap-2 px-3 pt-2'
          : 'mx-auto flex w-full max-w-6xl items-center gap-2 px-4 pt-3 sm:px-6'}>
          {currentIndex > 0 ? (
            <button
              type="button"
              onClick={() => goToQuestion(currentIndex - 1)}
              title="Pregunta anterior"
              disabled={busy}
              className={cn('inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-lg px-3 font-bold text-slate-600 hover:bg-slate-100 hover:text-ink sm:px-4', mobilePractice && 'min-h-12')}
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="hidden sm:inline">Anterior</span>
            </button>
          ) : null}
          {!mobilePractice ? (
            <p className="mx-auto px-2 text-sm font-medium text-slate-600">
              {resumed && !resumeNoticeHidden ? <span role="status" className="font-bold text-brand-dark">Práctica reanudada. </span> : null}
              {!canResume && !finishing ? 'Si sales, podrías perder el avance.'
                : editableExam ? 'Puedes cambiar tus respuestas hasta entregar.'
                : isRevealed ? 'Respuesta confirmada. Ya no puedes cambiarla.'
                : 'Al confirmar verás la respuesta correcta y no podrás cambiarla.'}
            </p>
          ) : null}
          <Button
            size="lg"
            onClick={handlePrimaryAction}
            disabled={primaryActionDisabled}
            data-primary-action="true"
            className={mobilePractice ? 'min-h-12 w-full min-w-0 px-2 text-base' : 'ml-auto w-full sm:w-auto sm:min-w-72'}
          >
            {actionLabel}
            {!isRevealed && !editableExam && !finishing
              ? <Check className="h-6 w-6" />
              : <ArrowRight className="h-6 w-6" />}
          </Button>
        </div>
      </footer>
      {navigatorOpen ? (
        <PracticeDialog title="Ir a una pregunta" onClose={() => setNavigatorOpen(false)}>
          <p className="text-sm font-bold text-slate-600">{progress.answered} de {questions.length} respondidas · {formatTime(timeRemaining)}</p>
          <div id="question-navigator">{mapGrid}</div>
          {firstPending >= 0 && firstPending !== currentIndex ? (
            <Button className="mt-3 w-full" variant="secondary" onClick={goToFirstPending}>
              Ir a la primera pendiente
            </Button>
          ) : null}
        </PracticeDialog>
      ) : null}
      {dialog === 'pending' ? (
        <PracticeDialog title="¿Entregar con pendientes?" onClose={() => setDialog(null)}>
          <p>
            {progress.unanswered === 1 ? 'Te falta 1 pregunta.' : `Te faltan ${progress.unanswered} preguntas.`}
            {' '}{editableExam ? 'Las preguntas sin responder no suman puntos.' : 'Solo se cuentan las respuestas confirmadas.'}
          </p>
          <Button className="mt-4 w-full" onClick={goToFirstPending}>Volver a la primera pendiente</Button>
          <Button className="mt-3 w-full" variant="secondary" onClick={handleFinish}>Entregar de todos modos</Button>
        </PracticeDialog>
      ) : null}
      {dialog === 'exit' ? (
        <PracticeDialog title="¿Salir de la práctica?" onClose={() => setDialog(null)}>
          <p>{canResume ? 'Puedes retomarla desde este navegador.' : 'No se pudo guardar el avance en este navegador. Si sales, podrías perderlo.'}</p>
          {timedSession ? <p className="mt-1 font-bold">El cronómetro sigue avanzando.</p> : null}
          <Button className="mt-4 w-full" onClick={() => setDialog(null)}>Seguir practicando</Button>
          {canResume ? (
            <Button as={Link} to="/dashboard" replace className="mt-3 w-full" variant="secondary">Salir y retomar luego</Button>
          ) : null}
          <Button className="mt-2 w-full text-danger" variant="ghost" onClick={exitPractice}>Descartar práctica y salir</Button>
        </PracticeDialog>
      ) : null}
    </div>
  );
}
