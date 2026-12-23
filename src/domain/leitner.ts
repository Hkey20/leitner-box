import type {
  BoxNumber,
  Flashcard,
  SessionStats,
  StudySession,
} from '../types/models';

export const MINUTE_MS = 60 * 1000;
export const DAY_MS = 24 * 60 * MINUTE_MS;
export const TIMED_CARD_DURATION_MS = 15 * 1000;
export const TIMED_WARNING_THRESHOLD_MS = 5 * 1000;

export const BOX_INTERVAL_UNITS: Record<BoxNumber, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

export function getNextBox(currentBox: BoxNumber, isCorrect: boolean): BoxNumber {
  if (!isCorrect) {
    return 1;
  }
  switch (currentBox) {
    case 1:
      return 2;
    case 2:
      return 3;
    case 3:
      return 4;
    case 4:
      return 5;
    case 5:
      return 5;
  }
}

export function getIntervalMs(box: BoxNumber, useMinutesForIntervals: boolean): number {
  const units = BOX_INTERVAL_UNITS[box];
  return units * (useMinutesForIntervals ? MINUTE_MS : DAY_MS);
}

export function calculateNextReviewAt(
  newBox: BoxNumber,
  now: number,
  useMinutesForIntervals: boolean
): number {
  return now + getIntervalMs(newBox, useMinutesForIntervals);
}

export function applyLeitnerReview(
  card: Flashcard,
  isCorrect: boolean,
  now: number,
  useMinutesForIntervals: boolean
): Flashcard {
  const newBox = getNextBox(card.box, isCorrect);
  const nextReviewAt = calculateNextReviewAt(newBox, now, useMinutesForIntervals);
  return {
    ...card,
    box: newBox,
    nextReviewAt,
  };
}

export function isCardDue(card: Flashcard, now: number): boolean {
  return card.nextReviewAt <= now;
}

export function getDueCardsForDeck(
  cards: readonly Flashcard[],
  deckId: string,
  now: number
): Flashcard[] {
  return cards
    .filter((card) => card.deckId === deckId && isCardDue(card, now))
    .sort((a, b) => {
      if (a.nextReviewAt !== b.nextReviewAt) {
        return a.nextReviewAt - b.nextReviewAt;
      }
      return a.createdAt - b.createdAt;
    });
}

export function getNearestNextReviewAt(
  cards: readonly Flashcard[],
  deckId: string,
  now: number
): number | null {
  let nearest: number | null = null;
  for (const card of cards) {
    if (card.deckId !== deckId) {
      continue;
    }
    if (card.nextReviewAt > now) {
      if (nearest === null || card.nextReviewAt < nearest) {
        nearest = card.nextReviewAt;
      }
    }
  }
  return nearest;
}

export function computeSessionStats(session: StudySession, now: number): SessionStats {
  const answeredCount = session.answers.length;
  let correctCount = 0;
  let wrongCount = 0;
  let timedOutCount = 0;
  let boxChangedCount = 0;

  for (const answer of session.answers) {
    if (answer.isCorrect) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
    if (answer.timedOut) {
      timedOutCount += 1;
    }
    if (answer.previousBox !== answer.newBox) {
      boxChangedCount += 1;
    }
  }

  const endTime = session.endedAt ?? now;
  const durationMs = Math.max(0, endTime - session.startedAt);
  const successRate =
    answeredCount === 0 ? 0 : Math.round((correctCount / answeredCount) * 100);

  return {
    totalCards: session.cardIds.length,
    answeredCount,
    correctCount,
    wrongCount,
    timedOutCount,
    boxChangedCount,
    successRate,
    durationMs,
  };
}
