import React from 'react';
import { ProblemStatus } from '../services/plasStorage.js';

export default function ProblemsTab({
  problems,
  statusMap,
  stats,
  onOpenProblem
}) {
  return (
    <div className="view-tab-in">
      {/* Header matching ProblemListScreen */}
      <div className="screen-title-row">
        <svg className="screen-title-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
        <h1 className="screen-title-text">CH1 Problems: Verilog Introduction</h1>
      </div>

      {/* Overview Progress Card matching Flutter */}
      <section className="plas-progress-card" aria-label="Progress Summary">
        <div className="plas-progress-top">
          <span className="plas-progress-label">
            Progress: {stats.completed} / {stats.total} Completed
          </span>
          {stats.tried > 0 && (
            <span className="plas-progress-tried">({stats.tried} Tried)</span>
          )}
        </div>
        <div className="plas-progress-track">
          <div className="plas-progress-fill" style={{ width: `${stats.pct}%` }} />
        </div>
      </section>

      {/* Dark Table Header matching Flutter (#343A40) */}
      <div className="plas-table-header" role="row">
        <span className="plas-col-no">No</span>
        <span className="plas-col-name">Problem Name</span>
        <span className="plas-col-remark">Remark</span>
      </div>

      {/* 22 Problem Rows matching Flutter */}
      <section className="plas-table-rows" aria-label="Problem List">
        {problems.map((p) => {
          const s = statusMap[String(p.statement ?? p.id)] || ProblemStatus.NOT_ATTEMPTED;
          let rowCls = '';
          let badge = null;

          if (s === ProblemStatus.COMPLETED) {
            rowCls = 'status-completed';
            badge = <span className="remark-badge completed">Completed</span>;
          } else if (s === ProblemStatus.TRIED) {
            rowCls = 'status-tried';
            badge = <span className="remark-badge tried">Tried</span>;
          }

          return (
            <button
              key={p.id}
              type="button"
              className={`plas-table-row ${rowCls}`}
              data-problem-id={p.id}
              onClick={() => onOpenProblem(p.id)}
            >
              <span className="plas-col-no plas-row-no">{p.id}</span>
              <span className="plas-col-name plas-row-name">{p.name}</span>
              <span className="plas-col-remark">{badge}</span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
