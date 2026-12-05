import React, { useState } from 'react';
import { game, AVS } from '../store.js';
import { Icon } from './Game.jsx';
import { hasOnline } from '../core/config.js';

const TARGETS = (mode, n) => (mode === 'egy' ? (n === 4 ? [101, 151, 201] : [51, 101, 151]) : [100, 150, 200]);
const Seg = ({ value, opts, onChange }) => (
  <div className="seg" role="radiogroup">
    {opts.map(([v, l]) => <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
  </div>
);

export default function Home({ ctx, openModal }) {
  const { t, s, set } = ctx;
  const [code, setCode] = useState(() => (new URLSearchParams(location.search).get('room') || '').toUpperCase());
  const cfg = s.cfg;
  const setCfg = (p) => set((o) => { const c = { ...o.cfg, ...p }; if (!TARGETS(c.mode, c.n).includes(c.target)) c.target = TARGETS(c.mode, c.n)[c.mode === 'egy' ? (c.n === 4 ? 0 : 1) : 0]; return { cfg: c }; });
  const name = (s.name || '').trim() || t('defaultName');
  const common = { name, lang: s.lang, av: AVS[s.av] || null, cfg };
  const online = hasOnline();
  const st = s.stats; const rate = st.played ? Math.round((st.wins / st.played) * 100) : 0;
  return (
    <div className="home">
      <header className="top">
        <h1 className="logo"><span>{t('title')}</span></h1>
        <div className="topbtns">
          <button className="ibtn txt" onClick={() => set({ lang: s.lang === 'ar' ? 'en' : 'ar' })}>{t('lang')}</button>
          <button className="ibtn" onClick={() => set({ light: !s.light })} aria-label={t('lightT')}><Icon n="sun" /></button>
          <button className="ibtn" onClick={() => openModal('settings')} aria-label={t('settingsT')}><Icon n="gear" /></button>
          <button className="ibtn" onClick={() => openModal('rules')} aria-label={t('rules')}><Icon n="help" /></button>
        </div>
      </header>

      <section className="card profile">
        <button className="avbtn" onClick={() => openModal('settings')} aria-label={t('avatar')}><span className="av big" data-i="1">{AVS[s.av] || '🦁'}</span></button>
        <div className="pinfo">
          <input className="nameIn" value={s.name} maxLength={16} placeholder={t('yourName')} onChange={(e) => set({ name: e.target.value })} />
          <div className="chips">
            <span><b>{st.played}</b><small>{t('played')}</small></span>
            <span><b>{st.wins}</b><small>{t('wins')}</small></span>
            <span><b>{rate}%</b><small>{t('winRate')}</small></span>
            <span><b>{st.best}</b><small>{t('streak')}</small></span>
          </div>
        </div>
      </section>

      <section className="card setup">
        <div className="lbl">{t('mode')}</div>
        <Seg value={cfg.mode} onChange={(v) => setCfg({ mode: v })} opts={[['egy', t('egy')], ['fives', t('fives')]]} />
        <div className="two">
          <div><div className="lbl">{t('players')}</div><Seg value={cfg.n} onChange={(v) => setCfg({ n: v })} opts={[[2, '2'], [4, s.lang === 'ar' ? '4 (فريقين)' : '4 (teams)']]} /></div>
          <div><div className="lbl">{t('diff')}</div><Seg value={cfg.difficulty} onChange={(v) => setCfg({ difficulty: v })} opts={[['easy', t('easy')], ['normal', t('normal')]]} /></div>
        </div>
        <div className="lbl">{t('target')}</div>
        <Seg value={cfg.target} onChange={(v) => setCfg({ target: v })} opts={TARGETS(cfg.mode, cfg.n).map((x) => [x, String(x)])} />
      </section>

      <section className="modes">
        <button className="mode primary" disabled={!online} onClick={() => game.quickMatch(common)}>
          <span className="mi"><Icon n="globe" /></span><span><b>{t('quick2')}</b><small>{online ? t('quick2s') : t('onlineOff')}</small></span>
        </button>
        <button className="mode" disabled={!online} onClick={() => game.hostRoom(common)}>
          <span className="mi"><Icon n="users" /></span><span><b>{t('friend2')}</b><small>{t('friend2s')}</small></span>
        </button>
        <div className="join">
          <input value={code} dir="ltr" maxLength={8} placeholder="ABCDE" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} aria-label={t('code')} />
          <button disabled={!online} onClick={() => game.joinRoom(code, common)}>{t('join')}</button>
        </div>
        <button className="mode" onClick={() => game.startSolo(common)}>
          <span className="mi"><Icon n="bot" /></span><span><b>{t('solo2')}</b><small>{t('solo2s')}</small></span>
        </button>
      </section>
      <footer className="foot"><button className="link" onClick={() => openModal('tut')}>{t('tutAgain')}</button><span>·</span><span>{t('installOff')}</span></footer>
    </div>
  );
}
