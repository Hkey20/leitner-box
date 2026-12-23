import type { Flashcard, ReviewFilter } from '../types/models';
import { isCardDue } from './leitner';

export function filterAndSearchCards(
  cards: readonly Flashcard[],
  searchQuery: string,
  reviewFilter: ReviewFilter,
  now: number
): Flashcard[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return cards.filter((card) => {
    const due = isCardDue(card, now);
    if (reviewFilter === 'due' && !due) {
      return false;
    }
    if (reviewFilter === 'not_due' && due) {
      return false;
    }

    if (normalizedQuery === '') {
      return true;
    }

    const questionMatch = card.question.toLowerCase().includes(normalizedQuery);
    const answerMatch = card.answer.toLowerCase().includes(normalizedQuery);
    return questionMatch || answerMatch;
  });
}
