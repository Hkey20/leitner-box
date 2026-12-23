import { useEffect, useState, type FormEvent } from 'react';
import { parseClozeText } from '../domain/cloze';

interface CardFormModalProps {
  open: boolean;
  kind: 'standard' | 'cloze';
  mode: 'create' | 'edit';
  initialQuestion: string;
  initialAnswer: string;
  initialClozeText: string;
  onSubmitStandard: (question: string, answer: string) => { ok: boolean; error?: string };
  onSubmitCloze: (rawText: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export function CardFormModal({
  open,
  kind,
  mode,
  initialQuestion,
  initialAnswer,
  initialClozeText,
  onSubmitStandard,
  onSubmitCloze,
  onClose,
}: CardFormModalProps) {
  const [question, setQuestion] = useState(initialQuestion);
  const [answer, setAnswer] = useState(initialAnswer);
  const [clozeText, setClozeText] = useState(initialClozeText);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setQuestion(initialQuestion);
      setAnswer(initialAnswer);
      setClozeText(initialClozeText);
      setError(null);
    }
  }, [open, initialQuestion, initialAnswer, initialClozeText]);

  if (!open) {
    return null;
  }

  const clozePreview = kind === 'cloze' ? parseClozeText(clozeText) : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res =
      kind === 'standard'
        ? onSubmitStandard(question, answer)
        : onSubmitCloze(clozeText);

    if (!res.ok) {
      setError(res.error ?? 'خطا در ثبت اطلاعات.');
      return;
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="card-modal-title">
      <div className="modal-card modal-card-wide">
        <h2 id="card-modal-title" className="modal-title">
          {kind === 'standard'
            ? mode === 'create'
              ? 'افزودن فلش‌کارت جدید'
              : 'ویرایش فلش‌کارت'
            : mode === 'create'
              ? 'افزودن کارت جای‌خالی'
              : 'ویرایش متن جای‌خالی'}
        </h2>

        <form onSubmit={handleSubmit} className="stack-md">
          {kind === 'standard' ? (
            <>
              <label className="field">
                <span>سوال (روی کارت)</span>
                <textarea
                  rows={3}
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    if (error !== null) setError(null);
                  }}
                  placeholder="متن سوال..."
                  autoFocus
                />
              </label>
              <label className="field">
                <span>پاسخ (پشت کارت)</span>
                <textarea
                  rows={3}
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    if (error !== null) setError(null);
                  }}
                  placeholder="متن پاسخ..."
                />
              </label>
            </>
          ) : (
            <>
              <label className="field">
                <span>متن دارای جای‌خالی (عبارت داخل [[ ]] قرار گیرد)</span>
                <textarea
                  rows={4}
                  value={clozeText}
                  onChange={(e) => {
                    setClozeText(e.target.value);
                    if (error !== null) setError(null);
                  }}
                  placeholder="مثال: پایتخت ایران [[تهران]] است و زبان رسمی آن [[فارسی]] است."
                  autoFocus
                />
              </label>

              {clozeText.trim() !== '' && clozePreview !== null && clozePreview.ok && (
                <div className="preview-box">
                  <strong>پیش‌نمایش کارت‌های تولیدی ({clozePreview.blanks.length} کارت):</strong>
                  <ul className="preview-list">
                    {clozePreview.blanks.map((b) => (
                      <li key={b.blankKey}>
                        <span>{b.questionText}</span>
                        <span className="badge">{b.blankText}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {error !== null && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              بستن
            </button>
            <button type="submit" className="btn btn-primary">
              {mode === 'create' ? 'ساخت کارت' : 'ذخیره تغییرات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
