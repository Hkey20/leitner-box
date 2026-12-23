import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppStore } from '../hooks/useAppStore';

export function Layout() {
  const { state, storageWarning, dismissStorageWarning } = useAppStore();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container header-inner">
          <div className="brand">
            <span className="brand-title">جعبه لایتنر</span>
            {state.settings.useMinutesForIntervals && (
              <span className="badge badge-warning">حالت آزمایشی (دقیقه)</span>
            )}
          </div>
          <nav className="main-nav" aria-label="منوی اصلی">
            <NavLink to="/decks" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              مجموعه‌ها
            </NavLink>
            <NavLink to="/study" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              جلسه مطالعه
              {state.activeSession !== null && <span className="nav-dot" aria-label="جلسه فعال" />}
            </NavLink>
            <NavLink to="/cards" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              همه کارت‌ها
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              تنظیمات
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        {storageWarning !== null && (
          <div className="alert alert-warning banner-row" role="status">
            <span>{storageWarning}</span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={dismissStorageWarning}>
              متوجه شدم
            </button>
          </div>
        )}

        {state.activeSession !== null && (
          <div className="alert alert-info banner-row">
            <span>
              یک جلسه مطالعه نیمه‌تمام برای مجموعه «{state.activeSession.deckName}» دارید (کارت{' '}
              {state.activeSession.currentIndex + 1} از {state.activeSession.cardIds.length}).
            </span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => navigate('/study')}
            >
              ادامه جلسه
            </button>
          </div>
        )}

        <Outlet />
      </main>
    </div>
  );
}
