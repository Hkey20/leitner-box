import type { Flashcard } from '../types/models';

export interface ClozeBlank {
  blankText: string;
  blankKey: string;
  questionText: string;
  index: number;
}

export type ClozeParseResult =
  | { ok: true; blanks: ClozeBlank[] }
  | { ok: false; error: string };

interface TextSegment {
  kind: 'plain' | 'blank';
  text: string;
}

export function parseClozeText(rawText: string): ClozeParseResult {
  if (rawText.trim() === '') {
    return { ok: false, error: 'متن کارت جای‌خالی نمی‌تواند خالی باشد.' };
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  let inBlank = false;
  let currentPlainStart = 0;
  let currentBlankStart = 0;

  while (cursor < rawText.length) {
    const twoChars = rawText.slice(cursor, cursor + 2);

    if (twoChars === '[[') {
      if (inBlank) {
        return {
          ok: false,
          error: 'استفاده تودرتو از [[ داخل یک جای‌خالی باز مجاز نیست.',
        };
      }
      if (cursor > currentPlainStart) {
        segments.push({
          kind: 'plain',
          text: rawText.slice(currentPlainStart, cursor),
        });
      }
      inBlank = true;
      cursor += 2;
      currentBlankStart = cursor;
      continue;
    }

    if (twoChars === ']]') {
      if (!inBlank) {
        return {
          ok: false,
          error: 'علامت ]] بدون علامت [[ متناظر وجود دارد.',
        };
      }
      const blankContent = rawText.slice(currentBlankStart, cursor);
      if (blankContent.trim() === '') {
        return {
          ok: false,
          error: 'متن داخل جای‌خالی [[ ]] نمی‌تواند خالی باشد.',
        };
      }
      segments.push({
        kind: 'blank',
        text: blankContent.trim(),
      });
      inBlank = false;
      cursor += 2;
      currentPlainStart = cursor;
      continue;
    }

    cursor += 1;
  }

  if (inBlank) {
    return {
      ok: false,
      error: 'یک جای‌خالی با [[ باز شده اما با ]] بسته نشده است.',
    };
  }

  if (currentPlainStart < rawText.length) {
    segments.push({
      kind: 'plain',
      text: rawText.slice(currentPlainStart),
    });
  }

  const blankSegmentIndices: number[] = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (seg !== undefined && seg.kind === 'blank') {
      blankSegmentIndices.push(i);
    }
  }

  if (blankSegmentIndices.length === 0) {
    return {
      ok: false,
      error: 'حداقل یک جای‌خالی با قالب [[کلمه]] در متن قرار دهید.',
    };
  }

  const occurrenceMap = new Map<string, number>();
  const blanks: ClozeBlank[] = [];

  for (let bIdx = 0; bIdx < blankSegmentIndices.length; bIdx += 1) {
    const targetSegIdx = blankSegmentIndices[bIdx];
    if (targetSegIdx === undefined) {
      continue;
    }
    const targetSeg = segments[targetSegIdx];
    if (targetSeg === undefined) {
      continue;
    }

    const prevCount = occurrenceMap.get(targetSeg.text) ?? 0;
    const nextCount = prevCount + 1;
    occurrenceMap.set(targetSeg.text, nextCount);
    const blankKey = `${targetSeg.text}#${nextCount}`;

    const questionParts: string[] = [];
    for (let sIdx = 0; sIdx < segments.length; sIdx += 1) {
      const seg = segments[sIdx];
      if (seg === undefined) {
        continue;
      }
      if (sIdx === targetSegIdx) {
        questionParts.push('[...]');
      } else {
        questionParts.push(seg.text);
      }
    }

    blanks.push({
      blankText: targetSeg.text,
      blankKey,
      questionText: questionParts.join('').trim(),
      index: bIdx,
    });
  }

  return { ok: true, blanks };
}

export function syncClozeCards(
  noteId: string,
  deckId: string,
  blanks: readonly ClozeBlank[],
  allCards: readonly Flashcard[],
  now: number,
  generateId: () => string
): Flashcard[] {
  const existingNoteCardsByKey = new Map<string, Flashcard>();
  const unrelatedCards: Flashcard[] = [];

  for (const card of allCards) {
    if (card.clozeMeta !== undefined && card.clozeMeta.noteId === noteId) {
      existingNoteCardsByKey.set(card.clozeMeta.blankKey, card);
    } else {
      unrelatedCards.push(card);
    }
  }

  const syncedNoteCards: Flashcard[] = [];
  for (const blank of blanks) {
    const preserved = existingNoteCardsByKey.get(blank.blankKey);
    if (preserved !== undefined) {
      syncedNoteCards.push({
        ...preserved,
        question: blank.questionText,
        answer: blank.blankText,
      });
    } else {
      syncedNoteCards.push({
        id: generateId(),
        deckId,
        question: blank.questionText,
        answer: blank.blankText,
        box: 1,
        nextReviewAt: now,
        createdAt: now,
        clozeMeta: {
          noteId,
          blankKey: blank.blankKey,
        },
      });
    }
  }

  return [...unrelatedCards, ...syncedNoteCards];
}
