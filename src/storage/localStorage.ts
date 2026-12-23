import type { AppState } from '../types/models';
import {
  createDefaultAppState,
  recoverAppStateFromUnknown,
  safeJsonParse,
} from './validators';

export const STORAGE_KEY = 'leitner_box_app_v1';

export interface LoadStorageResult {
  state: AppState;
  warning: string | null;
}

export function loadAppState(): LoadStorageResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.trim() === '') {
      return { state: createDefaultAppState(), warning: null };
    }

    const parsed = safeJsonParse(raw);
    if (!parsed.ok) {
      return {
        state: createDefaultAppState(),
        warning:
          'داده‌های ذخیره‌شده در مرورگر نامعتبر بودند و برنامه با وضعیت امن خالی راه‌اندازی شد.',
      };
    }

    const recovered = recoverAppStateFromUnknown(parsed.value);
    return {
      state: recovered.state,
      warning: recovered.hadCorruption
        ? 'بخشی از داده‌های ذخیره‌شده ناقص بود و موارد نامعتبر بدون خطا نادیده گرفته شدند.'
        : null,
    };
  } catch {
    return {
      state: createDefaultAppState(),
      warning: 'امکان خواندن حافظه مرورگر وجود نداشت؛ وضعیت پیش‌فرض بارگذاری شد.',
    };
  }
}

export function saveAppState(state: AppState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
