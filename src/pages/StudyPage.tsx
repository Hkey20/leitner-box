import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import {
  computeSessionStats,
  TIMED_CARD_DURATION_MS,
  TIMED_WARNING_THRESHOLD_MS,
} from '../domain/leitner';
import { useAppStore } from '../hooks/useAppStore';
import { useCardTimer } from '../hooks/useCardTimer';
import { formatDuration } from './formatters';

export function StudyPage() {
  const {
    state,
    completedSessionSummary,
    clearCompletedSummary,
    undoCount,
    redoCount,
    answerCurrentCard,
    endStudySessionEarly,
    undoLastAnswer,
    redoLastAnswer,
  } = useAppStore();

  const [isAnswerVisible, setIsAnswerVisible] = useState(false);
  const submittedStepKeyRef = useRef<string | null>(null);

  const session = state.activeSession;
  const currentCardId =
    session !== null ? session.cardIds[session.currentIndex] : undefined;
  const currentCard =
    currentCardId !== undefined
      ? state.cards.find((c) => c.id === currentCardId)
      : undefined;

  const stepKey =
    session !== null && currentCard !== undefined
      ? `${session.id}:${session.currentIndex}:${currentCard.id}`
      : 'idle';

  useEffect(() => {
    setIsAnswerVisible(false);
    submittedStepKeyRef.current = null;
  }, [stepKey]);

  const submitAnswerOnce = useCallback(
    (isCorrect: boolean, timedOut: boolean) => {
      if (session === null || currentCard === undefined) {
        return;
      }
      if (submittedStepKeyRef.current === stepKey) {
        return;
      }
      submittedStepKeyRef.current = stepKey;
      answerCurrentCard(isCorrect, timedOut);
    },
    [answerCurrentCard, currentCard, session, stepKey]
  );

  const handleTimeout = useCallback(() => {
    submitAnswerOnce(false, true);
  }, [submitAnswerOnce]);

  const isTimedActive =
    session !== null && session.isTimed && currentCard !== undefined;

  const remainingMs = useCardTimer({
    enabled: isTimedActive,
    cardKey: stepKey,
    durationMs: TIMED_CARD_DURATION_MS,
    onTimeout: handleTimeout,
  });

  if (session === null && completedSessionSummary !== null) {
    const stats = computeSessionStats(completedSessionSummary, Date.now());
    return (
      <section className="study-focus-wrap">
        <div className="surface-card stack-lg summary-card">
          <div className="stack-sm">
            <span className="badge badge-primary">پایان جلسه مطالعه</span>
            <h1>خلاصه عملکرد — {completedSessionSummary.deckName}</h1>
          </div>

          <div className="stats-grid">
            <div className="stat-box">
              <span className="stat-label">پاسخ درست</span>
              <strong className="stat-value text-success">{stats.correctCount}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">پاسخ غلط</span>
              <strong className="stat-value text-danger">{stats.wrongCount}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">درصد موفقیت</span>
              <strong className="stat-value">{stats.successRate}%</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">مدت جلسه</span>
              <strong className="stat-value">{formatDuration(stats.durationMs)}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">کارت‌های تغییرجعبه</span>
              <strong className="stat-value">{stats.boxChangedCount}</strong>
            </div>
            {completedSessionSummary.isTimed && (
              <div className="stat-box">
                <span className="stat-label">زمان‌تمام‌شده</span>
                <strong className="stat-value text-danger">{stats.timedOutCount}</strong>
              </div>
            )}
          </div>

          <div className="card-actions">
            <Link
              to="/decks"
              className="btn btn-primary"
              onClick={clearCompletedSummary}
            >
              بازگشت به مجموعه‌ها
            </Link>
            <Link
              to={`/decks/${completedSessionSummary.deckId}`}
              className="btn btn-secondary"
              onClick={clearCompletedSummary}
            >
              مشاهده کارت‌های مجموعه
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (session === null || currentCard === undefined) {
    return (
      <EmptyState
        title="جلسه مطالعه‌ای در حال اجرا نیست"
        description="از صفحه مجموعه‌ها، یک مجموعه دارای کارت سررسیدشده انتخاب و جلسه را آغاز کنید."
        action={
          <Link to="/decks" className="btn btn-primary">
            رفتن به مجموعه‌ها
          </Link>
        }
      />
    );
  }

  const answeredCorrect = session.answers.filter((a) => a.isCorrect).length;
  const answeredWrong = session.answers.length - answeredCorrect;
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const isWarningPhase =
    session.isTimed && remainingMs <= TIMED_WARNING_THRESHOLD_MS;

  return (
    <section className="study-focus-wrap">
      <div className="study-topbar">
        <div>
          <span className="muted text-sm">مجموعه: {session.deckName}</span>
          <div className="stats-pills">
            <span className="badge">
              کارت {session.currentIndex + 1} از {session.cardIds.length}
            </span>
            <span className="badge badge-success">درست: {answeredCorrect}</span>
            <span className="badge badge-danger">غلط: {answeredWrong}</span>
            <span className="badge">جعبه فعلی: {currentCard.box}</span>
          </div>
        </div>

        <div className="header-actions">
          {session.isTimed && (
            <div
              className={
                isWarningPhase ? 'timer-pill timer-warning' : 'timer-pill'
              }
              aria-live="polite"
            >
              زمان باقی‌مانده: {remainingSeconds} ثانیه
            </div>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={endStudySessionEarly}
          >
            پایان زودهنگام
          </button>
        </div>
      </div>

      <article
        className={`study-card ${isAnswerVisible ? 'is-revealed' : ''} ${
          isWarningPhase ? 'study-card-warning' : ''
        }`}
      >
        <div className="study-card-face">
          <span className="muted text-sm">سوال</span>
          <p className="study-question">{currentCard.question}</p>
        </div>

        {isAnswerVisible && (
          <div className="study-answer-box">
            <span className="muted text-sm">پاسخ</span>
            <p className="study-answer">{currentCard.answer}</p>
          </div>
        )}

        <div className="study-controls">
          {!isAnswerVisible ? (
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => setIsAnswerVisible(true)}
            >
              نمایش پاسخ
            </button>
          ) : (
            <div className="answer-buttons">
              <button
                type="button"
                className="btn btn-success btn-lg"
                onClick={() => submitAnswerOnce(true, false)}
              >
                بلد بودم
              </button>
              <button
                type="button"
                className="btn btn-danger btn-lg"
                onClick={() => submitAnswerOnce(false, false)}
              >
                بلد نبودم
              </button>
            </div>
          )}
        </div>
      </article>

      {!session.isTimed && (
        <div className="undo-redo-bar">
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={undoCount === 0}
            onClick={undoLastAnswer}
          >
            بازگردانی (Undo)
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={redoCount === 0}
            onClick={redoLastAnswer}
          >
            اعمال دوباره (Redo)
          </button>
        </div>
      )}
    </section>
  );
}
