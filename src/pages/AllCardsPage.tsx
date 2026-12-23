import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { EmptyState } from '../components/EmptyState';
import { isCardDue } from '../domain/leitner';
import { filterAndSearchCards } from '../domain/searchFilter';
import { useAppStore } from '../hooks/useAppStore';
import {
  buildExportJson,
  downloadJsonFile,
  parseImportJsonText,
} from '../storage/jsonTransfer';
import type { ReviewFilter } from '../types/models';
import { formatDateTimeFa } from './formatters';

export function AllCardsPage() {
  const { state, importPayload } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [transferMessage, setTransferMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const deckNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const deck of state.decks) {
      map.set(deck.id, deck.name);
    }
    return map;
  }, [state.decks]);

  const filteredCards = useMemo(
    () => filterAndSearchCards(state.cards, searchQuery, reviewFilter, Date.now()),
    [state.cards, searchQuery, reviewFilter]
  );

  const handleExport = () => {
    const json = buildExportJson(state);
    downloadJsonFile('leitner-backup.json', json);
    setTransferMessage({
      kind: 'success',
      text: 'فایل پشتیبان JSON با موفقیت آماده و دانلود شد.',
    });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file === undefined) {
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseImportJsonText(text);
      if (!parsed.ok) {
        setTransferMessage({ kind: 'error', text: parsed.error });
        return;
      }
      importPayload(parsed.payload);
      setTransferMessage({
        kind: 'success',
        text: `ورود اطلاعات انجام شد (${parsed.payload.decks.length} مجموعه و ${parsed.payload.cards.length} کارت).`,
      });
    } catch {
      setTransferMessage({
        kind: 'error',
        text: 'خواندن فایل انتخاب‌شده با خطا مواجه شد.',
      });
    }
  };

  const now = Date.now();

  return (
    <section className="stack-lg">
      <div className="page-header">
        <div>
          <h1>همه کارت‌ها</h1>
          <p className="muted">جست‌وجو، فیلتر وضعیت مرور و ورود/خروج JSON</p>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            خروجی JSON
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            ورود JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={handleImportFile}
          />
        </div>
      </div>

      {transferMessage !== null && (
        <div
          className={
            transferMessage.kind === 'success'
              ? 'alert alert-success banner-row'
              : 'alert alert-error banner-row'
          }
          role="status"
        >
          <span>{transferMessage.text}</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setTransferMessage(null)}
          >
            بستن
          </button>
        </div>
      )}

      <div className="surface-card filter-bar">
        <label className="field filter-search">
          <span>جست‌وجو در سوال یا پاسخ</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="عبارت مورد نظر را وارد کنید..."
          />
        </label>

        <label className="field">
          <span>وضعیت مرور</span>
          <select
            value={reviewFilter}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'all' || val === 'due' || val === 'not_due') {
                setReviewFilter(val);
              }
            }}
          >
            <option value="all">همه کارت‌ها</option>
            <option value="due">سررسیدشده (آماده مرور)</option>
            <option value="not_due">سررسیدنشده</option>
          </select>
        </label>
      </div>

      {state.cards.length === 0 ? (
        <EmptyState
          title="کارتی در برنامه ثبت نشده است"
          description="از بخش مجموعه‌ها کارت بسازید یا یک فایل JSON معتبر وارد کنید."
        />
      ) : filteredCards.length === 0 ? (
        <EmptyState
          title="نتیجه‌ای پیدا نشد"
          description="عبارت جست‌وجو یا فیلتر انتخاب‌شده را تغییر دهید."
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearchQuery('');
                setReviewFilter('all');
              }}
            >
              پاک کردن فیلترها
            </button>
          }
        />
      ) : (
        <div className="stack-sm">
          <p className="muted text-sm">
            نمایش {filteredCards.length} کارت از {state.cards.length} کارت کل
          </p>
          {filteredCards.map((card) => {
            const due = isCardDue(card, now);
            return (
              <article key={card.id} className="surface-card stack-xs">
                <div className="stats-pills">
                  <span className="badge">
                    مجموعه: {deckNameById.get(card.deckId) ?? 'نامشخص'}
                  </span>
                  <span className="badge">جعبه {card.box}</span>
                  <span className={due ? 'badge badge-primary' : 'badge'}>
                    {due ? 'سررسیدشده' : `مرور بعدی: ${formatDateTimeFa(card.nextReviewAt)}`}
                  </span>
                </div>
                <p className="card-q">{card.question}</p>
                <p className="card-a muted">پاسخ: {card.answer}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
