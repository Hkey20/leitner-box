import type { AppState, ExportPayload } from '../types/models';
import { safeJsonParse, validateStrictImportPayload } from './validators';

export function buildExportJson(state: AppState): string {
  const payload: ExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    decks: state.decks,
    cards: state.cards,
    clozeNotes: state.clozeNotes,
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadJsonFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function parseImportJsonText(
  rawText: string
): { ok: true; payload: ExportPayload } | { ok: false; error: string } {
  const parsed = safeJsonParse(rawText);
  if (!parsed.ok) {
    return { ok: false, error: 'فایل انتخاب‌شده JSON معتبر نیست.' };
  }
  return validateStrictImportPayload(parsed.value);
}
