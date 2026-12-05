import E from './engine.js';
export const TL = 60, TS = 30;
export function geometry(L, o) {
  o = o || {}; const K1 = o.k1 || 4, K2 = o.k2 || 4;
  const rects = [], anchors = {};
  if (!L.center) return { rects, anchors };
  const c = L.center, cd = E.isDouble(c);
  const cw = cd ? TS : TL, ch = cd ? TL : TS;
  const crect = { x: -cw / 2, y: -ch / 2, w: cw, h: ch, v: [c[0], c[1]], hz: true };
  rects.push(crect);
  let spRect = L.spinner && L.spinner.at === 'C' ? crect : null;
  const arm = (arr, key, dirs, p0, h0) => {
    let p = { x: p0.x, y: p0.y }, h = h0, di = 0, cnt = 0, d = dirs[0];
    const legs = [K1, K2, 99];
    arr.forEach((e, i) => {
      const dbl = e[0] === e[1];
      if (cnt >= legs[di] && di < 2) { di++; cnt = 0; const d2 = dirs[di];
        const hz2 = d2.x !== 0, l2 = dbl ? TS : TL, t2 = dbl ? TL : TS;
        const ln = hz2 ? l2 : l2, th = t2; // length along d2, thickness across
        const cx = p.x + d.x * (th / 2) + d2.x * (ln / 2 - h / 2), cy = p.y + d.y * (th / 2) + d2.y * (ln / 2 - h / 2);
        const w = hz2 ? ln : th, hh = hz2 ? th : ln;
        const inn = e[0], out = e[1];
        const v = (d2.x > 0 || d2.y > 0) ? [inn, out] : [out, inn];
        const r = { x: cx - w / 2, y: cy - hh / 2, w, h: hh, v, hz: hz2 }; rects.push(r);
        if (L.spinner && L.spinner.at === key && L.spinner.idx === i) spRect = r;
        p = { x: cx + d2.x * ln / 2, y: cy + d2.y * ln / 2 }; h = th; d = d2; cnt = 1; return;
      }
      const hz = d.x !== 0, ln = dbl ? TS : TL, th = dbl ? TL : TS;
      const cx = p.x + d.x * ln / 2, cy = p.y + d.y * ln / 2, w = hz ? ln : th, hh = hz ? th : ln;
      const v = (d.x > 0 || d.y > 0) ? [e[0], e[1]] : [e[1], e[0]];
      const r = { x: cx - w / 2, y: cy - hh / 2, w, h: hh, v, hz }; rects.push(r);
      if (L.spinner && L.spinner.at === key && L.spinner.idx === i) spRect = r;
      p = { x: p.x + d.x * ln, y: p.y + d.y * ln }; h = th; cnt++;
    });
    anchors[key] = { x: p.x + d.x * 18, y: p.y + d.y * 18 };
  };
  arm(L.R, 'R', [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }], { x: crect.x + cw, y: 0 }, ch);
  arm(L.L, 'L', [{ x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }], { x: crect.x, y: 0 }, ch);
  if (spRect && E.spinnerOpen(L)) {
    const sx = spRect.x + spRect.w / 2, sy = spRect.y + spRect.h / 2;
    const side = (arr, dx, dy, key) => {
      let px = sx + dx * (dx ? spRect.w / 2 : 0), py = sy + dy * (dy ? spRect.h / 2 : 0);
      arr.forEach((e) => {
        const dbl = e[0] === e[1], hzA = dx !== 0, ln = dbl ? TS : TL, th = dbl ? TL : TS;
        const w = hzA ? ln : th, h = hzA ? th : ln;
        const r = { x: px + (dx > 0 ? 0 : dx < 0 ? -w : -w / 2), y: py + (dy > 0 ? 0 : dy < 0 ? -h : -h / 2), w, h, v: (dx > 0 || dy > 0) ? [e[0], e[1]] : [e[1], e[0]], hz: hzA };
        rects.push(r); px += dx * w; py += dy * h;
      });
      anchors[key] = { x: px + dx * 18, y: py + dy * 18 };
    };
    if (spRect.hz && spRect.h > spRect.w) { side(L.U, 0, -1, 'U'); side(L.D, 0, 1, 'D'); }
    else { side(L.U, -1, 0, 'U'); side(L.D, 1, 0, 'D'); }
  }
  return { rects, anchors };
}

