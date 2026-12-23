import { describe, expect, it } from 'vitest';
import {
  applyLeitnerReview,
  BOX_INTERVAL_UNITS,
  DAY_MS,
  getNextBox,
  MINUTE_MS,
} from './leitner';
import { parseClozeText, syncClozeCards } from './cloze';
import { isWrittenAnswerCorrect } from './writtenTest';
import type { BoxNumber, Flashcard } from '../types/models';

describe('Leitner box transition table', () => {
  const table: Array<{
    box: BoxNumber;
    correct: boolean;
    expectedBox: BoxNumber;
    expectedUnits: number;
  }> = [
    { box: 1, correct: true, expectedBox: 2, expectedUnits: 2 },
    { box: 1, correct: false, expectedBox: 1, expectedUnits: 1 },
    { box: 2, correct: true, expectedBox: 3, expectedUnits: 4 },
    { box: 2, correct: false, expectedBox: 1, expectedUnits: 1 },
    { box: 3, correct: true, expectedBox: 4, expectedUnits: 8 },
    { box: 3, correct: false, expectedBox: 1, expectedUnits: 1 },
    { box: 4, correct: true, expectedBox: 5, expectedUnits: 16 },
    { box: 4, correct: false, expectedBox: 1, expectedUnits: 1 },
    { box: 5, correct: true, expectedBox: 5, expectedUnits: 16 },
    { box: 5, correct: false, expectedBox: 1, expectedUnits: 1 },
  ];

  it('matches all 10 transitions in days and minutes modes', () => {
    const now = 1_700_000_000_000;
    for (const row of table) {
      expect(getNextBox(row.box, row.correct)).toBe(row.expectedBox);
      expect(BOX_INTERVAL_UNITS[row.expectedBox]).toBe(row.expectedUnits);

      const card: Flashcard = {
        id: 'c1',
        deckId: 'd1',
        question: 'Q',
        answer: 'A',
        box: row.box,
        nextReviewAt: now,
        createdAt: now,
      };

      const dayUpdated = applyLeitnerReview(card, row.correct, now, false);
      expect(dayUpdated.box).toBe(row.expectedBox);
      expect(dayUpdated.nextReviewAt).toBe(now + row.expectedUnits * DAY_MS);

      const minUpdated = applyLeitnerReview(card, row.correct, now, true);
      expect(minUpdated.box).toBe(row.expectedBox);
      expect(minUpdated.nextReviewAt).toBe(now + row.expectedUnits * MINUTE_MS);
    }
  });
});

describe('Cloze parser and edit preservation', () => {
  it('rejects invalid cloze texts', () => {
    expect(parseClozeText('').ok).toBe(false);
    expect(parseClozeText('متن بدون جای خالی').ok).toBe(false);
    expect(parseClozeText('پایتخت ایران [[تهران است').ok).toBe(false);
    expect(parseClozeText('پایتخت ایران تهران]] است').ok).toBe(false);
    expect(parseClozeText('پایتخت ایران [[ ]] است').ok).toBe(false);
    expect(parseClozeText('[[بیرون [[داخل]]]]').ok).toBe(false);
  });

  it('preserves existing card boxes when editing cloze text', () => {
    const parsed1 = parseClozeText('پایتخت ایران [[تهران]] و زبانش [[فارسی]] است');
    expect(parsed1.ok).toBe(true);
    if (!parsed1.ok) return;

    let idCounter = 0;
    const genId = () => `id-${++idCounter}`;
    const t0 = 1000;
    const cards1 = syncClozeCards('n1', 'd1', parsed1.blanks, [], t0, genId);
    expect(cards1).toHaveLength(2);

    const promotedCards: Flashcard[] = cards1.map((c) =>
      c.answer === 'تهران' ? { ...c, box: 3, nextReviewAt: 99999 } : c
    );

    const parsed2 = parseClozeText('پایتخت ایران [[تهران]] و واحد پولش [[ریال]] است');
    expect(parsed2.ok).toBe(true);
    if (!parsed2.ok) return;

    const cards2 = syncClozeCards('n1', 'd1', parsed2.blanks, promotedCards, 2000, genId);
    expect(cards2).toHaveLength(2);

    const tehran = cards2.find((c) => c.answer === 'تهران');
    const rial = cards2.find((c) => c.answer === 'ریال');
    const farsi = cards2.find((c) => c.answer === 'فارسی');

    expect(tehran?.box).toBe(3);
    expect(tehran?.nextReviewAt).toBe(99999);
    expect(rial?.box).toBe(1);
    expect(rial?.nextReviewAt).toBe(2000);
    expect(farsi).toBeUndefined();
  });
});

describe('Written test comparison', () => {
  it('ignores leading and trailing spaces', () => {
    expect(isWrittenAnswerCorrect('  تهران  ', 'تهران')).toBe(true);
    expect(isWrittenAnswerCorrect('تهران', ' تهران ')).toBe(true);
    expect(isWrittenAnswerCorrect('اصفهان', 'تهران')).toBe(false);
  });
});
