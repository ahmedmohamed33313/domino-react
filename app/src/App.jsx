import React, { useEffect, useState } from 'react';
import { useSettings, useGame, game } from './store.js';
import { Defs } from './components/Tile.jsx';
import Home from './components/Home.jsx';
import Lobby from './components/Lobby.jsx';
import Game, { Countdown } from './components/Game.jsx';
import { Rules, Tutorial, Settings } from './components/Modals.jsx';

const DUST = Array.from({ length: 16 }, (_, i) => ({ l: (i * 37) % 100, d: 9 + ((i * 7) % 9), dl: -((i * 5) % 14), s: 2 + (i % 3) }));

export default function App() {
  const ctx = useSettings();
  const snap = useGame();
  const { t, s } = ctx;
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => { if (!s.tut && snap.screen === 'home') { const i = setTimeout(() => setModal('tut'), 600); return () => clearTimeout(i); } }, []);
  useEffect(() => {
    if (!snap.notice) return;
    setToast(t(snap.notice.key)); const i = setTimeout(() => setToast(null), 2800); return () => clearTimeout(i);
  }, [snap.notice && snap.notice.id]);
  useEffect(() => { if (snap.screen === 'game') document.title = t('title'); }, [snap.screen]);

  const inGame = snap.screen === 'game';
  return (
    <div className={'app screen-' + snap.screen}>
      <Defs />
      <div className={'bgfx' + (inGame ? ' ingame' : '')} aria-hidden="true">
        <div className="bgi bm" /><div className="bgi bgm" /><div className="veil" />
        {DUST.map((d, i) => <i key={i} className="dust" style={{ left: d.l + '%', width: d.s, height: d.s, animationDuration: d.d + 's', animationDelay: d.dl + 's' }} />)}
      </div>
      {snap.screen === 'home' && <Home ctx={ctx} openModal={setModal} />}
      {snap.screen === 'lobby' && <Lobby snap={snap} ctx={ctx} />}
      {inGame && <Game snap={snap} ctx={ctx} />}
      {snap.banner && <div className="away"><Countdown end={snap.banner.end} label={'⏳ ' + t(snap.banner.text)} /></div>}
      {modal === 'rules' && <Rules ctx={ctx} onClose={() => setModal(null)} />}
      {modal === 'tut' && <Tutorial ctx={ctx} onClose={() => setModal(null)} />}
      {modal === 'settings' && <Settings ctx={ctx} onClose={() => setModal(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
