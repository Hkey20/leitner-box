import { useEffect, useState, type FormEvent } from 'react';

interface DeckFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialName: string;
  onSubmit: (name: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export function DeckFormModal({
  open,
  mode,
  initialName,
  onSubmit,
  onClose,
}: DeckFormModalProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setError(null);
    }
  }, [open, initialName]);

  if (!open) {
    return null;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = onSubmit(name);
    if (!result.ok) {
      setError(result.error ?? 'خطا در ذخیره مجموعه.');
      return;
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="deck-modal-title">
      <div className="modal-card">
        <h2 id="deck-modal-title" className="modal-title">
          {mode === 'create' ? 'ساخت مجموعه جدید' : 'ویرایش نام مجموعه'}
        </h2>
        <form onSubmit={handleSubmit} className="stack-md">
          <label className="field">
            <span>نام مجموعه</span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error !== null) setError(null);
              }}
              placeholder="مثلا: لغات انگلیسی درس اول"
              autoFocus
            />
          </label>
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
              {mode === 'create' ? 'ایجاد مجموعه' : 'ذخیره تغییرات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
