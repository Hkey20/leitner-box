import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { isWrittenAnswerCorrect } from '../domain/writtenTest';
import { useAppStore } from '../hooks/useAppStore';

interface WrittenMistake {
  cardId: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
}

export function WrittenTestPage() {
  const { deckId } = useParams();
  const { state } = useAppStore();

  const deck = state.decks.find((d) => d.id === deckId);
  const deckCards = state.cards.filter((c) => c.deckId === deckId);

  const [index, setIndex] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [checkedResult, setCheckedResult] = useState<{
    isCorrect: boolean;
    expected: string;
  } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<WrittenMistake[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  if (deck === undefined) {
    return (
      <EmptyState
        title="مجموعه یافت نشد"
        description="مجموعه انتخاب‌شده برای آزمون نوشتاری وجود ندارد."
        action={
          <Link to="/decks" className="btn btn-primary">
            بازگشت به مجموعه‌ها
          </Link>
        }
      />
    );
  }

  if (deckCards.length === 0) {
    return (
      <EmptyState
        title="کارتی برای آزمون وجود ندارد"
        description="ابتدا حداقل یک کارت در این مجموعه بسازید."
        action={
          <Link to={`/decks/${deck.id}`} className="btn btn-primary">
            افزودن کارت
          </Link>
        }
      />
    );
  }

  const restartTest = () => {
    setIndex(0);
    setTypedAnswer('');
    setCheckedResult(null);
    setCorrectCount(0);
    setMistakes([]);
    setIsFinished(false);
  };

  if (isFinished) {
    return (
      <section className="study-focus-wrap">
        <div className="surface-card stack-lg summary-card">
          <h1>نتیجه آزمون نوشتاری — {deck.name}</h1>
          <p className="muted text-sm">
            این آزمون تمرینی است و جعبه یا زمان مرور کارت‌ها تغییر نکرده است.
          </p>

          <div className="stats-grid">
            <div className="stat-box">
              <span className="stat-label">پاسخ درست</span>
              <strong className="stat-value text-success">{correctCount}</strong>
            </div>
            <div className="stat-box">
              <span className="stat-label">پاسخ غلط</span>
              <strong className="stat-value text-danger">{mistakes.length}</strong>
            </div>
          </div>

          {mistakes.length > 0 && (
            <div className="stack-sm">
              <h2>مرور اشتباه‌ها</h2>
              {mistakes.map((m) => (
                <div key={m.cardId} className="preview-box stack-xs">
                  <strong>سوال: {m.question}</strong>
                  <span className="text-danger">پاسخ شما: {m.userAnswer || '(خالی)'}</span>
                  <span className="text-success">پاسخ درست: {m.correctAnswer}</span>
                </div>
              ))}
            </div>
          )}

          <div className="card-actions">
            <button type="button" className="btn btn-primary" onClick={restartTest}>
              آزمون دوباره
            </button>
            <Link to="/decks" className="btn btn-secondary">
              بازگشت به مجموعه‌ها
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const currentCard = deckCards[index];
  if (currentCard === undefined) {
    return null;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (checkedResult !== null) {
      return;
    }
    const ok = isWrittenAnswerCorrect(typedAnswer, currentCard.answer);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      setMistakes((prev) => [
        ...prev,
        {
          cardId: currentCard.id,
          question: currentCard.question,
          userAnswer: typedAnswer.trim(),
          correctAnswer: currentCard.answer,
        },
      ]);
    }
    setCheckedResult({ isCorrect: ok, expected: currentCard.answer });
  };

  const handleNext = () => {
    if (index + 1 >= deckCards.length) {
      setIsFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setTypedAnswer('');
    setCheckedResult(null);
  };

  return (
    <section className="study-focus-wrap">
      <div className="study-topbar">
        <div>
          <span className="muted text-sm">آزمون نوشتاری: {deck.name}</span>
          <div className="stats-pills">
            <span className="badge">
              سوال {index + 1} از {deckCards.length}
            </span>
          </div>
        </div>
        <Link to="/decks" className="btn btn-secondary">
          خروج از آزمون
        </Link>
      </div>

      <div className="study-card stack-md">
        <span className="muted text-sm">سوال</span>
        <p className="study-question">{currentCard.question}</p>

        <form onSubmit={handleSubmit} className="stack-md">
          <label className="field">
            <span>پاسخ خود را بنویسید</span>
            <input
              type="text"
              value={typedAnswer}
              disabled={checkedResult !== null}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder="پاسخ..."
              autoFocus
            />
          </label>

          {checkedResult === null ? (
            <button type="submit" className="btn btn-primary btn-lg">
              بررسی پاسخ
            </button>
          ) : (
            <div className="stack-md">
              <div
                className={
                  checkedResult.isCorrect
                    ? 'alert alert-success'
                    : 'alert alert-error'
                }
              >
                {checkedResult.isCorrect ? (
                  <strong>آفرین! پاسخ شما درست بود.</strong>
                ) : (
                  <div>
                    <strong>پاسخ نادرست بود.</strong>
                    <div>جواب درست: {checkedResult.expected}</div>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={handleNext}
              >
                {index + 1 >= deckCards.length ? 'مشاهده نتیجه' : 'کارت بعدی'}
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
