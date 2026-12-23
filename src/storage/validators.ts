import type {
  AppState,
  BoxNumber,
  ClozeMeta,
  ClozeNote,
  Deck,
  ExportPayload,
  Flashcard,
  SessionAnswerRecord,
  Settings,
  StudySession,
} from '../types/models';

export function safeJsonParse(
  raw: string
): { ok: true; value: unknown } | { ok: false } {
  try {
    const value: unknown = JSON.parse(raw);
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

export function isBoxNumber(value: unknown): value is BoxNumber {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function parseDeck(value: unknown): Deck | null {
  if (!isPlainObject(value)) {
    return null;
  }
  const id = value['id'];
  const name = value['name'];
  const createdAt = value['createdAt'];

  if (!isNonEmptyString(id) || !isNonEmptyString(name)) {
    return null;
  }

  return {
    id,
    name: name.trim(),
    createdAt: isFiniteNumber(createdAt) ? createdAt : Date.now(),
  };
}

function parseClozeMeta(value: unknown): ClozeMeta | undefined {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const noteId = value['noteId'];
  const blankKey = value['blankKey'];
  if (!isNonEmptyString(noteId) || !isNonEmptyString(blankKey)) {
    return undefined;
  }
  return { noteId, blankKey };
}

export function parseFlashcard(
  value: unknown,
  validDeckIds: ReadonlySet<string>
): Flashcard | null {
  if (!isPlainObject(value)) {
    return null;
  }
  const id = value['id'];
  const deckId = value['deckId'];
  const question = value['question'];
  const answer = value['answer'];
  const box = value['box'];
  const nextReviewAt = value['nextReviewAt'];
  const createdAt = value['createdAt'];

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(deckId) ||
    !validDeckIds.has(deckId) ||
    !isNonEmptyString(question) ||
    !isNonEmptyString(answer) ||
    !isBoxNumber(box) ||
    !isFiniteNumber(nextReviewAt)
  ) {
    return null;
  }

  const clozeMeta = parseClozeMeta(value['clozeMeta']);
  const baseCard: Flashcard = {
    id,
    deckId,
    question: question.trim(),
    answer: answer.trim(),
    box,
    nextReviewAt,
    createdAt: isFiniteNumber(createdAt) ? createdAt : Date.now(),
  };

  if (clozeMeta !== undefined) {
    return { ...baseCard, clozeMeta };
  }
  return baseCard;
}

export function parseClozeNote(
  value: unknown,
  validDeckIds: ReadonlySet<string>
): ClozeNote | null {
  if (!isPlainObject(value)) {
    return null;
  }
  const id = value['id'];
  const deckId = value['deckId'];
  const rawText = value['rawText'];
  const createdAt = value['createdAt'];

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(deckId) ||
    !validDeckIds.has(deckId) ||
    !isNonEmptyString(rawText)
  ) {
    return null;
  }

  return {
    id,
    deckId,
    rawText,
    createdAt: isFiniteNumber(createdAt) ? createdAt : Date.now(),
  };
}

export function parseSettings(value: unknown): Settings {
  if (!isPlainObject(value)) {
    return { useMinutesForIntervals: false, defaultTimedMode: false };
  }
  return {
    useMinutesForIntervals: value['useMinutesForIntervals'] === true,
    defaultTimedMode: value['defaultTimedMode'] === true,
  };
}

function parseSessionAnswerRecord(value: unknown): SessionAnswerRecord | null {
  if (!isPlainObject(value)) {
    return null;
  }
  const cardId = value['cardId'];
  const isCorrect = value['isCorrect'];
  const timedOut = value['timedOut'];
  const previousBox = value['previousBox'];
  const previousNextReviewAt = value['previousNextReviewAt'];
  const newBox = value['newBox'];
  const newNextReviewAt = value['newNextReviewAt'];
  const answeredAt = value['answeredAt'];

  if (
    !isNonEmptyString(cardId) ||
    typeof isCorrect !== 'boolean' ||
    typeof timedOut !== 'boolean' ||
    !isBoxNumber(previousBox) ||
    !isFiniteNumber(previousNextReviewAt) ||
    !isBoxNumber(newBox) ||
    !isFiniteNumber(newNextReviewAt) ||
    !isFiniteNumber(answeredAt)
  ) {
    return null;
  }

  return {
    cardId,
    isCorrect,
    timedOut,
    previousBox,
    previousNextReviewAt,
    newBox,
    newNextReviewAt,
    answeredAt,
  };
}

export function parseActiveSession(
  value: unknown,
  validDeckIds: ReadonlySet<string>,
  validCardIds: ReadonlySet<string>
): StudySession | null {
  if (!isPlainObject(value)) {
    return null;
  }
  const id = value['id'];
  const deckId = value['deckId'];
  const deckName = value['deckName'];
  const isTimed = value['isTimed'];
  const cardIdsRaw = value['cardIds'];
  const currentIndex = value['currentIndex'];
  const answersRaw = value['answers'];
  const startedAt = value['startedAt'];
  const status = value['status'];

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(deckId) ||
    !validDeckIds.has(deckId) ||
    !isNonEmptyString(deckName) ||
    typeof isTimed !== 'boolean' ||
    !Array.isArray(cardIdsRaw) ||
    !isFiniteNumber(currentIndex) ||
    currentIndex < 0 ||
    !Array.isArray(answersRaw) ||
    !isFiniteNumber(startedAt) ||
    status !== 'active'
  ) {
    return null;
  }

  const cardIds: string[] = [];
  for (const item of cardIdsRaw) {
    if (isNonEmptyString(item) && validCardIds.has(item)) {
      cardIds.push(item);
    }
  }

  const answers: SessionAnswerRecord[] = [];
  for (const item of answersRaw) {
    const parsed = parseSessionAnswerRecord(item);
    if (parsed !== null) {
      answers.push(parsed);
    }
  }

  if (cardIds.length === 0 || currentIndex >= cardIds.length) {
    return null;
  }

  return {
    id,
    deckId,
    deckName,
    isTimed,
    cardIds,
    currentIndex: Math.floor(currentIndex),
    answers,
    startedAt,
    endedAt: null,
    status: 'active',
  };
}

export function createDefaultAppState(): AppState {
  return {
    decks: [],
    cards: [],
    clozeNotes: [],
    activeSession: null,
    settings: {
      useMinutesForIntervals: false,
      defaultTimedMode: false,
    },
  };
}

export interface StateRecoveryResult {
  state: AppState;
  hadCorruption: boolean;
}

export function recoverAppStateFromUnknown(rawValue: unknown): StateRecoveryResult {
  if (!isPlainObject(rawValue)) {
    return { state: createDefaultAppState(), hadCorruption: true };
  }

  let hadCorruption = false;

  const decksRaw = rawValue['decks'];
  const decks: Deck[] = [];
  const seenDeckIds = new Set<string>();
  const seenDeckNames = new Set<string>();

  if (Array.isArray(decksRaw)) {
    for (const item of decksRaw) {
      const parsed = parseDeck(item);
      if (parsed === null) {
        hadCorruption = true;
        continue;
      }
      const lowerName = parsed.name.toLowerCase();
      if (seenDeckIds.has(parsed.id) || seenDeckNames.has(lowerName)) {
        hadCorruption = true;
        continue;
      }
      seenDeckIds.add(parsed.id);
      seenDeckNames.add(lowerName);
      decks.push(parsed);
    }
  } else if (decksRaw !== undefined) {
    hadCorruption = true;
  }

  const cardsRaw = rawValue['cards'];
  const cards: Flashcard[] = [];
  const seenCardIds = new Set<string>();

  if (Array.isArray(cardsRaw)) {
    for (const item of cardsRaw) {
      const parsed = parseFlashcard(item, seenDeckIds);
      if (parsed === null || seenCardIds.has(parsed.id)) {
        hadCorruption = true;
        continue;
      }
      seenCardIds.add(parsed.id);
      cards.push(parsed);
    }
  } else if (cardsRaw !== undefined) {
    hadCorruption = true;
  }

  const clozeRaw = rawValue['clozeNotes'];
  const clozeNotes: ClozeNote[] = [];
  const seenNoteIds = new Set<string>();

  if (Array.isArray(clozeRaw)) {
    for (const item of clozeRaw) {
      const parsed = parseClozeNote(item, seenDeckIds);
      if (parsed === null || seenNoteIds.has(parsed.id)) {
        hadCorruption = true;
        continue;
      }
      seenNoteIds.add(parsed.id);
      clozeNotes.push(parsed);
    }
  } else if (clozeRaw !== undefined) {
    hadCorruption = true;
  }

  const settings = parseSettings(rawValue['settings']);
  let activeSession: StudySession | null = null;
  const sessionRaw = rawValue['activeSession'];
  if (sessionRaw !== null && sessionRaw !== undefined) {
    activeSession = parseActiveSession(sessionRaw, seenDeckIds, seenCardIds);
    if (activeSession === null) {
      hadCorruption = true;
    }
  }

  return {
    state: {
      decks,
      cards,
      clozeNotes,
      activeSession,
      settings,
    },
    hadCorruption,
  };
}

export function validateStrictImportPayload(
  rawValue: unknown
): { ok: true; payload: ExportPayload } | { ok: false; error: string } {
  if (!isPlainObject(rawValue)) {
    return { ok: false, error: 'ساختار فایل JSON نامعتبر است (باید یک آبجکت باشد).' };
  }

  const decksRaw = rawValue['decks'];
  const cardsRaw = rawValue['cards'];

  if (!Array.isArray(decksRaw) || !Array.isArray(cardsRaw)) {
    return {
      ok: false,
      error: 'فایل JSON باید شامل آرایه‌های معتبر decks و cards باشد.',
    };
  }

  const decks: Deck[] = [];
  const deckIds = new Set<string>();
  const deckNames = new Set<string>();

  for (const item of decksRaw) {
    const parsed = parseDeck(item);
    if (parsed === null) {
      return { ok: false, error: 'یکی از مجموعه‌ها در فایل JSON ساختار نامعتبر دارد.' };
    }
    const lowerName = parsed.name.toLowerCase();
    if (deckIds.has(parsed.id) || deckNames.has(lowerName)) {
      return { ok: false, error: 'شناسه یا نام مجموعه تکراری در فایل JSON وجود دارد.' };
    }
    deckIds.add(parsed.id);
    deckNames.add(lowerName);
    decks.push(parsed);
  }

  const cards: Flashcard[] = [];
  const cardIds = new Set<string>();

  for (const item of cardsRaw) {
    const parsed = parseFlashcard(item, deckIds);
    if (parsed === null) {
      return {
        ok: false,
        error: 'یکی از کارت‌ها در فایل JSON ناقص است یا به مجموعه نامعتبر اشاره دارد.',
      };
    }
    if (cardIds.has(parsed.id)) {
      return { ok: false, error: 'شناسه کارت تکراری در فایل JSON وجود دارد.' };
    }
    cardIds.add(parsed.id);
    cards.push(parsed);
  }

  const clozeNotes: ClozeNote[] = [];
  const clozeRaw = rawValue['clozeNotes'];
  if (clozeRaw !== undefined) {
    if (!Array.isArray(clozeRaw)) {
      return { ok: false, error: 'فیلد clozeNotes در فایل JSON نامعتبر است.' };
    }
    const noteIds = new Set<string>();
    for (const item of clozeRaw) {
      const parsed = parseClozeNote(item, deckIds);
      if (parsed === null || noteIds.has(parsed.id)) {
        return { ok: false, error: 'یکی از یادداشت‌های جای‌خالی در فایل نامعتبر است.' };
      }
      noteIds.add(parsed.id);
      clozeNotes.push(parsed);
    }
  }

  return {
    ok: true,
    payload: {
      version: 1,
      exportedAt:
        typeof rawValue['exportedAt'] === 'string'
          ? rawValue['exportedAt']
          : new Date().toISOString(),
      decks,
      cards,
      clozeNotes,
    },
  };
}
