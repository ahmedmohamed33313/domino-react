import React, { useEffect, useRef, useState } from 'react';
import E from '../core/engine.js';
import { game, AVS } from '../store.js';
import { sfx } from '../core/sfx.js';
import Board, { usePortrait } from './Board.jsx';
import { HandTile, Back } from './Tile.jsx';
import Over from './Over.jsx';

const EMOJIS = ['👍', '😂', '😮', '🔥', '👏', '😡'];
export const Icon = ({ n }) => {
  const p = {
    back: 'M15 5l-7 7 7 7', mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
    mute: 'M11 5L6 9H3v6h3l5 4zM16 9l5 6M21 9l-5 6', vol: 'M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-.9c.6.5 1.3.9 2 1.2l.4 2.6h4l.4-2.6c.7-.3 1.4-.7 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z',
    help: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
    globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2c3 3 4.5 6.5 4.5 10S15 19 12 22C9 19 7.5 15.5 7.5 12S9 5 12 2z',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    bot: 'M12 8V4M8 4h8M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM9 14h.01M15 14h.01M2 14h1M21 14h1',
    sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1', x: 'M6 6l12 12M18 6L6 18', chev: 'M9 5l7 7-7 7',
  }[n];
  return <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={p} /></svg>;
};

export function Countdown({ end, label }) {
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 500); return () => clearInterval(i); }, []);
  return <span>{label} {Math.max(0, Math.ceil((end - Date.now()) / 1000))}s</span>;
}

export const Av = ({ p, i, turn, big }) => {
  const a = p.av && AVS.includes(p.av) ? p.av : null;
  return <span className={'av ' + (big ? 'big ' : '') + (turn ? 'turn ' : '') + (p.mic ? 'hasmic' : '')} data-i={i % 4}>{a || (p.name || '?').trim().slice(0, 1).toUpperCase()}</span>;
};

export default function Game({ snap, ctx }) {
  const { t, s, set } = ctx;
  const st = snap.st, me = snap.seat, portrait = usePortrait();
  const [sel, setSel] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const prev = useRef({ len: 0, round: 0, turnMine: false, over: false });
  const nm = (p) => st.players[p].name || t('seat') + ' ' + (p + 1);
  const myTurn = st.phase === 'play' && st.turn === me;
  const moves = myTurn ? E.legalMoves(st, me) : [];
  const cnt = st.boneyardN != null ? st.boneyardN : st.boneyard.length;
  const canDraw = myTurn && !moves.length && st.drawRule && cnt > 0;

  // sounds + stats + selection reset
  useEffect(() => {
    const p = prev.current;
    if (st.round !== p.round) { p.len = 0; p.round = st.round; setSel(null); }
    if (st.log.length > p.len) {
      const l = st.log[st.log.length - 1];
      if (l.k === 'play') sfx(l.gained ? 'score' : 'place'); else if (l.k === 'draw') sfx('draw');
      p.len = st.log.length;
    }
    if (myTurn && !p.turnMine) sfx('turn');
    p.turnMine = myTurn;
    const over = st.phase === 'matchOver';
    if (over && !p.over) {
      const won = E.sideOf(st, me) === st.matchWinner; sfx(won ? 'win' : 'lose');
      set((o) => { const x = o.stats; return { stats: { played: x.played + 1, wins: x.wins + (won ? 1 : 0), streak: won ? x.streak + 1 : 0, best: Math.max(x.best, won ? x.streak + 1 : 0) } }; });
    }
    p.over = over;
  }, [st.log.length, st.round, st.phase, myTurn]);

  const clickTile = (tile) => {
    const my = moves.filter((m) => E.same(m.tile, tile));
    if (!my.length) { setSel(null); return; }
    if (my.length === 1) { setSel(null); game.act({ k: 'play', tile, end: my[0].end }); return; }
    setSel(tile);
  };
  const ends = sel && myTurn ? moves.filter((m) => E.same(m.tile, sel)).map((m) => m.end) : null;

  const sides = st.teams ? [0, 1] : st.players.map((_, i) => i);
  const rel = (k) => (me + k) % st.n;
  const slots = st.n === 2 ? { top: rel(1) } : { left: rel(1), top: rel(2), right: rel(3) };
  const posOf = (seat) => (seat === me ? 'me' : Object.keys(slots).find((k) => slots[k] === seat));
  const last = [...st.log].reverse().find((x) => x.k === 'play');
  let msg = myTurn ? t('yourturn') : st.phase === 'play' ? t('turnof') + ' ' + nm(st.turn) : '';
  if (myTurn && last && last.gained && st.lastMove) { /* score toast handled by log */ }
  if (myTurn && !moves.length) msg += ' · ' + (canDraw ? t('pileTap') : t('pass'));
  else if (myTurn) msg += ' · ' + (ends ? t('pickEnd') : t('hint'));

  const opp = (pos) => {
    const p = slots[pos]; if (p === undefined) return null; const pl = st.players[p];
    const n = pl.hand.length;
    return (
      <div key={pos} className={'opp ' + pos + (st.turn === p && st.phase === 'play' ? ' turn' : '')}>
        <Av p={pl} i={p} turn={st.turn === p && st.phase === 'play'} />
        <span className="pn">{nm(p)}{pl.mic ? ' 🎙' : ''}</span>
        <div className="backs">{Array.from({ length: Math.min(n, 7) }, (_, i) => <Back key={i} vertical={pos === 'top'} />)}{n > 7 && <b>+{n - 7}</b>}</div>
        <span className="cnt">{n}</span>
      </div>
    );
  };

  return (
    <div className={'game ' + (portrait ? 'portrait' : 'landscape')}>
      <header className="hud">
        <button className="ibtn" onClick={() => setLeaving(true)} aria-label={t('leave')}><Icon n="back" /></button>
        <div className="scores">
          <span className="pill">{t(st.mode)} · {t('round')} {st.round}</span>
          {sides.map((x) => {
            const label = st.teams ? t('team') + ' ' + (x + 1) : nm(x);
            const mine = st.teams ? x === me % 2 : x === me;
            return <span key={x} className={'score' + (mine ? ' mine' : '')}>{label}<b>{st.scores[x]}</b></span>;
          })}
          <span className="pill">{t('target')} {st.target}</span>
          {st.drawRule && <span className="pill">{t('boneyard')} {cnt}</span>}
        </div>
        <div className="hudr">
          {snap.role !== 'solo' && (
            <>
              <button className={'ibtn ' + (snap.voice.mic ? 'live' : '')} onClick={() => game.toggleMic()} aria-label={t('mic')}><Icon n="mic" /></button>
              <button className={'ibtn ' + (snap.voice.muted ? 'off' : '')} onClick={() => game.toggleMute()} aria-label={t('mute')}><Icon n={snap.voice.muted ? 'mute' : 'vol'} /></button>
            </>
          )}
          <button className={'ibtn ' + (s.sfx ? '' : 'off')} onClick={() => set({ sfx: !s.sfx })} aria-label={t('soundT')}><Icon n={s.sfx ? 'vol' : 'mute'} /></button>
        </div>
      </header>

      {snap.away && <div className="away"><Countdown end={snap.away.end} label={'⏳ ' + (snap.away.seat != null ? nm(snap.away.seat) + ' ' : '') + t(snap.away.text)} /></div>}

      <main className={'table' + (myTurn ? ' myturn' : '')}>
        {Object.keys(slots).map(opp)}
        <Board st={st} ends={ends} onEnd={(e) => { const tile = sel; setSel(null); if (tile) game.act({ k: 'play', tile, end: e }); }} portrait={portrait} />
        <div className="msg" aria-live="polite">{msg}</div>
        {snap.emo && <div key={snap.emo.id} className={'emo pos-' + posOf(snap.emo.seat)}>{snap.emo.e}</div>}
        {snap.role !== 'solo' && <div className="emojis">{EMOJIS.map((e) => <button key={e} onClick={() => game.sendEmo(e)}>{e}</button>)}</div>}
      </main>

      <footer className="dock">
        <div className={'me' + (myTurn ? ' turn' : '')}><Av p={st.players[me]} i={me} turn={myTurn} big /><span className="pn">{nm(me)}</span></div>
        <div className="hand" key={st.round}>
          {st.players[me].hand.map((tile, i) => {
            if (!tile) return null;
            const ok = moves.some((m) => E.same(m.tile, tile));
            const on = sel && E.same(sel, tile);
            return <HandTile key={tile[0] + '-' + tile[1]} a={tile[0]} b={tile[1]} className={(ok ? 'ok ' : myTurn ? 'no ' : '') + (on ? 'sel' : '')} onClick={() => clickTile(tile)} label={tile[0] + ' ' + tile[1]} />;
          })}
        </div>
        {st.drawRule && st.phase === 'play' && (
          <button className={'pile' + (canDraw ? ' active' : '') + (cnt === 0 ? ' empty' : '')} onClick={() => canDraw && game.act({ k: 'draw' })} aria-label={t('draw')}>
            <i className="a" /><i className="b" /><i className="c" /><b>{cnt}</b>
          </button>
        )}
      </footer>

      <Over snap={snap} ctx={ctx} nm={nm} />

      {leaving && (
        <div className="modal on" onClick={() => setLeaving(false)}>
          <div className="box small" onClick={(e) => e.stopPropagation()}>
            <h2>{t('leaveConfirm')}</h2>
            <div className="row"><button className="sec" onClick={() => setLeaving(false)}>{t('stay')}</button><button onClick={() => { setLeaving(false); game.leave(); }}>{t('leave')}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
