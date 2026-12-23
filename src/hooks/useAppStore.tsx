import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { parseClozeText, syncClozeCards } from '../domain/cloze';
import { applyLeitnerReview, getDueCardsForDeck } from '../domain/leitner';
import { loadAppState, saveAppState } from '../storage/localStorage';
import { createDefaultAppState } from '../storage/validators';
import type {
  AppState,
  ClozeNote,
  Deck,
  ExportPayload,
  Flashcard,
  SessionAnswerRecord,
  Settings,
  StudySession,
  UndoRedoEntry,
} from '../types/models';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppStoreContextValue {
  state: AppState;
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  completedSessionSummary: StudySession | null;
  clearCompletedSummary: () => void;
  undoCount: number;
  redoCount: number;
  createDeck: (name: string) => ActionResult;
  renameDeck: (deckId: string, newName: string) => ActionResult;
  deleteDeck: (deckId: string) => void;
  createCard: (deckId: string, question: string, answer: string) => ActionResult;
  updateCard: (cardId: string, question: string, answer: string) => ActionResult;
  deleteCard: (cardId: string) => void;
  createClozeNote: (deckId: string, rawText: string) => ActionResult;
  updateClozeNote: (noteId: string, rawText: string) => ActionResult;
  deleteClozeNote: (noteId: string) => void;
  startStudySession: (deckId: string, isTimed: boolean) => ActionResult;
  answerCurrentCard: (isCorrect: boolean, timedOut: boolean) => void;
  endStudySessionEarly: () => void;
  discardActiveSession: () => void;
  undoLastAnswer: () => void;
  redoLastAnswer: () => void;
  updateSettings: (partial: Partial<Settings>) => void;
  importPayload: (payload: ExportPayload) => void;
  resetAllData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [initialLoad] = useState(() => loadAppState());
  const [state, setState] = useState<AppState>(initialLoad.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialLoad.warning
  );
  const [completedSessionSummary, setCompletedSessionSummary] =
    useState<StudySession | null>(null);
  const [undoStack, setUndoStack] = useState<UndoRedoEntry[]>([]);
  const [redoStack, setRedoStack] = useState<UndoRedoEntry[]>([]);

  useEffect(() => {
    const saved = saveAppState(state);
    if (!saved) {
      setStorageWarning('ذخیره‌سازی در LocalStorage با خطا مواجه شد.');
    }
  }, [state]);

  const dismissStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const clearCompletedSummary = useCallback(() => {
    setCompletedSessionSummary(null);
  }, []);

  const createDeck = useCallback(
    (name: string): ActionResult => {
      const trimmed = name.trim();
      if (trimmed === '') {
        return { ok: false, error: 'نام مجموعه نمی‌تواند خالی باشد.' };
      }
      const duplicate = state.decks.some(
        (d) => d.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: 'مجموعه‌ای با این نام از قبل وجود دارد.' };
      }

      const newDeck: Deck = {
        id: generateId(),
        name: trimmed,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        decks: [...prev.decks, newDeck],
      }));
      return { ok: true };
    },
    [state.decks]
  );

  const renameDeck = useCallback(
    (deckId: string, newName: string): ActionResult => {
      const trimmed = newName.trim();
      if (trimmed === '') {
        return { ok: false, error: 'نام مجموعه نمی‌تواند خالی باشد.' };
      }
      const duplicate = state.decks.some(
        (d) => d.id !== deckId && d.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: 'مجموعه دیگری با این نام وجود دارد.' };
      }

      setState((prev) => ({
        ...prev,
        decks: prev.decks.map((d) =>
          d.id === deckId ? { ...d, name: trimmed } : d
        ),
        activeSession:
          prev.activeSession !== null && prev.activeSession.deckId === deckId
            ? { ...prev.activeSession, deckName: trimmed }
            : prev.activeSession,
      }));
      return { ok: true };
    },
    [state.decks]
  );

  const deleteDeck = useCallback((deckId: string) => {
    setState((prev) => {
      const removingSession =
        prev.activeSession !== null && prev.activeSession.deckId === deckId;
      if (removingSession) {
        setUndoStack([]);
        setRedoStack([]);
      }
      return {
        ...prev,
        decks: prev.decks.filter((d) => d.id !== deckId),
        cards: prev.cards.filter((c) => c.deckId !== deckId),
        clozeNotes: prev.clozeNotes.filter((n) => n.deckId !== deckId),
        activeSession: removingSession ? null : prev.activeSession,
      };
    });
  }, []);

  const createCard = useCallback(
    (deckId: string, question: string, answer: string): ActionResult => {
      const q = question.trim();
      const a = answer.trim();
      if (q === '' || a === '') {
        return { ok: false, error: 'سوال و پاسخ کارت نباید خالی باشند.' };
      }
      const now = Date.now();
      const newCard: Flashcard = {
        id: generateId(),
        deckId,
        question: q,
        answer: a,
        box: 1,
        nextReviewAt: now,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        cards: [...prev.cards, newCard],
      }));
      return { ok: true };
    },
    []
  );

  const updateCard = useCallback(
    (cardId: string, question: string, answer: string): ActionResult => {
      const q = question.trim();
      const a = answer.trim();
      if (q === '' || a === '') {
        return { ok: false, error: 'سوال و پاسخ کارت نباید خالی باشند.' };
      }
      setState((prev) => ({
        ...prev,
        cards: prev.cards.map((c) =>
          c.id === cardId ? { ...c, question: q, answer: a } : c
        ),
      }));
      return { ok: true };
    },
    []
  );

  const deleteCard = useCallback((cardId: string) => {
    setState((prev) => {
      const nextCards = prev.cards.filter((c) => c.id !== cardId);
      let nextSession = prev.activeSession;

      if (nextSession !== null) {
        const idx = nextSession.cardIds.indexOf(cardId);
        if (idx >= nextSession.currentIndex) {
          const filteredIds = nextSession.cardIds.filter((id) => id !== cardId);
          if (
            filteredIds.length === 0 ||
            nextSession.currentIndex >= filteredIds.length
          ) {
            nextSession = null;
            setUndoStack([]);
            setRedoStack([]);
          } else {
            nextSession = { ...nextSession, cardIds: filteredIds };
          }
        }
      }

      return {
        ...prev,
        cards: nextCards,
        activeSession: nextSession,
      };
    });
  }, []);

  const createClozeNote = useCallback(
    (deckId: string, rawText: string): ActionResult => {
      const parsed = parseClozeText(rawText);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      const now = Date.now();
      const noteId = generateId();
      const newNote: ClozeNote = {
        id: noteId,
        deckId,
        rawText,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        clozeNotes: [...prev.clozeNotes, newNote],
        cards: syncClozeCards(
          noteId,
          deckId,
          parsed.blanks,
          prev.cards,
          now,
          generateId
        ),
      }));
      return { ok: true };
    },
    []
  );

  const updateClozeNote = useCallback(
    (noteId: string, rawText: string): ActionResult => {
      const parsed = parseClozeText(rawText);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      const now = Date.now();

      setState((prev) => {
        const existingNote = prev.clozeNotes.find((n) => n.id === noteId);
        if (existingNote === undefined) {
          return prev;
        }
        return {
          ...prev,
          clozeNotes: prev.clozeNotes.map((n) =>
            n.id === noteId ? { ...n, rawText } : n
          ),
          cards: syncClozeCards(
            noteId,
            existingNote.deckId,
            parsed.blanks,
            prev.cards,
            now,
            generateId
          ),
        };
      });
      return { ok: true };
    },
    []
  );

  const deleteClozeNote = useCallback((noteId: string) => {
    setState((prev) => ({
      ...prev,
      clozeNotes: prev.clozeNotes.filter((n) => n.id !== noteId),
      cards: prev.cards.filter(
        (c) => c.clozeMeta === undefined || c.clozeMeta.noteId !== noteId
      ),
    }));
  }, []);

  const startStudySession = useCallback(
    (deckId: string, isTimed: boolean): ActionResult => {
      if (state.activeSession !== null) {
        return {
          ok: false,
          error:
            'یک جلسه نیمه‌تمام فعال دارید. ابتدا آن را ادامه دهید یا پایان دهید.',
        };
      }
      const deck = state.decks.find((d) => d.id === deckId);
      if (deck === undefined) {
        return { ok: false, error: 'مجموعه موردنظر یافت نشد.' };
      }
      const now = Date.now();
      const dueCards = getDueCardsForDeck(state.cards, deckId, now);
      if (dueCards.length === 0) {
        return {
          ok: false,
          error: 'در حال حاضر کارت سررسیدشده‌ای برای این مجموعه وجود ندارد.',
        };
      }

      const newSession: StudySession = {
        id: generateId(),
        deckId: deck.id,
        deckName: deck.name,
        isTimed,
        cardIds: dueCards.map((c) => c.id),
        currentIndex: 0,
        answers: [],
        startedAt: now,
        endedAt: null,
        status: 'active',
      };

      setCompletedSessionSummary(null);
      setUndoStack([]);
      setRedoStack([]);
      setState((prev) => ({
        ...prev,
        activeSession: newSession,
      }));
      return { ok: true };
    },
    [state.activeSession, state.cards, state.decks]
  );

  const answerCurrentCard = useCallback(
    (isCorrect: boolean, timedOut: boolean) => {
      const now = Date.now();
      let completedToShow: StudySession | null = null;
      let createdUndoEntry: UndoRedoEntry | null = null;
      let didComplete = false;

      setState((prev) => {
        const session = prev.activeSession;
        if (session === null || session.status !== 'active') {
          return prev;
        }
        const currentCardId = session.cardIds[session.currentIndex];
        if (currentCardId === undefined) {
          return prev;
        }
        const targetCard = prev.cards.find((c) => c.id === currentCardId);
        if (targetCard === undefined) {
          return prev;
        }

        const updatedCard = applyLeitnerReview(
          targetCard,
          isCorrect,
          now,
          prev.settings.useMinutesForIntervals
        );

        const answerRecord: SessionAnswerRecord = {
          cardId: targetCard.id,
          isCorrect,
          timedOut,
          previousBox: targetCard.box,
          previousNextReviewAt: targetCard.nextReviewAt,
          newBox: updatedCard.box,
          newNextReviewAt: updatedCard.nextReviewAt,
          answeredAt: now,
        };

        const nextCards = prev.cards.map((c) =>
          c.id === updatedCard.id ? updatedCard : c
        );
        const nextIndex = session.currentIndex + 1;
        const nextAnswers = [...session.answers, answerRecord];
        const isFinished = nextIndex >= session.cardIds.length;

        if (isFinished) {
          didComplete = true;
          completedToShow = {
            ...session,
            currentIndex: nextIndex,
            answers: nextAnswers,
            endedAt: now,
            status: 'completed',
          };
          return {
            ...prev,
            cards: nextCards,
            activeSession: null,
          };
        }

        if (!session.isTimed) {
          createdUndoEntry = { answerRecord };
        }

        return {
          ...prev,
          cards: nextCards,
          activeSession: {
            ...session,
            currentIndex: nextIndex,
            answers: nextAnswers,
          },
        };
      });

      if (didComplete && completedToShow !== null) {
        setCompletedSessionSummary(completedToShow);
        setUndoStack([]);
        setRedoStack([]);
      } else if (createdUndoEntry !== null) {
        const entry = createdUndoEntry;
        setUndoStack((prev) => [...prev, entry]);
        setRedoStack([]);
      }
    },
    []
  );

  const endStudySessionEarly = useCallback(() => {
    const now = Date.now();
    let summary: StudySession | null = null;
    setState((prev) => {
      if (prev.activeSession === null) {
        return prev;
      }
      summary = {
        ...prev.activeSession,
        endedAt: now,
        status: 'completed',
      };
      return {
        ...prev,
        activeSession: null,
      };
    });
    if (summary !== null) {
      setCompletedSessionSummary(summary);
    }
    setUndoStack([]);
    setRedoStack([]);
  }, []);

  const discardActiveSession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeSession: null,
    }));
    setUndoStack([]);
    setRedoStack([]);
  }, []);

  const undoLastAnswer = useCallback(() => {
    if (state.activeSession === null || state.activeSession.isTimed) {
      return;
    }
    const lastEntry = undoStack[undoStack.length - 1];
    if (lastEntry === undefined) {
      return;
    }

    const record = lastEntry.answerRecord;
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, lastEntry]);

    setState((prev) => {
      if (prev.activeSession === null || prev.activeSession.isTimed) {
        return prev;
      }
      return {
        ...prev,
        cards: prev.cards.map((c) =>
          c.id === record.cardId
            ? {
                ...c,
                box: record.previousBox,
                nextReviewAt: record.previousNextReviewAt,
              }
            : c
        ),
        activeSession: {
          ...prev.activeSession,
          currentIndex: Math.max(0, prev.activeSession.currentIndex - 1),
          answers: prev.activeSession.answers.slice(0, -1),
        },
      };
    });
  }, [state.activeSession, undoStack]);

  const redoLastAnswer = useCallback(() => {
    if (state.activeSession === null || state.activeSession.isTimed) {
      return;
    }
    const lastRedo = redoStack[redoStack.length - 1];
    if (lastRedo === undefined) {
      return;
    }

    const record = lastRedo.answerRecord;
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, lastRedo]);

    setState((prev) => {
      if (prev.activeSession === null || prev.activeSession.isTimed) {
        return prev;
      }
      return {
        ...prev,
        cards: prev.cards.map((c) =>
          c.id === record.cardId
            ? {
                ...c,
                box: record.newBox,
                nextReviewAt: record.newNextReviewAt,
              }
            : c
        ),
        activeSession: {
          ...prev.activeSession,
          currentIndex: prev.activeSession.currentIndex + 1,
          answers: [...prev.activeSession.answers, record],
        },
      };
    });
  }, [redoStack, state.activeSession]);

  const updateSettings = useCallback((partial: Partial<Settings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const importPayload = useCallback((payload: ExportPayload) => {
    setUndoStack([]);
    setRedoStack([]);
    setCompletedSessionSummary(null);
    setState((prev) => ({
      ...prev,
      decks: payload.decks,
      cards: payload.cards,
      clozeNotes: payload.clozeNotes,
      activeSession: null,
    }));
  }, []);

  const resetAllData = useCallback(() => {
    setUndoStack([]);
    setRedoStack([]);
    setCompletedSessionSummary(null);
    setState(createDefaultAppState());
  }, []);

  return (
    <AppStoreContext.Provider
      value={{
        state,
        storageWarning,
        dismissStorageWarning,
        completedSessionSummary,
        clearCompletedSummary,
        undoCount: undoStack.length,
        redoCount: redoStack.length,
        createDeck,
        renameDeck,
        deleteDeck,
        createCard,
        updateCard,
        deleteCard,
        createClozeNote,
        updateClozeNote,
        deleteClozeNote,
        startStudySession,
        answerCurrentCard,
        endStudySessionEarly,
        discardActiveSession,
        undoLastAnswer,
        redoLastAnswer,
        updateSettings,
        importPayload,
        resetAllData,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (ctx === null) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
