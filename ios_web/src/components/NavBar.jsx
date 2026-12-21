import React from 'react';

export default function NavBar({
  currentProblem,
  onOpenDrawer,
  onBack,
  onTop,
  onClearAnswers
}) {
  if (currentProblem) {
    return (
      <header className="app-bar" role="banner">
        <div className="app-bar-inner">
          <button
            type="button"
            className="app-bar-icon-btn"
            id="btn-nav-back"
            aria-label="Back to Problems"
            onClick={onBack}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="app-bar-title">
            Problem #{currentProblem.statement}: {currentProblem.name}
          </div>

          <div className="app-bar-actions">
            <button
              type="button"
              className="app-bar-icon-btn"
              id="btn-clear-answers"
              title="Clear Answers"
              aria-label="Clear Answers"
              onClick={onClearAnswers}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
            </button>
            <button
              type="button"
              className="app-bar-top-btn"
              id="btn-nav-top"
              onClick={onBack}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>TOP</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="app-bar" role="banner">
      <div className="app-bar-inner">
        <button
          type="button"
          className="app-bar-icon-btn"
          id="btn-nav-menu"
          aria-label="Open menu"
          onClick={onOpenDrawer}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="app-bar-title">Offline VPLAS</div>

        <div className="app-bar-actions">
          <button
            type="button"
            className="app-bar-top-btn"
            id="btn-nav-top"
            onClick={onTop}
          >
            <span>TOP</span>
          </button>
        </div>
      </div>
    </header>
  );
}
