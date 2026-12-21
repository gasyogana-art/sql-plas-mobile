import React from 'react';

export default function DrawerMenu({ open, activeTab, onSelectTab, onClose }) {
  return (
    <div
      className={`drawer-backdrop ${open ? 'open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="app-drawer" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="drawer-header">
          <div className="drawer-brand">Offline VPLAS</div>
          <div className="drawer-sub">Verilog CH1: Verilog Introduction</div>
        </div>
        <div className="drawer-list">
          <button
            type="button"
            className={`drawer-item ${activeTab === 'problems' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('problems');
              onClose();
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <line x1="8" y1="9" x2="16" y2="9" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="12" y2="17" />
            </svg>
            <span>Problems</span>
          </button>
          <button
            type="button"
            className={`drawer-item ${activeTab === 'submission' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('submission');
              onClose();
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 2L11 13" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" />
            </svg>
            <span>Submission</span>
          </button>
          <button
            type="button"
            className={`drawer-item ${activeTab === 'end' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('end');
              onClose();
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" />
            </svg>
            <span>End</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
