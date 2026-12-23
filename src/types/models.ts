export type BoxNumber = 1 | 2 | 3 | 4 | 5;

export interface Deck {
  id: string;
  name: string;
  createdAt: number;
}

export interface ClozeMeta {
  noteId: string;
  blankKey: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  box: BoxNumber;
  nextReviewAt: number;
  createdAt: number;
  clozeMeta?: ClozeMeta;
}

export interface ClozeNote {
  id: string;
  deckId: string;
  rawText: string;
  createdAt: number;
}

export interface Settings {
  useMinutesForIntervals: boolean;
  defaultTimedMode: boolean;
}

export interface SessionAnswerRecord {
  cardId: string;
  isCorrect: boolean;
  timedOut: boolean;
  previousBox: BoxNumber;
  previousNextReviewAt: number;
  newBox: BoxNumber;
  newNextReviewAt: number;
  answeredAt: number;
}

export interface StudySession {
  id: string;
  deckId: string;
  deckName: string;
  isTimed: boolean;
  cardIds: string[];
  currentIndex: number;
  answers: SessionAnswerRecord[];
  startedAt: number;
  endedAt: number | null;
  status: 'active' | 'completed';
}

export interface AppState {
  decks: Deck[];
  cards: Flashcard[];
  clozeNotes: ClozeNote[];
  activeSession: StudySession | null;
  settings: Settings;
}

export interface ExportPayload {
  version: 1;
  exportedAt: string;
  decks: Deck[];
  cards: Flashcard[];
  clozeNotes: ClozeNote[];
}

export type ReviewFilter = 'all' | 'due' | 'not_due';

export interface UndoRedoEntry {
  answerRecord: SessionAnswerRecord;
}

export interface SessionStats {
  totalCards: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  timedOutCount: number;
  boxChangedCount: number;
  successRate: number;
  durationMs: number;
}
