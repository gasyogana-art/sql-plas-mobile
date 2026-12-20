import React from 'react';

export default function IosAlertDialog({
  open,
  title,
  message,
  confirmLabel = 'Reset',
  onCancel,
  onConfirm
}) {
  return (
    <div
      className={`ios-alert-backdrop ${open ? 'open' : ''}`}
      aria-hidden={!open}
    >
      <div className="ios-alert-box" role="alertdialog" aria-modal="true">
        <div className="ios-alert-content">
          <h3 className="ios-alert-title">{title}</h3>
          <p className="ios-alert-msg">{message}</p>
        </div>
        <div className="ios-alert-actions">
          <button
            type="button"
            className="ios-alert-btn cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="ios-alert-btn danger"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
