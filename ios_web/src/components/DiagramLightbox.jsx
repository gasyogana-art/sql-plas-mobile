import React, { useState, useEffect } from 'react';

export default function DiagramLightbox({ open, src, title, onClose }) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [src, open]);

  return (
    <div
      className={`ios-lightbox ${open ? 'open' : ''}`}
      aria-hidden={!open}
    >
      <div className="ios-lightbox-bar">
        <span className="ios-lightbox-title">{title || 'Circuit Diagram'}</span>
        <button
          type="button"
          className="ios-lightbox-close"
          onClick={onClose}
        >
          Done
        </button>
      </div>
      <div className="ios-lightbox-stage">
        {src ? (
          <img
            src={src}
            alt={title || 'Circuit diagram'}
            className={zoomed ? 'zoomed' : ''}
            onClick={() => setZoomed((z) => !z)}
          />
        ) : null}
      </div>
      <div className="ios-lightbox-hint">
        Tap image to toggle zoom · Scroll to pan
      </div>
    </div>
  );
}
