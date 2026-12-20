import React from 'react';
import { ProblemStatus } from '../services/plasStorage.js';

export default function ProblemsTab({
  problems,
  statusMap,
  stats,
  filter,
  onFilterChange,
  onOpenProblem
}) {
  const filtered = problems.filter((p) => {
    const s = statusMap[String(p.statement ?? p.id)] || ProblemStatus.NOT_ATTEMPTED;
    if (filter === 'all') return true;
    if (filter === 'pending') return s === ProblemStatus.NOT_ATTEMPTED;
    if (filter === 'tried') return s === ProblemStatus.TRIED;
    if (filter === 'completed') return s === ProblemStatus.COMPLETED;
    return true;
  });

  return (
    <div className="view-tab-in">
      <div className="ios-large-title-wrap">
        <h1 className="ios-large-title">Verilog CH1</h1>
        <p className="ios-subtitle">
          Verilog Introduction · {stats.total} Interactive Problems
        </p>
      </div>

      <section className="ios-card ios-card-padded" aria-label="Progress Summary">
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
          <span className="ios-progress-pct">{stats.pct}%</span>
        </div>
      </section>

      <div className="ios-segmented" role="tablist" aria-label="Filter Problems">
        {[
          { key: 'all', label: `All (${stats.total})` },
          { key: 'pending', label: 'Pending' },
          { key: 'tried', label: 'Tried' },
          { key: 'completed', label: 'Done' }
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            className={`ios-seg-btn ${filter === item.key ? 'active' : ''}`}
            onClick={() => onFilterChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="ios-list" aria-label="Problem List">
        {filtered.length === 0 ? (
          <div className="ios-notice-box neutral" style={{ border: 'none', margin: 0 }}>
            <div>No problems in this filter yet.</div>
          </div>
        ) : (
          filtered.map((p) => {
            const s = statusMap[String(p.statement ?? p.id)] || ProblemStatus.NOT_ATTEMPTED;
            let badgeCls = '';
            let pillCls = 'pending';
            let pillText = 'Not Started';
            if (s === ProblemStatus.COMPLETED) {
              badgeCls = 'completed';
              pillCls = 'completed';
              pillText = 'Completed';
            } else if (s === ProblemStatus.TRIED) {
              badgeCls = 'tried';
              pillCls = 'tried';
              pillText = 'Tried';
            }
            const qCount = (p.questions && p.questions.length) || (p.inputs && p.inputs.length) || 0;
            const imgCount = p.images ? p.images.length : 0;

            return (
              <button
                key={p.id}
                type="button"
                className="ios-list-row"
                data-problem-id={p.id}
                onClick={() => onOpenProblem(p.id)}
              >
                <div className={`problem-num-badge ${badgeCls}`}>{p.id}</div>
                <div className="problem-row-info">
                  <div className="problem-row-name">{p.name}</div>
                  <div className="problem-row-meta">
                    {qCount} questions
                    {imgCount > 0 ? ` · ${imgCount} diagram${imgCount > 1 ? 's' : ''}` : ''}
                  </div>
                </div>
                <span className={`status-pill ${pillCls}`}>{pillText}</span>
                <svg className="ios-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            );
          })
        )}
      </section>
    </div>
  );
}
