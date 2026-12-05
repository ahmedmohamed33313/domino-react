import React, { memo } from 'react';
import { tileSVG } from '../core/tilesvg.js';
import { TL, TS } from '../core/geometry.js';

export const Defs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      <linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: 'var(--tile-hi)' }} /><stop offset=".55" style={{ stopColor: 'var(--tile)' }} /><stop offset="1" style={{ stopColor: 'var(--tile-lo)' }} /></linearGradient>
      <radialGradient id="pg" cx=".35" cy=".3" r=".8"><stop offset="0" style={{ stopColor: 'var(--pip-hi)' }} /><stop offset="1" style={{ stopColor: 'var(--pip)' }} /></radialGradient>
      <linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <filter id="ts" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="2.2" /></filter>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe28a" /><stop offset="1" stopColor="#c58a1c" /></linearGradient>
    </defs>
  </svg>
);

// Upright tile for the hand (a on top).
export const HandTile = memo(function HandTile({ a, b, className, onClick, disabled, label }) {
  return (
    <button className={'tile ' + (className || '')} onClick={onClick} disabled={disabled} aria-label={label}>
      <svg viewBox={`0 0 ${TS} ${TL + 8}`} dangerouslySetInnerHTML={{ __html: tileSVG(TS, TL, a, b) }} />
    </button>
  );
});

export const MiniTile = ({ a, b, k = 0.7 }) => (
  <svg width={TS * k} height={(TL + 8) * k} viewBox={`0 0 ${TS} ${TL + 8}`} dangerouslySetInnerHTML={{ __html: tileSVG(TS, TL, a, b) }} />
);

export const Back = ({ vertical = true }) => <i className={'back ' + (vertical ? 'v' : 'h')} />;
