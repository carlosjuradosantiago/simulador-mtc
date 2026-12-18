import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import VehicleStartPanel from '../components/practice/VehicleStartPanel.jsx';
import DesktopPracticePanel from '../components/practice/DesktopPracticePanel.jsx';
import MobilePracticePanel from '../components/practice/MobilePracticePanel.jsx';
import { BRAND_DISCLAIMER } from '../data/brand.js';
import {
  FREE_FULL_EXAM_ATTEMPTS,
  FREE_QUICK_PRACTICE_ATTEMPTS,
  FULL_EXAM_IS_FREE,
  remainingFreeFullExamAttempts,
  remainingFreeQuickPracticeAttempts,
} from '../data/examRules.js';
import { fallbackLicenseCategories, getCategoryById } from '../data/vehicleChoices.js';
import { useMobilePractice } from '../hooks/useMobilePractice.js';
import { useAuth } from '../hooks/useAuth.js';
import { api, resolveCategoryId } from '../services/api.js';
import { getPracticeFirstName, getPracticeGuidance, waitForPracticeProgress } from '../utils/practiceGuidance.js';

export default function DashboardPage() {
  const { user, updateUser } = useAuth();
  const mobile = useMobilePractice();
  const navigate = useNavigate();
  const PracticePanel = mobile ? MobilePracticePanel : DesktopPracticePanel;
  const [searchParams, setSearchParams] = useSearchParams();
  const choosingCategory = searchParams.get('chooseCategory') === '1';
  const [categories, setCategories] = useState(fallbackLicenseCategories);
  const selectedCategoryId = user?.categoryConfirmed && !choosingCategory ? resolveCategoryId(user?.category) : null;
  const intent = searchParams.get('practice');
  const userId = user?.id;
  const firstName = getPracticeFirstName(user?.name);
  const [stats, setStats] = useState(null);
  const statsReady = stats?.categoryId === selectedCategoryId && stats.userId === userId;
  const progress = statsReady ? stats.data : null;
  const [membership, setMembership] = useState(null);
  const [membershipLoading, setMembershipLoading] = useState(true);
  const [accessError, setAccessError] = useState(false);
  const [plan, setPlan] = useState(null);
  const [completedOfficialExams, setCompletedOfficialExams] = useState(null);
  const [completedQuickPractices, setCompletedQuickPractices] = useState(null);

  const loadAccess = () => {
    setAccessError(false);
    setMembershipLoading(true);
    Promise.all([api.getActiveMembership(), api.getExamCount()])
      .then(([nextMembership, accessStats]) => {
        setMembership(nextMembership);
        setCompletedOfficialExams(Number(accessStats?.examCount) || 0);
        setCompletedQuickPractices(Number(accessStats?.quickPracticeCount) || 0);
      })
      .catch(() => {
        setAccessError(true);
        setMembership(null);
        setCompletedOfficialExams(FREE_FULL_EXAM_ATTEMPTS);
        setCompletedQuickPractices(FREE_QUICK_PRACTICE_ATTEMPTS);
      })
      .finally(() => setMembershipLoading(false));
  };

  useEffect(() => {
    api.getCategories().then((items) => {
      if (items?.length) setCategories(items);
    }).catch(() => null);
    if (FULL_EXAM_IS_FREE) {
      setMembershipLoading(false);
      return;
    }
    api.getPlans().then((items) => setPlan(items?.[0] ?? null)).catch(() => null);
    loadAccess();
  }, []);

  useEffect(() => {
    setStats(null);
    if (!selectedCategoryId || !userId) return;

    let cancelled = false;
    waitForPracticeProgress(api.getStats(selectedCategoryId)).then((data) => {
      if (!cancelled) setStats({ userId, categoryId: selectedCategoryId, data });
    });
    return () => { cancelled = true; };
  }, [selectedCategoryId, userId]);

  const selectCategory = (categoryId) => {
    const nextCategoryId = resolveCategoryId(categoryId);
    updateUser({ category: nextCategoryId, categoryConfirmed: true });
    api.updateSettings({
      categoriaPreferidaId: nextCategoryId,
      categoriaConfirmada: true,
      notificacionesHabilitadas: true,
      tema: 'light',
    }).catch(() => null);
    if (choosingCategory) {
      if (!mobile && (intent === 'exam' || intent === 'adaptive')) {
        const mode = intent === 'exam' ? 'exam' : 'adaptive&strategy=adaptive';
        navigate(`/simulacro/${nextCategoryId}?mode=${mode}`, { replace: true });
        return;
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('chooseCategory');
      setSearchParams(nextParams, { replace: true });
    }
  };

  if (selectedCategoryId && userId && !statsReady) {
    return <p role="status" className="px-4 py-8 text-center text-slate-600">Preparando tu panel...</p>;
  }

  const freeFullExamAttemptsRemaining = completedOfficialExams === null || membership?.isActive
    ? 0
    : remainingFreeFullExamAttempts(completedOfficialExams);
  const fullExamHasAccess = FULL_EXAM_IS_FREE
    || Boolean(membership?.isActive)
    || freeFullExamAttemptsRemaining > 0;
  const freeQuickPracticeAttemptsRemaining = completedQuickPractices === null || membership?.isActive
    ? 0
    : remainingFreeQuickPracticeAttempts(completedQuickPractices);
  const quickPracticeHasAccess = FULL_EXAM_IS_FREE
    || Boolean(membership?.isActive)
    || freeQuickPracticeAttemptsRemaining > 0;
  const checkout = `/checkout?category=${selectedCategoryId}`;
  const startTo = quickPracticeHasAccess ? `/simulacro/${selectedCategoryId}?mode=quick` : checkout;
  const adaptiveTo = fullExamHasAccess ? `/simulacro/${selectedCategoryId}?mode=adaptive&strategy=adaptive` : checkout;
  const fullExamTo = fullExamHasAccess ? `/simulacro/${selectedCategoryId}?mode=exam` : checkout;

  return (
    <div className="min-h-[calc(100vh-73px)] bg-white">
      {selectedCategoryId ? (
        <PracticePanel
          key={selectedCategoryId}
          category={getCategoryById(categories, selectedCategoryId)}
          userId={userId}
          firstName={firstName}
          guidance={getPracticeGuidance({
            progress,
            intent,
            canQuick: quickPracticeHasAccess && !membershipLoading && !accessError,
            canExam: fullExamHasAccess && !membershipLoading && !accessError,
          })}
          intent={intent}
          progress={progress}
          loading={membershipLoading}
          accessError={accessError}
          retryAccess={loadAccess}
          quickRemaining={freeQuickPracticeAttemptsRemaining}
          examRemaining={freeFullExamAttemptsRemaining}
          membership={membership}
          price={plan?.price ?? 1200}
          quickTo={quickPracticeHasAccess ? startTo : null}
          adaptiveTo={fullExamHasAccess ? adaptiveTo : null}
          examTo={fullExamHasAccess ? fullExamTo : null}
          checkout={checkout}
        />
      ) : <VehicleStartPanel
        firstName={choosingCategory ? '' : firstName}
        mobileChooser={mobile}
        intent={intent}
        categories={categories}
        onCategoryChange={selectCategory}
      />}
      <p className="border-t border-line px-4 py-5 text-center text-sm text-slate-500">{BRAND_DISCLAIMER}</p>
    </div>
  );
}
