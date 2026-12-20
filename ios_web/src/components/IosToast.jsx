import React from 'react';

export default function IosToast({ visible, message, type = 'info' }) {
  return (
    <div
      className={`ios-toast ${visible ? 'show' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className={`ios-toast-dot ${type}`} />
      <span>{message}</span>
    </div>
  );
}
