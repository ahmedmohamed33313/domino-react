import React, { useState } from 'react';
import T from '../core/t.js';
import { AVS, BOARDS, TILES } from '../store.js';

const Modal = ({ children, onClose, wide }) => (
  <div className="modal on" onClick={onClose}><div className={'box' + (wide ? ' wide' : '')} onClick={(e) => e.stopPropagation()}>{children}</div></div>
);

export function Rules({ ctx, onClose }) {
  const { t, s } = ctx;
  return <Modal onClose={onClose} wide><h2>{t('rules')}</h2><div className="body rules" dangerouslySetInnerHTML={{ __html: T[s.lang].rulesBody }} /><button onClick={onClose}>{t('close')}</button></Modal>;
}

export function Tutorial({ ctx, onClose }) {
  const { t, s, set } = ctx; const S = T[s.lang].tutS; const [i, setI] = useState(0); const last = i === S.length - 1; const x = S[i];
  const fin = () => { set({ tut: true }); onClose(); };
  return (
    <Modal onClose={fin}>
      <div className="tbig">{x[0]}</div><h2>{x[1]}</h2><p className="tp">{x[2]}</p>
      <div className="dots">{S.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
      <div className="row">{i > 0 ? <button className="sec" onClick={() => setI(i - 1)}>{t('prev')}</button> : <button className="sec" onClick={fin}>{t('skip')}</button>}<button onClick={() => (last ? fin() : setI(i + 1))}>{last ? t('done') : t('next')}</button></div>
    </Modal>
  );
}

export function Settings({ ctx, onClose }) {
  const { t, s, set } = ctx;
  return (
    <Modal onClose={onClose} wide>
      <h2>{t('settingsT')}</h2>
      <div className="lbl">{t('avatar')}</div>
      <div className="avgrid">{AVS.map((a, i) => <button key={a} className={'avp' + (s.av === i ? ' on' : '')} onClick={() => set({ av: i })}>{a}</button>)}</div>
      <div className="lbl">{t('themeT')}</div>
      <div className="swatches">{BOARDS.map((b, i) => <button key={b} className={'sw sw-' + b + (s.board === b ? ' on' : '')} onClick={() => set({ board: b })}><i />{T[s.lang].boards[i]}</button>)}</div>
      <div className="lbl">{t('tilesT')}</div>
      <div className="swatches">{TILES.map((b, i) => <button key={b} className={'tw tw-' + b + (s.tiles === b ? ' on' : '')} onClick={() => set({ tiles: b })}><i />{T[s.lang].tilesn[i]}</button>)}</div>
      <label className="srow"><span>{t('soundT')}</span><input type="checkbox" checked={s.sfx} onChange={(e) => set({ sfx: e.target.checked })} /></label>
      <label className="srow"><span>{t('lightT')}</span><input type="checkbox" checked={s.light} onChange={(e) => set({ light: e.target.checked })} /></label>
      <label className="srow"><span>{t('langT')}</span><button className="sec" onClick={() => set({ lang: s.lang === 'ar' ? 'en' : 'ar' })}>{t('lang')}</button></label>
      <button onClick={onClose}>{t('close')}</button>
    </Modal>
  );
}
