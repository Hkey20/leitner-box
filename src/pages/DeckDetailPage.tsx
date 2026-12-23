import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CardFormModal } from '../components/CardFormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { getDueCardsForDeck, getNearestNextReviewAt, isCardDue } from '../domain/leitner';
import { useAppStore } from '../hooks/useAppStore';
import type { ClozeNote, Flashcard } from '../types/models';
import { formatDateTimeFa } from './formatters';

type CardModalState =
  | { open: false }
  | { open: true; kind: 'standard'; mode: 'create' }
  | { open: true; kind: 'standard'; mode: 'edit'; card: Flashcard }
  | { open: true; kind: 'cloze'; mode: 'create' }
  | { open: true; kind: 'cloze'; mode: 'edit'; note: ClozeNote };

export function DeckDetailPage() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const {
    state,
    createCard,
    updateCard,
    deleteCard,
    createClozeNote,
    updateClozeNote,
    deleteClozeNote,
    startStudySession,
  } = useAppStore();

  const [modalState, setModalState] = useState<CardModalState>({ open: false });
  const [deletingCard, setDeletingCard] = useState<Flashcard | null>(null);
  const [deletingNote, setDeletingNote] = useState<ClozeNote | null>(null);
  const [studyError, setStudyError] = useState<string | null>(null);

  const deck = state.decks.find((d) => d.id === deckId);
  if (deck === undefined) {
    return (
      <EmptyState
        title="مجموعه یافت نشد"
        description="ممکن است این مجموعه حذف شده باشد یا آدرس اشتباه باشد."
        action={
          <Link to="/decks" className="btn btn-primary">
            بازگشت به مجموعه‌ها
          </Link>
        }
      />
    );
  }

  const now = Date.now();
  const deckCards = state.cards.filter((c) => c.deckId === deck.id);
  const deckNotes = state.clozeNotes.filter((n) => n.deckId === deck.id);
  const dueCards = getDueCardsForDeck(state.cards, deck.id, now);
  const nearestReview =
    dueCards.length === 0 ? getNearestNextReviewAt(state.cards, deck.id, now) : null;

  const handleStartStudy = (isTimed: boolean) => {
    setStudyError(null);
    const res = startStudySession(deck.id, isTimed);
    if (!res.ok) {
      setStudyError(res.error ?? 'امکان شروع جلسه وجود ندارد.');
      return;
    }
    navigate('/study');
  };

  return (
    <section className="stack-lg">
      <div className="page-header">
        <div>
          <Link to="/decks" className="muted text-sm">
            ← بازگشت به مجموعه‌ها
          </Link>
          <h1>{deck.name}</h1>
          <p className="muted">
            {deckCards.length} کارت کل • {dueCards.length} کارت آماده مرور
            {nearestReview !== null ? ` • مرور بعدی: ${formatDateTimeFa(nearestReview)}` : ''}
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={dueCards.length === 0 || state.activeSession !== null}
            onClick={() => handleStartStudy(state.settings.defaultTimedMode)}
          >
            شروع جلسه مطالعه
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setModalState({ open: true, kind: 'standard', mode: 'create' })
            }
          >
            + کارت عادی
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setModalState({ open: true, kind: 'cloze', mode: 'create' })
            }
          >
            + کارت جای‌خالی
          </button>
        </div>
      </div>

      {studyError !== null && (
        <p className="alert alert-error" role="alert">
          {studyError}
        </p>
      )}

      {deckNotes.length > 0 && (
        <div className="stack-sm">
          <h2>متن‌های جای‌خالی ({deckNotes.length})</h2>
          <div className="stack-sm">
            {deckNotes.map((note) => (
              <div key={note.id} className="surface-card row-between">
                <div>
                  <span className="badge badge-info">متن جای‌خالی</span>
                  <p className="cloze-raw">{note.rawText}</p>
                </div>
                <div className="card-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() =>
                      setModalState({
                        open: true,
                        kind: 'cloze',
                        mode: 'edit',
                        note,
                      })
                    }
                  >
                    ویرایش متن
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => setDeletingNote(note)}
                  >
                    حذف گروه
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {deckCards.length === 0 ? (
        <EmptyState
          title="این مجموعه هنوز کارتی ندارد"
          description="یک فلش‌کارت عادی یا یک متن جای‌خالی با [[ ]] اضافه کنید."
        />
      ) : (
        <div className="stack-sm">
          <h2>فهرست کارت‌ها</h2>
          <div className="stack-sm">
            {deckCards.map((card) => {
              const due = isCardDue(card, now);
              const linkedNote =
                card.clozeMeta !== undefined
                  ? deckNotes.find((n) => n.id === card.clozeMeta?.noteId)
                  : undefined;

              return (
                <article key={card.id} className="surface-card row-between">
                  <div className="card-text-col">
                    <div className="stats-pills">
                      <span className="badge">جعبه {card.box}</span>
                      <span className={due ? 'badge badge-primary' : 'badge'}>
                        {due ? 'آماده مرور' : `مرور: ${formatDateTimeFa(card.nextReviewAt)}`}
                      </span>
                      {card.clozeMeta !== undefined && (
                        <span className="badge badge-info">جای‌خالی</span>
                      )}
                    </div>
                    <p className="card-q">{card.question}</p>
                    <p className="card-a muted">پاسخ: {card.answer}</p>
                  </div>

                  <div className="card-actions">
                    {linkedNote !== undefined ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() =>
                          setModalState({
                            open: true,
                            kind: 'cloze',
                            mode: 'edit',
                            note: linkedNote,
                          })
                        }
                      >
                        ویرایش جای‌خالی
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() =>
                          setModalState({
                            open: true,
                            kind: 'standard',
                            mode: 'edit',
                            card,
                          })
                        }
                      >
                        ویرایش
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => setDeletingCard(card)}
                    >
                      حذف
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <CardFormModal
        open={modalState.open}
        kind={modalState.open ? modalState.kind : 'standard'}
        mode={modalState.open ? modalState.mode : 'create'}
        initialQuestion={
          modalState.open && modalState.kind === 'standard' && modalState.mode === 'edit'
            ? modalState.card.question
            : ''
        }
        initialAnswer={
          modalState.open && modalState.kind === 'standard' && modalState.mode === 'edit'
            ? modalState.card.answer
            : ''
        }
        initialClozeText={
          modalState.open && modalState.kind === 'cloze' && modalState.mode === 'edit'
            ? modalState.note.rawText
            : ''
        }
        onSubmitStandard={(q, a) => {
          if (modalState.open && modalState.kind === 'standard' && modalState.mode === 'edit') {
            return updateCard(modalState.card.id, q, a);
          }
          return createCard(deck.id, q, a);
        }}
        onSubmitCloze={(rawText) => {
          if (modalState.open && modalState.kind === 'cloze' && modalState.mode === 'edit') {
            return updateClozeNote(modalState.note.id, rawText);
          }
          return createClozeNote(deck.id, rawText);
        }}
        onClose={() => setModalState({ open: false })}
      />

      <ConfirmModal
        open={deletingCard !== null}
        title="حذف کارت"
        message="آیا از حذف این فلش‌کارت مطمئن هستید؟"
        onConfirm={() => {
          if (deletingCard !== null) {
            deleteCard(deletingCard.id);
            setDeletingCard(null);
          }
        }}
        onCancel={() => setDeletingCard(null)}
      />

      <ConfirmModal
        open={deletingNote !== null}
        title="حذف متن جای‌خالی"
        message="با حذف این متن، تمام کارت‌های تولیدشده از آن نیز حذف می‌شوند. ادامه می‌دهید؟"
        onConfirm={() => {
          if (deletingNote !== null) {
            deleteClozeNote(deletingNote.id);
            setDeletingNote(null);
          }
        }}
        onCancel={() => setDeletingNote(null)}
      />
    </section>
  );
}
