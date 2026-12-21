import React from 'react';

export default function EndTab({ stats, onOpenExportSheet, onContinue, onRequestReset }) {
  return (
    <div className="view-tab-in">
      {/* Header matching EndScreen */}
      <div className="screen-title-row">
        <svg className="screen-title-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
        <h1 className="screen-title-text">End &amp; Session Overview</h1>
      </div>

      {/* Session Summary Card matching Flutter */}
      <section className="ios-card ios-card-padded">
        <div style={{ fontWeight: 700, fontSize: 14, color: '#212529', marginBottom: 14 }}>
          CH1 Verilog Introduction Progress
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

        <div className="plas-progress-track" style={{ height: 8 }}>
          <div className="plas-progress-fill" style={{ width: `${stats.pct}%` }} />
        </div>
      </section>

      {/* Action Buttons matching Flutter colors (#28A745 green, #1BBC9B teal, red outlined) */}
      <div className="ios-btn-stack">
        <button
          type="button"
          className="ios-btn ios-btn-success"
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
          <span>Continue Solving Problems</span>
        </button>

        <button
          type="button"
          className="ios-btn ios-btn-destructive"
          id="end-btn-reset"
          onClick={onRequestReset}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          <span>Reset All Local Records</span>
        </button>
      </div>

      {/* About PLAS matching Flutter */}
      <section className="ios-card ios-card-padded" style={{ marginTop: 20 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#212529', marginBottom: 6 }}>
          About PLAS (Verilog)
        </div>
        <div style={{ fontSize: 12.5, color: '#64748B', lineHeight: 1.5 }}>
          Programming Learning Assistant System (PLAS) for Verilog HDL.
          <br />
          Based on Okayama University Funabiki Lab offline VPLAS system.
          <br />
          Adapted for iOS &amp; Android mobile smartphones with React + HTML5 + CSS3.
        </div>
      </section>
    </div>
  );
}
