import React from 'react';

export default function EndTab({ stats, onOpenExportSheet, onContinue, onRequestReset }) {
  const isStandalone =
    window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

  return (
    <div className="view-tab-in">
      <div className="ios-large-title-wrap">
        <h1 className="ios-large-title">Overview</h1>
        <p className="ios-subtitle">CH1 Verilog Introduction session progress</p>
      </div>

      <section className="ios-card ios-card-padded">
        <div className="ios-card-header">
          <div className="ios-card-header-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" />
            </svg>
            <span>Session Progress</span>
          </div>
          <span className="ios-progress-pct">{stats.pct}%</span>
        </div>

        <div className="progress-metrics">
          <div className="metric-item">
            <div className="metric-val completed">{stats.completed}</div>
            <div className="metric-label">Completed</div>
          </div>
          <div className="metric-item">
            <div className="metric-val tried">{stats.tried}</div>
            <div className="metric-label">Tried</div>
          </div>
          <div className="metric-item">
            <div className="metric-val pending">{stats.pending}</div>
            <div className="metric-label">Pending</div>
          </div>
        </div>

        <div className="ios-progress-bar-wrap">
          <div className="ios-progress-track">
            <div className="ios-progress-fill" style={{ width: `${stats.pct}%` }} />
          </div>
          <span className="ios-progress-pct">
            {stats.completed}/{stats.total}
          </span>
        </div>
      </section>

      <div className="ios-btn-stack">
        <button
          type="button"
          className="ios-btn ios-btn-dark"
          id="end-btn-export"
          onClick={onOpenExportSheet}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          <span>Generate TXT Submission</span>
        </button>

        <button
          type="button"
          className="ios-btn ios-btn-primary"
          id="end-btn-continue"
          onClick={onContinue}
        >
          <span>Continue Solving Problems</span>
        </button>

        <button
          type="button"
          className="ios-btn ios-btn-destructive"
          id="end-btn-reset"
          onClick={onRequestReset}
        >
          <span>Reset All Local Records</span>
        </button>
      </div>

      {!isStandalone && (
        <div className="pwa-tip-card">
          <h3 className="pwa-tip-title">
            <span>📱 Install Like a Native iOS App</span>
          </h3>
          <p className="pwa-tip-text">
            In Safari on iPhone, tap the <strong>Share</strong> button at the bottom bar, then choose{' '}
            <strong>Add to Home Screen</strong>. VerilogPLAS will launch full-screen with offline support.
          </p>
        </div>
      )}

      <section className="ios-card ios-card-padded" style={{ marginTop: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
          About PLAS (Verilog · React iOS Web)
        </div>
        <div style={{ fontSize: 13, color: 'var(--ios-label-secondary)', lineHeight: 1.5 }}>
          Programming Learning Assistant System (PLAS) for Verilog HDL.
          <br />
          Based on Okayama University Funabiki Lab offline VPLAS system.
          <br />
          Built with React + HTML5 + CSS3, optimized for iPhone Safari, Safe Area, Dynamic Island, and offline PWA support.
        </div>
      </section>
    </div>
  );
}
