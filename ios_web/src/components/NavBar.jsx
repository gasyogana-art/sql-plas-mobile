import React from 'react';

export default function NavBar({
  activeTab,
  currentProblem,
  totalProblems,
  onBack,
  onTop
}) {
  if (currentProblem) {
    return (
      <header className="ios-navbar" role="banner">
        <div className="ios-navbar-inner">
          <div className="ios-nav-left">
            <button
              type="button"
              className="ios-nav-btn"
              id="btn-nav-back"
              aria-label="Back to Problems"
              onClick={onBack}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>Problems</span>
            </button>
          </div>
          <div className="ios-nav-center">
            #{currentProblem.id} · {currentProblem.name}
          </div>
          <div className="ios-nav-right">
            <span className="ios-nav-pill">
              {currentProblem.id}/{totalProblems}
            </span>
          </div>
        </div>
      </header>
    );
  }

  let title = 'Offline VPLAS';
  if (activeTab === 'submission') title = 'Submission';
  else if (activeTab === 'end') title = 'Session Overview';

  return (
    <header className="ios-navbar" role="banner">
      <div className="ios-navbar-inner">
        <div className="ios-nav-left" />
        <div className="ios-nav-center">{title}</div>
        <div className="ios-nav-right">
          <button
            type="button"
            className="ios-nav-top-pill"
            id="btn-nav-top"
            onClick={onTop}
          >
            TOP
          </button>
        </div>
      </div>
    </header>
  );
}
