import React from 'react';

export default function TabBar({ activeTab, onSelectTab }) {
  return (
    <nav className="app-bottom-nav" role="tablist" aria-label="Main Navigation">
      <div className="app-bottom-nav-inner">
        <button
          type="button"
          className={`app-nav-dest ${activeTab === 'problems' ? 'active' : ''}`}
          data-tab="problems"
          role="tab"
          aria-selected={activeTab === 'problems'}
          onClick={() => onSelectTab('problems')}
        >
          <span className="app-nav-indicator">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <line x1="8" y1="9" x2="16" y2="9" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="12" y2="17" />
            </svg>
          </span>
          <span className="app-nav-label">Problems</span>
        </button>

        <button
          type="button"
          className={`app-nav-dest ${activeTab === 'submission' ? 'active' : ''}`}
          data-tab="submission"
          role="tab"
          aria-selected={activeTab === 'submission'}
          onClick={() => onSelectTab('submission')}
        >
          <span className="app-nav-indicator">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 2L11 13" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" />
            </svg>
          </span>
          <span className="app-nav-label">Submission</span>
        </button>

        <button
          type="button"
          className={`app-nav-dest ${activeTab === 'end' ? 'active' : ''}`}
          data-tab="end"
          role="tab"
          aria-selected={activeTab === 'end'}
          onClick={() => onSelectTab('end')}
        >
          <span className="app-nav-indicator">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" />
            </svg>
          </span>
          <span className="app-nav-label">End</span>
        </button>
      </div>
    </nav>
  );
}
