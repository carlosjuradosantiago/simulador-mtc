import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './useAuth.js';
import { isMobilePractice, useMobilePractice } from './useMobilePractice.js';
import {
  completedAttempt, discardPracticeDraft, loadPracticeDraft, questionOrder, rememberReviewMedia,
  restorePractice, savePracticeDraft, secondsLeft,
} from '../utils/practiceDraft.js';
import { OFFICIAL_EXAM_RULES } from '../data/examRules.js';
import { api, resolveCategoryId, toQuestion, toResult } from '../services/api.js';
import { entryMetadata, getVisitorId } from '../utils/analytics.js';

const QUICK_PRACTICE_QUESTIONS = 5;
const ADAPTIVE_PRACTICE_QUESTIONS = 40;
const inFlightStarts = new Map();

function getStartRequest(key, createRequest) {
  const existing = inFlightStarts.get(key);
  if (existing) return existing;

  const request = createRequest();
  inFlightStarts.set(key, request);
  request.then(
    () => {
      if (inFlightStarts.get(key) === request) inFlightStarts.delete(key);
    },
    () => {
      if (inFlightStarts.get(key) === request) inFlightStarts.delete(key);
    },
  );
  return request;
}

function elapsedLabel(startedAt) {
  const seconds = Math.max(Math.round((Date.now() - startedAt) / 1000), 0);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

export function useExam(category, mode = 'quick', strategy = 'random') {
  const quickPractice = mode !== 'exam';
  const adaptivePractice = mode === 'adaptive';
  const timedSession = mode === 'exam' || adaptivePractice;
  const practiceStrategy = adaptivePractice ? 'adaptive' : strategy === 'weak' ? 'weak' : 'random';
  const practiceQuestionCount = adaptivePractice ? ADAPTIVE_PRACTICE_QUESTIONS : QUICK_PRACTICE_QUESTIONS;
  const startedAtRef = useRef(Date.now());
  const [questions, setQuestions] = useState([]);
  const [session, setSession] = useState(null);
  const sessionId = session?.sessionId;
  const editableExam = session?.editableExam ?? false;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(timedSession ? OFFICIAL_EXAM_RULES.durationSeconds : null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [feedbackByQuestion, setFeedbackByQuestion] = useState({});
  const [savingAnswer, setSavingAnswer] = useState(false);

  const { user } = useAuth();
  const mobilePractice = useMobilePractice();
  const [pendingAnswers, setPendingAnswers] = useState({});
  const [resumed, setResumed] = useState(false);
  const [canResume, setCanResume] = useState(false);
  const [expiredOnResume, setExpiredOnResume] = useState(false);
  const [recoveredAttemptId, setRecoveredAttemptId] = useState(null);
  const scope = useMemo(() => ({
    userId: user?.id, categoryId: resolveCategoryId(category), mode, strategy: practiceStrategy,
  }), [user?.id, category, mode, practiceStrategy]);
  const activeRef = useRef(null);
  const unconfirmedRef = useRef(false);
  const attemptedRef = useRef(false);

  const discardPractice = useCallback(() => {
    const { userId, categoryId, mode, strategy } = scope;
    discardPracticeDraft(userId, categoryId, mode, strategy, activeRef.current?.sessionId);
    activeRef.current = null;
    setCanResume(false);
  }, [scope]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setErrorStatus(null);
    setSaveError('');
    setQuestions([]);
    setAnswers({});
    setMarked([]);
    setFeedbackByQuestion({});
    setSavingAnswer(false);
    setCurrentIndex(0);
    setSession(null);
    setTimeRemaining(timedSession ? OFFICIAL_EXAM_RULES.durationSeconds : null);
    startedAtRef.current = Date.now();

    const { userId, categoryId } = scope;
    const draft = loadPracticeDraft(scope);
    // Un cambio de tamaño no debe cambiar las reglas ni revelar respuestas.
    const editable = mode === 'exam' && (draft ? draft.editableExam === true : !isMobilePractice());
    activeRef.current = null;
    unconfirmedRef.current = false;
    setCanResume(Boolean(draft));
    setPendingAnswers({});
    setExpiredOnResume(false);
    setRecoveredAttemptId(null);
    setResumed(false);

    const request = getStartRequest(
      [userId, categoryId, mode, practiceStrategy, draft?.sessionId].join(':'),
      () => {
        if (draft) return api.getPracticeState(draft.sessionId, { resume: true });
        return quickPractice
          ? api.startPractice(categoryId, practiceQuestionCount, practiceStrategy)
          : api.startTimedExam(categoryId);
      },
    );

    request.then((response) => {
      if (cancelled) return;
      if (draft) {
        const attemptId = completedAttempt(response, draft);
        if (attemptId) {
          discardPracticeDraft(userId, categoryId, mode, practiceStrategy, draft.sessionId);
          setRecoveredAttemptId(attemptId);
          return;
        }
      }
      const rawQuestions = response.preguntas ?? response.questions ?? [];
      const questionLimit = quickPractice ? practiceQuestionCount : rawQuestions.length;
      const nextSessionId = response.practiceSessionId
        ?? response.sessionId
        ?? response.idSesionPractica
        ?? response.id_sesion_practica
        ?? response.id;
      const normalized = rawQuestions
        .slice(0, questionLimit)
        .map((question) => toQuestion(question, category));
      const restored = draft && restorePractice(draft, normalized, response.respuestasGuardadas);
      const nextQuestions = restored ? restored.questions : normalized;
      attemptedRef.current = Boolean(draft?.attempted || (restored && Object.keys(restored.answers).length));
      const duration = response.tiempoRestante ?? response.durationSeconds ?? OFFICIAL_EXAM_RULES.durationSeconds;
      const expiresAt = timedSession ? draft?.expiresAt ?? Date.now() + duration * 1000 : null;
      startedAtRef.current = draft?.startedAt ?? startedAtRef.current;
      activeRef.current = {
        ...scope, sessionId: nextSessionId, startedAt: startedAtRef.current, expiresAt,
        order: questionOrder(nextQuestions), editableExam: editable,
      };
      setSession(activeRef.current);
      setQuestions(nextQuestions);
      if (timedSession) {
        const remaining = secondsLeft(expiresAt);
        setTimeRemaining(remaining);
        setExpiredOnResume(Boolean(draft) && remaining === 0);
      }
      if (restored) {
        setCurrentIndex(draft.index);
        setMarked(draft.marked);
        setAnswers(restored.answers);
        setFeedbackByQuestion(restored.feedback);
        setPendingAnswers(restored.pendingAnswers);
        setResumed(true);
        return;
      }
      if (nextSessionId && nextQuestions.length > 0) {
        api.trackEvent({
          type: 'practice_started',
          visitorId: getVisitorId(),
          path: window.location.pathname,
          metadata: {
            categoryId,
            mode,
            strategy: practiceStrategy,
            questionCount: nextQuestions.length,
            sessionId: nextSessionId,
            ...entryMetadata(),
          },
        });
      }
    }).catch((requestError) => {
      if (!cancelled) {
        setError(requestError.message);
        setErrorStatus(requestError.status ?? null);
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      activeRef.current = null;
    };
  }, [category, mode, practiceQuestionCount, practiceStrategy, quickPractice, timedSession, scope]);

  useLayoutEffect(() => {
    const draft = activeRef.current;
    if (!sessionId || draft?.sessionId !== sessionId || loading) return;
    setCanResume(savePracticeDraft({
      ...draft, index: currentIndex, marked, answered: Object.keys(answers).length,
      attempted: attemptedRef.current,
      pendingAnswers: draft.editableExam ? answers : pendingAnswers,
    }));
  }, [sessionId, currentIndex, marked, pendingAnswers, answers, loading, saveError]);

  useEffect(() => {
    const deadline = session?.expiresAt;
    if (!deadline || !questions.length) return undefined;
    const update = () => setTimeRemaining(secondsLeft(deadline));
    const intervalId = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pageshow', update);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pageshow', update);
      window.removeEventListener('focus', update);
    };
  }, [questions.length, session]);

  const clearSaveError = useCallback(() => setSaveError(''), []);

  const currentQuestion = questions[currentIndex];

  const selectAnswer = useCallback(async (questionId, optionId) => {
    const draft = activeRef.current;
    if (!sessionId || draft?.sessionId !== sessionId || (draft.expiresAt && secondsLeft(draft.expiresAt) === 0)) return null;
    if (!attemptedRef.current) {
      attemptedRef.current = true;
      api.trackEvent({
        type: 'practice_first_answer', visitorId: getVisitorId(), path: window.location.pathname,
        metadata: { categoryId: draft.categoryId, mode: draft.mode, ...entryMetadata() },
      });
    }
    if (draft.editableExam) {
      setAnswers((current) => ({ ...current, [questionId]: optionId }));
      return null;
    }

    setFeedbackByQuestion((currentFeedback) => {
      const nextFeedback = { ...currentFeedback };
      delete nextFeedback[questionId];
      return nextFeedback;
    });

    setSavingAnswer(true);
    try {
      const feedback = await api.savePracticeAnswer(sessionId, questionId, optionId);
      if (activeRef.current !== draft) return null;
      setAnswers((currentAnswers) => ({ ...currentAnswers, [questionId]: optionId }));
      setFeedbackByQuestion((current) => ({ ...current, [questionId]: feedback }));
      setSaveError('');
      return feedback;
    } catch {
      if (activeRef.current !== draft) return null;
      unconfirmedRef.current = true;
      setSaveError(timedSession
        ? 'No pudimos guardar ni revisar esta respuesta. Revisa tu conexión y vuelve a intentarlo.'
        : 'No pudimos guardar esta respuesta todavía. Puedes continuar con la práctica.');
      return null;
    } finally {
      if (activeRef.current === draft) setSavingAnswer(false);
    }
  }, [sessionId, timedSession]);

  const toggleMarked = useCallback((questionId) => {
    setMarked((currentMarked) => (
      currentMarked.includes(questionId)
        ? currentMarked.filter((markedId) => markedId !== questionId)
        : [...currentMarked, questionId]
    ));
  }, []);

  const goToQuestion = useCallback((index) => {
    if (index >= 0 && index < questions.length) {
      setSaveError('');
      setCurrentIndex(index);
    }
  }, [questions.length]);

  const progress = useMemo(() => {
    const answered = Object.keys(answers).length;
    return {
      answered,
      unanswered: questions.length - answered,
      marked: marked.length,
      percent: questions.length ? Math.round((answered / questions.length) * 100) : 0,
    };
  }, [answers, marked.length, questions.length]);

  const finishExam = useCallback(async () => {
    const draft = activeRef.current;
    if (!sessionId || draft?.sessionId !== sessionId) throw new Error('No hay una sesión activa.');

    const respuestasDetalle = questions.map((question, index) => {
      const rawSelectedOptionId = answers[question.id];
      const selectedOptionId = rawSelectedOptionId === null || rawSelectedOptionId === undefined
        ? null
        : Number(rawSelectedOptionId);
      const selectedOption = question.opciones.find((option) => String(option.id) === String(selectedOptionId));
      const correctOption = question.opciones.find((option) => option.esCorrecta || option.isCorrect);
      const sinResponder = selectedOptionId === null;

      return {
        idPregunta: question.id,
        numero: index + 1,
        tema: question.tema || 'General',
        temaOficial: question.tema || 'General',
        textoPregunta: question.texto,
        fundamento: question.fundamento || null,
        clase: question.clase || null,
        tipoSeccion: question.tipoSeccion || null,
        idOpcionSeleccionada: selectedOptionId,
        opcionSeleccionadaTexto: selectedOption?.texto ?? null,
        idOpcionCorrecta: correctOption?.id ?? null,
        opcionCorrectaTexto: correctOption?.texto ?? null,
        esCorrecta: !sinResponder && Boolean(selectedOption?.esCorrecta || selectedOption?.isCorrect),
        sinResponder,
        explicacion: question.explicacion || question.fundamento || null,
        marcada: marked.includes(question.id),
      };
    });

    const checkDelivery = async () => {
      const state = await api.getPracticeState(sessionId, { resume: true });
      if (activeRef.current !== draft) throw new Error('La práctica ya no está activa.');
      const id = completedAttempt(state, draft);
      if (!id) {
        // En examen editable el servidor no recibe opciones hasta la entrega.
        if (draft.editableExam) return null;
        // Una confirmación puede haberse guardado aunque se haya perdido la respuesta.
        const saved = restorePractice(draft, questions, state.respuestasGuardadas);
        for (const detail of respuestasDetalle) {
          detail.idOpcionSeleccionada = saved.answers[detail.idPregunta] ?? null;
        }
        return null;
      }
      rememberReviewMedia(draft.userId, id, questions);
      discardPractice();
      return { id };
    };
    if (unconfirmedRef.current) {
      const delivered = await checkDelivery();
      if (delivered) return delivered;
    }

    let response;
    try {
      response = await api.submitExam(
        sessionId,
        respuestasDetalle.map((answer) => ({
          idPregunta: answer.idPregunta,
          idOpcionSeleccionada: answer.idOpcionSeleccionada,
          marcada: answer.marcada,
        })),
      );
    } catch (requestError) {
      unconfirmedRef.current = true;
      const delivered = await checkDelivery();
      if (delivered) return delivered;
      throw requestError;
    }
    const backendResult = response.resultado ?? response;
    const result = toResult({
      ...backendResult,
      id: backendResult.intentoId ?? backendResult.id,
      category,
      respuestasDetalle: backendResult.respuestasDetalle ?? respuestasDetalle,
      tiempoUsado: elapsedLabel(startedAtRef.current),
    });
    if (activeRef.current !== draft) return null;
    if (!Number.isSafeInteger(result.id) || result.id <= 0 || backendResult.practiceSessionId !== sessionId) {
      unconfirmedRef.current = true;
      return checkDelivery();
    }
    rememberReviewMedia(draft.userId, result.id, questions);
    discardPractice();
    try {
      const key = 'simulamanejo:results:' + draft.userId;
      const storedResults = JSON.parse(window.localStorage.getItem(key) ?? '[]');
      const results = [result, ...storedResults];
      const cached = JSON.stringify(results.slice(0, 5), (field, value) => field === 'imagenBase64' ? undefined : value);
      window.localStorage.setItem(key, cached);
    } catch {
      // The server already recorded the result.
    }
    return result;
  }, [answers, category, discardPractice, marked, questions, sessionId]);

  return {
    mobilePractice,
    editableExam,
    canResume,
    resumed,
    discardPractice,
    pendingAnswers,
    setPendingAnswers,
    recoveredAttemptId,
    expiredOnResume,
    deadlineReached: timedSession && timeRemaining === 0,
    clearSaveError,
    questions,
    currentQuestion,
    currentIndex,
    answers,
    marked,
    timeRemaining,
    progress,
    loading,
    error,
    errorStatus,
    saveError,
    feedbackByQuestion,
    savingAnswer,
    sessionId,
    quickPractice,
    adaptivePractice,
    timedSession,
    practiceStrategy,
    selectAnswer,
    toggleMarked,
    goToQuestion,
    finishExam,
  };
}
