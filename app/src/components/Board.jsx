import React, { useMemo } from 'react';
import E from '../core/engine.js';
import { geometry } from '../core/geometry.js';
import { tileSVG } from '../core/tilesvg.js';

export function usePortrait() {
  const [p, setP] = React.useState(() => window.matchMedia('(orientation: portrait)').matches);
  React.useEffect(() => { const m = window.matchMedia('(orientation: portrait)'); const f = () => setP(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return p;
}

export default function Board({ st, ends, onEnd, portrait }) {
  const { rects, anchors } = useMemo(() => geometry(st.layout, portrait ? { k1: 3, k2: 4 } : { k1: 5, k2: 2 }), [st.layout, portrait, st.log.length]);
  if (!rects.length) return <div className="board empty" />;
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
  for (const r of rects) { minx = Math.min(minx, r.x); miny = Math.min(miny, r.y); maxx = Math.max(maxx, r.x + r.w); maxy = Math.max(maxy, r.y + r.h); }
  for (const k in anchors) { const a = anchors[k]; minx = Math.min(minx, a.x - 24); maxx = Math.max(maxx, a.x + 24); miny = Math.min(miny, a.y - 24); maxy = Math.max(maxy, a.y + 24); }
  const pad = 14; minx -= pad; miny -= pad; maxx += pad; maxy += pad;
  const bw = maxx - minx, bh = maxy - miny, cap = portrait ? 2.1 : 3.4;
  const lmv = st.lastMove && st.phase === 'play' ? st.lastMove.tile : null;
  return (
    <div className="board">
      <svg viewBox={`${minx} ${miny} ${bw} ${bh}`} style={{ maxWidth: bw * cap, maxHeight: bh * cap }} preserveAspectRatio="xMidYMid meet">
        {rects.map((r, i) => {
          const isNew = lmv && E.same(lmv, r.v);
          return (
            <g key={r.v[0] + '-' + r.v[1]} transform={`translate(${r.x},${r.y})`}>
              <g className={isNew ? 'drop' : ''} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} dangerouslySetInnerHTML={{ __html: tileSVG(r.w, r.h, r.v[0], r.v[1]) }} />
            </g>
          );
        })}
        {ends && ends.length > 1 && ends.map((e) => {
          const a = anchors[e]; if (!a) return null;
          return (
            <g key={e} className="endpick" onClick={() => onEnd(e)} style={{ cursor: 'pointer' }}>
              <circle className="pulse" cx={a.x} cy={a.y} r="17" fill="var(--accent)" opacity=".92" />
              <text x={a.x} y={a.y + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill="#241a08">{E.endNum(st.layout, e)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
