import React from 'react';
import E from '../core/engine.js';
import { game } from '../store.js';
import { MiniTile } from './Tile.jsx';

export default function Over({ snap, ctx, nm }) {
  const { t } = ctx; const st = snap.st;
  if (st.phase === 'play' || !st.roundResult) return null;
  const r = st.roundResult, match = st.phase === 'matchOver', host = snap.role !== 'guest';
  const won = match && E.sideOf(st, snap.seat) === st.matchWinner;
  return (
    <div className="modal on over">
      <div className="box">
        {match ? (
          <>
            <div className="trophy"><svg viewBox="0 0 64 64" fill="none"><path d="M20 10h24v14a12 12 0 0 1-24 0z" fill="url(#gold)" /><path d="M20 14h-8c0 9 4 13 9 14M44 14h8c0 9-4 13-9 14" stroke="#e8b94a" strokeWidth="3" strokeLinecap="round" /><rect x="28" y="34" width="8" height="10" fill="#d9a637" /><rect x="20" y="44" width="24" height="7" rx="2" fill="url(#gold)" /></svg></div>
            <h2>{won ? t('youWon') : t('matchover')}</h2>
            <p className="sub">{st.teams ? t('team') + ' ' + (st.matchWinner + 1) : nm(st.matchWinner)} {t('won')}</p>
          </>
        ) : <h2>{t('roundover')}</h2>}
        {r.type === 'out' && <p>{nm(r.winner)} {t('out')} · +{r.points} {t('pts')}{r.play ? ' (+' + r.play + ')' : ''}</p>}
        {r.type === 'block' && <p>{t('blocked')}: {r.winner == null ? t('tie') : nm(r.winner) + ' +' + r.points + ' ' + t('pts')}</p>}
        {r.type === 'forfeit' && <p>{nm(r.left)} {t('leftgame')} · {nm(r.winner)} {t('won')}</p>}
        {r.type === 'target' && <p>{nm(r.winner)} +{r.play}</p>}
        {r.hands && (
          <div className="reveal">
            {st.players.map((p, i) => (
              <div key={i} className="rv"><small>{nm(i)}</small><div className="mini">{(r.hands[i] || []).length ? r.hands[i].map((x) => <MiniTile key={x[0] + '-' + x[1]} a={x[0]} b={x[1]} />) : '—'}</div></div>
            ))}
          </div>
        )}
        <div className="finalscores">{(st.teams ? [0, 1] : st.players.map((_, i) => i)).map((x) => <span key={x}>{st.teams ? t('team') + ' ' + (x + 1) : nm(x)} <b>{st.scores[x]}</b></span>)}</div>
        <div className="row">
          {host ? <button onClick={() => game.newRound()}>{match ? t('again') : t('next')}</button> : <p className="sub">{t('waiting')}</p>}
          <button className="sec" onClick={() => game.leave()}>{t('home')}</button>
        </div>
      </div>
    </div>
  );
}
