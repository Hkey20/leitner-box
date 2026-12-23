import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../components/ConfirmModal';
import { DeckFormModal } from '../components/DeckFormModal';
import { EmptyState } from '../components/EmptyState';
import { getDueCardsForDeck, getNearestNextReviewAt } from '../domain/leitner';
import { useAppStore } from '../hooks/useAppStore';
import type { Deck } from '../types/models';
import { formatDateTimeFa } from './formatters';

export function DecksPage() {
  const {
    state,
    createDeck,
    renameDeck,
    deleteDeck,
    startStudySession,
  } = useAppStore();
  const navigate = useNavigate();

  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);
  const [deletingDeck, setDeletingDeck] = useState<Deck | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [timedStudyChoice, setTimedStudyChoice] = useState(
    state.settings.defaultTimedMode
  );

  const now = Date.now();

  const handleStartStudy = (deck: Deck) => {
    setActionError(null);
    const res = startStudySession(deck.id, timedStudyChoice);
    if (!res.ok) {
      const nearest = getNearestNextReviewAt(state.cards, deck.id, Date.now());
      if (nearest !== null && state.activeSession === null) {
        setActionError(
          `کارت سررسیدشده‌ای برای «${deck.name}» نیست. نزدیک‌ترین مرور بعدی: ${formatDateTimeFa(nearest)}`
        );
      } else {
        setActionError(res.error ?? 'امکان شروع جلسه وجود ندارد.');
      }
      return;
    }
    navigate('/study');
  };

  return (
    <section className="stack-lg">
      <div className="page-header">
        <div>
          <h1>مجموعه‌ها</h1>
          <p className="muted">مدیریت دسته‌های فلش‌کارت و شروع مرور لایتنر</p>
        </div>
        <div className="header-actions">
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={timedStudyChoice}
              onChange={(e) => setTimedStudyChoice(e.target.checked)}
            />
            <span>حالت زمان‌دار (۱۵ ثانیه)</span>
          </label>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingDeck(null);
              setDeckModalOpen(true);
            }}
          >
            + مجموعه جدید
          </button>
        </div>
      </div>

      {actionError !== null && (
        <div className="alert alert-error banner-row" role="alert">
          <span>{actionError}</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setActionError(null)}
          >
            بستن
          </button>
        </div>
      )}

      {state.decks.length === 0 ? (
        <EmptyState
          title="هنوز مجموعه‌ای ندارید"
          description="برای شروع یادگیری، اولین مجموعه فلش‌کارت خود را بسازید."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingDeck(null);
                setDeckModalOpen(true);
              }}
            >
              ساخت اولین مجموعه
            </button>
          }
        />
      ) : (
        <div className="grid-cards">
          {state.decks.map((deck) => {
            const deckCards = state.cards.filter((c) => c.deckId === deck.id);
            const dueCards = getDueCardsForDeck(state.cards, deck.id, now);
            const nearest =
              dueCards.length === 0
                ? getNearestNextReviewAt(state.cards, deck.id, now)
                : null;

            return (
              <article key={deck.id} className="surface-card stack-md">
                <div className="card-top">
                  <Link to={`/decks/${deck.id}`} className="deck-link">
                    <h2>{deck.name}</h2>
                  </Link>
                  <div className="stats-pills">
                    <span className="badge">کل کارت‌ها: {deckCards.length}</span>
                    <span
                      className={
                        dueCards.length > 0 ? 'badge badge-primary' : 'badge'
                      }
                    >
                      آماده مرور: {dueCards.length}
                    </span>
                  </div>
                </div>

                {nearest !== null && (
                  <p className="muted text-sm">
                    نزدیک‌ترین مرور بعدی: {formatDateTimeFa(nearest)}
                  </p>
                )}

                <div className="card-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={dueCards.length === 0 || state.activeSession !== null}
                    onClick={() => handleStartStudy(deck)}
                  >
                    شروع مطالعه
                  </button>
                  <Link to={`/decks/${deck.id}`} className="btn btn-secondary">
                    کارت‌ها
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={deckCards.length === 0}
                    onClick={() => navigate(`/written-test/${deck.id}`)}
                  >
                    آزمون نوشتاری
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setEditingDeck(deck);
                      setDeckModalOpen(true);
                    }}
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setDeletingDeck(deck)}
                  >
                    حذف
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <DeckFormModal
        open={deckModalOpen}
        mode={editingDeck === null ? 'create' : 'edit'}
        initialName={editingDeck?.name ?? ''}
        onSubmit={(name) =>
          editingDeck === null
            ? createDeck(name)
            : renameDeck(editingDeck.id, name)
        }
        onClose={() => setDeckModalOpen(false)}
      />

      <ConfirmModal
        open={deletingDeck !== null}
        title="حذف مجموعه"
        message={
          deletingDeck !== null
            ? `آیا از حذف مجموعه «${deletingDeck.name}» مطمئن هستید؟ تمام کارت‌ها و جلسه نیمه‌تمام مرتبط حذف خواهند شد.`
            : ''
        }
        onConfirm={() => {
          if (deletingDeck !== null) {
            deleteDeck(deletingDeck.id);
            setDeletingDeck(null);
          }
        }}
        onCancel={() => setDeletingDeck(null)}
      />
    </section>
  );
}
