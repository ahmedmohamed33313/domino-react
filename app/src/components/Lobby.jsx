import React from 'react';
import { game } from '../store.js';
import { Icon, Av } from './Game.jsx';

export default function Lobby({ snap, ctx }) {
  const { t } = ctx; const L = snap.lobby; const host = snap.role === 'host';
  if (!L) return <div className="lobby"><div className="card center"><p>{t('conn')}</p><button className="sec" onClick={() => game.leave()}>{t('leave')}</button></div></div>;
  const cfg = L.cfg || {};
  const share = async () => {
    const url = game.inviteLink(), txt = (ctx.s.lang === 'ar' ? 'تعالى نلعب دومينو: ' : 'Join my domino game: ') + url;
    if (navigator.share) { try { await navigator.share({ title: t('title'), text: txt, url }); } catch (e) { /* cancelled */ } } else if (navigator.clipboard) { await navigator.clipboard.writeText(txt); game.notify('copied'); }
  };
  return (
    <div className="lobby">
      <div className="card">
        <h2>{t('lobby')}</h2>
        <div className="codebox" dir="ltr">{L.code}</div>
        <p className="sub">{t('share')}</p>
        <div className="row"><button className="sec" onClick={async () => { try { await navigator.clipboard.writeText(L.code); game.notify('copied'); } catch (e) { /* */ } }}><Icon n="copy" /> {t('copycode')}</button><button className="sec" onClick={share}>{t('invite')}</button></div>
        <p className="cfgline">{t(cfg.mode)} · {cfg.n === 4 ? t('p4') : t('p2')} · {t('target')} {cfg.target}</p>
        <ul className="seats">
          {L.players.map((p, i) => (
            <li key={i} className={p.empty ? 'empty' : ''}>
              <Av p={p.empty ? { name: '+' } : p} i={i} />
              <span>{p.empty ? t('empty') : p.name}{i === snap.seat ? ' (' + t('you') + ')' : ''}{p.mic ? ' 🎙' : ''}</span>
              <small>{t('seat')} {i + 1}</small>
            </li>
          ))}
        </ul>
        <div className="row"><button className="sec" disabled={!snap.voice.relay} onClick={() => game.toggleMic()}><Icon n="mic" /> {!snap.voice.relay ? t('voiceOff') : snap.voice.mic ? t('micon') : t('micoff')}</button></div>
        <p className="sub tiny">{snap.voice.relay ? t('voiceRelayOn') : t('voiceRelayOff')}</p>
        {host ? <button onClick={() => game.startOnline()}>{t('start')}</button> : <p className="sub">{t('waiting')}</p>}
        <button className="sec" onClick={() => game.leave()}>{t('leave')}</button>
      </div>
    </div>
  );
}
