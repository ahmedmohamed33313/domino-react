import E from './engine.js';
import { openChan } from './channel.js';
import * as VX from './voice.js';
import { hasOnline } from './config.js';

// Game controller. Pure JS (no React). The UI subscribes and renders a snapshot.
// Roles: solo (local), host (authoritative, bots + guests), guest (renders the host's view).
let G = fresh();
let botTimer = null, snap = null, version = 0;
const subs = new Set();
let notice = null, toastSeq = 0, emo = null, banner = null, lastLang = 'ar';

function fresh() { return { role: 'solo', seat: 0, st: null, net: null, cfg: null, peers: {}, lobby: false, lobbyView: null, code: '' }; }
const randCode = () => { const c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let r = ''; for (let i = 0; i < 5; i++) r += c[Math.floor(Math.random() * c.length)]; return r; };
const myToken = () => { let k = null; try { k = sessionStorage.getItem('dm_tok'); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('dm_tok', k); } } catch (e) { k = 'tok' + Math.random(); } return k; };

function build() {
  const st = G.st;
  let screen = 'home';
  if (G.role !== 'solo' && !st && (G.lobby || G.lobbyView || G.joined || G.role === 'host')) screen = 'lobby';
  if (G.role === 'host' && G.lobby) screen = 'lobby';
  if (st && !G.lobby) screen = 'game';
  let away = null;
  if (G.reconnecting) away = { text: 'reconn', end: G.rcAt + 30000 };
  else if (st && st.away) away = { seat: st.away.seat, text: 'dropped', end: G.role === 'guest' ? (G.awayAt || Date.now()) + st.away.left : st.away.until };
  const lobby = G.role === 'host' && G.st && G.lobby
    ? { players: G.st.players.map((p) => ({ name: p.name, type: p.type, empty: !!p.empty, mic: p.mic, av: p.av })), code: G.code, cfg: G.cfg }
    : G.lobbyView ? { ...G.lobbyView } : null;
  return {
    v: ++version, screen, role: G.role, seat: G.seat, st, lobby, code: G.code, peers: G.peers,
    away, banner, notice, emo, toastId: toastSeq,
    voice: { ...VX.voiceInfo() },
  };
}
export const getSnap = () => snap || (snap = build());
export const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
function emit() { snap = build(); subs.forEach((f) => f()); }
export function notify(key) { notice = { key, id: ++toastSeq }; emit(); }
export function clearNotice() { notice = null; }

// ---------- host / solo control
function hostSend() {
  if (G.role === 'guest') return;
  if (G.role === 'host') for (const c of Object.values(G.net.conns)) {
    if (c.open) c.send({ t: 'state', v: { ...E.view(G.st, c.seat), peers: G.peers, away: G.st.away ? { seat: G.st.away.seat, left: Math.max(0, G.st.away.until - Date.now()) } : null } });
  }
  emit();
}
function hostDrive() {
  clearTimeout(botTimer);
  const st = G.st;
  if (!st || st.phase !== 'play' || st.away) return;
  const p = st.turn, pl = st.players[p];
  const legal = E.legalMoves(st, p);
  if (!legal.length && st.drawRule && st.boneyard.length) { if (pl.type === 'bot') botTimer = setTimeout(() => { E.draw(st, p); hostSend(); hostDrive(); }, 700); return; }
  if (pl.type === 'bot') {
    botTimer = setTimeout(() => {
      const a = E.botMove(st, p);
      if (a.k === 'draw') E.draw(st, p); else E.play(st, p, a.tile, a.end);
      hostSend(); hostDrive();
    }, 900 + Math.random() * 700);
  }
}
export function act(a) {
  if (G.role === 'guest') { G.net.conn.send({ t: 'act', a }); return; }
  hostApply(G.seat, a);
}
function hostApply(seat, a) {
  const st = G.st; if (!st || st.phase !== 'play' || st.turn !== seat || st.away) return;
  if (a.k === 'play') E.play(st, seat, a.tile, a.end); else if (a.k === 'draw') E.draw(st, seat);
  hostSend(); hostDrive();
}
export function newRound() {
  if (G.role === 'guest') return;
  const st = G.st;
  if (st.phase === 'matchOver') { const old = st.players; G.st = E.newMatch({ ...G.cfg, names: old.map((p) => p.name), types: old.map((p) => p.type) }); G.st.players.forEach((p, i) => { p.av = old[i].av; }); }
  E.startRound(G.st); E.settle(G.st); hostSend(); hostDrive();
}

// ---------- solo
export function startSolo(opts) {
  leaveQuiet();
  const { name, cfg, lang, av } = opts; lastLang = lang;
  const names = [name, 'Hassan', 'Mona', 'Karim'].slice(0, cfg.n);
  if (lang === 'ar') { names[1] = 'حسن'; if (cfg.n === 4) { names[2] = 'منى'; names[3] = 'كريم'; } }
  G = { ...fresh(), role: 'solo', cfg, st: E.newMatch({ ...cfg, names, types: ['human', 'bot', 'bot', 'bot'] }) };
  G.st.players[0].av = av || null;
  E.startRound(G.st); E.settle(G.st); hostSend(); hostDrive();
}

// ---------- voice glue
function voiceCtx() {
  return {
    vid: () => G.vid, peers: () => G.peers,
    send: (rid, m) => G.net && G.net.chan && G.net.chan.send(rid, m),
    toast: (k) => notify(k), changed: () => emit(),
  };
}
function initVoice() {
  if (!G.net || !G.net.chan) return;
  G.vid = G.role === 'host' ? 'H' : G.net.chan.id;
  VX.start(voiceCtx());
  if (G.role === 'host') { G.peers[0] = 'H'; if (G.lobby) lobbyBroadcast(); else hostSend(); }
  else if (G.net.conn) G.net.conn.send({ t: 'vid', vid: G.vid });
}
export async function toggleMic() {
  if (G.role === 'solo') return;
  const r = await VX.toggleMic();
  if (G.role === 'guest') G.net.conn.send({ t: 'mic', on: VX.micOn() }); else if (G.st) { G.st.players[G.seat].mic = VX.micOn(); if (G.lobby) lobbyBroadcast(); else hostSend(); }
  notify(r === 'on' ? 'micOn' : r === 'off' ? 'micOff' : r === 'nomic' ? 'micNone' : r === 'unsupported' ? 'micUnsup' : 'micDenied');
}
export function toggleMute() { VX.toggleMute(); emit(); }
export function sendEmo(e) {
  if (G.role === 'guest') G.net.conn.send({ t: 'emo', e }); else if (G.role === 'host') emoRelay(G.seat, e);
}
function showEmo(seat, e) { emo = { seat, e, id: ++toastSeq }; emit(); }
function emoRelay(origin, e) { showEmo(origin, e); for (const [s, c] of Object.entries(G.net.conns)) if (+s !== origin && c.open) c.send({ t: 'emo', seat: origin, e }); }

// ---------- host room
export function hostRoom(opts) {
  leaveQuiet();
  opts = opts || {};
  const { cfg, name, lang, av } = opts; lastLang = lang || lastLang;
  const code = opts.code || randCode();
  const names = new Array(cfg.n).fill(null); names[0] = name;
  const types = new Array(cfg.n).fill('bot'); types[0] = 'human';
  const st = E.newMatch({ ...cfg, names: names.map((n, i) => n || (lastLang === 'ar' ? 'كمبيوتر ' : 'CPU ') + i), types });
  st.players.forEach((p, i) => { if (i > 0) p.empty = true; });
  st.players[0].av = av || null;
  const myG = G = { ...fresh(), role: 'host', cfg, code, autostart: !!opts.auto, st, net: { conns: {}, byCid: {}, chan: null }, lobby: true, seen: {}, hid: Math.random().toString(36).slice(2), opts };
  const chan = G.net.chan = openChan(code, true, (p) => {
    if (p.t === 'sig') { VX.signal(p); return; }
    if (G !== myG) return;
    if (p.t === 'announce') {
      if (G.autostart && G.lobby && p.hid < G.hid && !Object.keys(G.net.conns).length) {
        const c0 = G.code, o = G.opts; leave(); setTimeout(() => joinRoom(c0, { quick: true, name: o.name, lang: o.lang, av: o.av, onFail: () => hostRoom(o), onFull: o.onFull }), 200);
      }
      return;
    }
    const cid = p.from;
    if (p.t === 'hello') {
      const conn = { cid, open: true, peer: p.vid || null, seat: null, send: (m) => chan.send(cid, m), close() { conn.open = false; } };
      G.net.byCid[cid] = conn; onHello(conn, p); return;
    }
    const conn = G.net.byCid[cid]; if (!conn || conn.seat == null || G.net.conns[conn.seat] !== conn) return;
    const seat = conn.seat; G.seen[seat] = Date.now();
    if (p.t === 'act') hostApply(seat, p.a);
    else if (p.t === 'mic') { G.st.players[seat].mic = !!p.on; if (G.lobby) lobbyBroadcast(); else hostSend(); }
    else if (p.t === 'vid') { conn.peer = p.vid; G.peers[seat] = p.vid; if (G.lobby) lobbyBroadcast(); else hostSend(); }
    else if (p.t === 'emo') emoRelay(seat, p.e);
    else if (p.t === 'bye') { conn.bye = true; dropSeat(seat, conn, true); }
  }, () => { if (G === myG) emit(); });
  initVoice();
  emit();
  if (opts.auto) G.quickTimer = setInterval(() => { if (G !== myG) { clearInterval(myG.quickTimer); return; } chan.send('*', { t: 'announce', hid: G.hid }); }, 2000);
  if (opts.auto) G.autoT = setTimeout(() => { if (G === myG && G.lobby && G.st.players.some((q, i) => i > 0 && !q.empty)) startOnline(); }, 20000);
  G.hb = setInterval(() => {
    if (G !== myG) { clearInterval(myG.hb); return; }
    chan.send('*', { t: 'hb' });
    for (const [s, c] of Object.entries(G.net.conns)) if (Date.now() - (G.seen[s] || 0) > 15000) { c.close(); dropSeat(+s, c, false); }
  }, 3000);
}
function onHello(conn, m) {
  const st = G.st, tok = String(m.token || '');
  let seat = tok ? st.players.findIndex((p, i) => i > 0 && p.token === tok) : -1;
  if (seat >= 0) {
    const old = G.net.conns[seat]; if (old && old !== conn) { old.bye = true; try { old.close(); } catch (e) { /* */ } }
    conn.seat = seat; G.net.conns[seat] = conn; G.peers[seat] = conn.peer; G.seen[seat] = Date.now();
    st.players[seat].type = 'human';
    if (st.away && st.away.seat === seat) { delete st.away; clearTimeout(G.awayTimer); }
    st.players[seat].empty = false; conn.send({ t: 'welcome', seat, cfg: G.cfg });
    if (G.lobby) lobbyBroadcast(); else { hostSend(); hostDrive(); } return;
  }
  if (!G.lobby) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
  seat = st.players.findIndex((p, i) => i > 0 && p.empty);
  if (seat < 0) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
  conn.seat = seat; G.net.conns[seat] = conn; G.peers[seat] = conn.peer; G.seen[seat] = Date.now();
  const p = st.players[seat]; p.empty = false; p.type = 'human'; p.token = tok || Math.random().toString(36).slice(2);
  p.name = String(m.name || '').slice(0, 16) || 'Guest ' + seat; p.av = m.av ? String(m.av).slice(0, 4) : null;
  conn.send({ t: 'welcome', seat, cfg: G.cfg });
  lobbyBroadcast();
  if (G.autostart && st.players.every((q) => !q.empty)) setTimeout(() => { if (G.lobby) startOnline(); }, 2500);
}
function dropSeat(seat, conn, deliberate) {
  const st = G.st; if (G.net.conns[seat] === conn) delete G.net.conns[seat]; delete G.peers[seat];
  const p = st.players[seat]; p.mic = false;
  if (G.lobby) { p.empty = true; lobbyBroadcast(); return; }
  if (st.phase === 'matchOver') { p.type = 'bot'; hostSend(); return; }
  if (deliberate) return forfeit(seat);
  if (st.away) return;
  st.away = { seat, until: Date.now() + 30000 };
  clearTimeout(botTimer); clearTimeout(G.awayTimer);
  G.awayTimer = setTimeout(() => forfeit(seat), 30000);
  hostSend();
}
function forfeit(seat) {
  const st = G.st; clearTimeout(G.awayTimer); delete st.away;
  const p = st.players[seat]; p.type = 'bot'; p.token = null;
  if (st.phase === 'matchOver') { hostSend(); return; }
  if (st.n === 2) { const stay = 1 - seat; st.phase = 'matchOver'; st.matchWinner = E.sideOf(st, stay); st.roundResult = { type: 'forfeit', winner: stay, points: 0, left: seat }; hostSend(); return; }
  hostSend(); hostDrive();
}
function lobbyBroadcast() {
  for (const c of Object.values(G.net.conns)) c.send({ t: 'lobby', players: G.st.players.map((p) => ({ name: p.name, type: p.type, empty: !!p.empty, mic: p.mic, av: p.av })), peers: G.peers, cfg: G.cfg, code: G.code });
  emit();
}
export function startOnline() {
  if (G.role !== 'host' || !G.lobby) return;
  G.lobby = false;
  G.st.players.forEach((p) => { if (p.empty) { p.type = 'bot'; delete p.empty; } });
  E.startRound(G.st); E.settle(G.st); hostSend(); hostDrive();
}

// ---------- guest
export function joinRoom(codeArg, jopts) {
  leaveQuiet();
  jopts = jopts || {};
  const code = String(codeArg || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code) { notify('nocode'); return; }
  lastLang = jopts.lang || lastLang;
  const name = jopts.name || 'Guest', av = jopts.av || null;
  const myG = G = { ...fresh(), role: 'guest', net: { conns: {}, chan: null, conn: null }, code, jopts, joined: false, lastHost: Date.now(), t0: Date.now() };
  const chan = G.net.chan = openChan(code, false, (m) => { if (m.t === 'sig') { VX.signal(m); return; } onGuestMsg(myG, m); }, () => {});
  G.vid = chan.id;
  G.net.conn = { open: true, send: (m) => chan.send('H', m) };
  initVoice();
  const hello = () => chan.send('H', { t: 'hello', name, token: myToken(), av, vid: G.vid || null });
  const lim = jopts.quick ? 4500 : 9000;
  banner = { text: 'joining', end: Date.now() + lim }; emit();
  G.helloT = setInterval(() => {
    if (G !== myG) { clearInterval(myG.helloT); return; }
    if (myG.joined) { clearInterval(myG.helloT); return; }
    if (Date.now() - myG.t0 > lim) {
      clearInterval(myG.helloT); const up = chan.up(); const jf = jopts.onFail; banner = null;
      if (jf) { G.leaving = true; chan.close(); return jf(); }
      leave(); notify(up ? 'noroom2' : 'neterr'); return;
    }
    if (chan.ready()) hello();
  }, 1200);
  setTimeout(() => { if (G === myG && chan.ready()) hello(); }, 400);
  G.watch = setInterval(() => {
    if (G !== myG) { clearInterval(myG.watch); return; }
    if (!myG.joined || myG.leaving) return;
    if (myG.net && myG.net.conn) myG.net.conn.send({ t: 'hb2' });
    const silent = Date.now() - myG.lastHost;
    if (silent > 10000 && !myG.reconnecting) { myG.reconnecting = true; myG.rcAt = Date.now(); emit(); }
    if (myG.reconnecting) {
      if (Date.now() - myG.rcAt > 32000) { clearInterval(myG.watch); myG.leaving = true; leave(); notify('hostleft'); return; }
      if (chan.ready()) hello();
    }
  }, 2500);
}
function onGuestMsg(g, m) {
  if (G !== g) return;
  g.lastHost = Date.now();
  if (g.reconnecting && ['state', 'welcome', 'hb', 'lobby'].includes(m.t)) { g.reconnecting = false; emit(); }
  if (m.t === 'full') { clearInterval(g.helloT); banner = null; const jf = g.jopts && (g.jopts.onFull || g.jopts.onFail); if (jf) { g.leaving = true; g.net.chan.close(); return jf(); } leave(); notify('full'); }
  else if (m.t === 'hostbye') { g.leaving = true; leave(); notify('hostleft'); }
  else if (m.t === 'welcome') {
    if (!g.joined) { g.joined = true; banner = null; clearInterval(g.helloT); const conn = g.net.conn; clearInterval(g.ping); g.ping = setInterval(() => conn.send({ t: 'ping' }), 3000); }
    g.seat = m.seat; g.cfg = m.cfg; emit();
  }
  else if (m.t === 'lobby') { G.peers = m.peers; G.lobbyView = m; G.cfg = m.cfg; G.code = m.code || G.code; if (G.st) G.lobby = false; emit(); }
  else if (m.t === 'state') { G.st = m.v; G.peers = m.v.peers || G.peers; G.awayAt = Date.now(); emit(); }
  else if (m.t === 'emo') { if (m.seat !== G.seat) showEmo(m.seat, m.e); }
}
export function quickMatch(o, k) {
  k = k || 0; if (k > 4) { notify('noroom2'); return; }
  const cfg = o.cfg; const code = 'Q' + (cfg.mode === 'egy' ? 'E' : 'F') + cfg.n + cfg.target + 'X' + k;
  const opts = { ...o, code, auto: true, onFull: () => quickMatch(o, k + 1) };
  joinRoom(code, { ...o, quick: true, onFull: () => quickMatch(o, k + 1), onFail: () => setTimeout(() => hostRoom(opts), Math.random() * 1100) });
}
export const inviteLink = () => location.origin + location.pathname + '?room=' + G.code;

// ---------- leave
function leaveQuiet() {
  if (!G) return;
  clearTimeout(botTimer); clearTimeout(G.awayTimer); clearInterval(G.hb); clearInterval(G.ping); clearInterval(G.helloT); clearInterval(G.watch); clearInterval(G.quickTimer); clearTimeout(G.autoT);
  G.leaving = true; banner = null;
  try { if (G.role === 'host' && G.net) for (const c of Object.values(G.net.conns)) c.send({ t: 'hostbye' }); } catch (e) { /* */ }
  try { if (G.role === 'guest' && G.net && G.net.conn && G.net.chan && G.net.chan.ready()) G.net.conn.send({ t: 'bye' }); } catch (e) { /* */ }
  const ch = G.net && G.net.chan; VX.stop();
  if (ch) setTimeout(() => { try { ch.close(); } catch (e) { /* */ } }, 250);
  G = fresh();
}
export function leave() { leaveQuiet(); emit(); }
export const onlineAvailable = hasOnline;
