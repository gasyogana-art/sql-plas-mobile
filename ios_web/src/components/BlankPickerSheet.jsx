import React from 'react';

export default function BlankPickerSheet({ blank, currentValue, onSelect, onClose }) {
  const open = Boolean(blank);

  return (
    <div
      className={`ios-backdrop ${open ? 'open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ios-sheet" role="dialog" aria-modal="true" aria-label="Select Option">
        <div className="ios-sheet-grabber" />
        <div className="ios-sheet-header">
          <h2 className="ios-sheet-title">
            {blank ? `Blank [${blank.placeholder}]` : 'Select Option'}
          </h2>
          <button
            type="button"
            className="ios-sheet-close"
            aria-label="Close"
            onClick={onClose}
          >
            &times;
          </button>
        </div>
        <div className="ios-sheet-body">
          {blank && (
            <div className="ios-list">
              {(blank.options || []).map((opt, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const selected = (currentValue || '').trim() === opt;
                return (
                  <button
                    key={opt + idx}
                    type="button"
                    className="ios-list-row"
                    onClick={() => {
                      onSelect(blank.index, opt);
                      onClose();
                    }}
                  >
                    <div className={`problem-num-badge ${selected ? 'completed' : ''}`}>
                      {letter}
                    </div>
                    <div className="problem-row-info">
                      <div className="problem-row-name" style={{ fontFamily: 'var(--font-mono)' }}>
                        {opt}
                      </div>
                    </div>
                    {selected && (
                      <span style={{ color: 'var(--ios-tint)', fontWeight: 700, fontSize: 18 }}>
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
