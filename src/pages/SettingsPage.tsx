import { useState } from 'react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAppStore } from '../hooks/useAppStore';

export function SettingsPage() {
  const { state, updateSettings, discardActiveSession, resetAllData } =
    useAppStore();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <section className="stack-lg">
      <div className="page-header">
        <div>
          <h1>تنظیمات</h1>
          <p className="muted">تنظیم فاصله مرور و پیش‌فرض‌های جلسه مطالعه</p>
        </div>
      </div>

      <div className="surface-card stack-md">
        <label className="setting-row">
          <div>
            <strong>حالت آزمایشی (محاسبه فاصله مرور بر حسب دقیقه)</strong>
            <p className="muted text-sm">
              به جای ۱، ۲، ۴، ۸ و ۱۶ روز، فاصله مرور جعبه‌ها به دقیقه محاسبه می‌شود.
            </p>
          </div>
          <input
            type="checkbox"
            checked={state.settings.useMinutesForIntervals}
            onChange={(e) =>
              updateSettings({ useMinutesForIntervals: e.target.checked })
            }
          />
        </label>

        <hr className="divider" />

        <label className="setting-row">
          <div>
            <strong>حالت زمان‌دار پیش‌فرض (۱۵ ثانیه برای هر کارت)</strong>
            <p className="muted text-sm">
              هنگام شروع جلسه جدید از صفحه مجموعه‌ها، گزینه زمان‌دار به صورت پیش‌فرض فعال باشد.
            </p>
          </div>
          <input
            type="checkbox"
            checked={state.settings.defaultTimedMode}
            onChange={(e) =>
              updateSettings({ defaultTimedMode: e.target.checked })
            }
          />
        </label>
      </div>

      <div className="surface-card stack-md">
        <h2>مدیریت داده‌های محلی</h2>
        <div className="card-actions">
          {state.activeSession !== null && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={discardActiveSession}
            >
              لغو جلسه نیمه‌تمام فعلی
            </button>
          )}
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmResetOpen(true)}
          >
            پاک کردن همه داده‌ها
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="پاک‌سازی کامل داده‌ها"
        message="آیا مطمئن هستید؟ تمام مجموعه‌ها، کارت‌ها و جلسه فعال از مرورگر پاک می‌شوند."
        confirmLabel="پاک‌سازی کامل"
        onConfirm={() => {
          resetAllData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </section>
  );
}
