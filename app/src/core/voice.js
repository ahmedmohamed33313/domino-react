import { CFG, STUN, hasRelay } from './config.js';

// Live voice over WebRTC. Signalling rides on the room channel; ICE servers come from config.
let ICE_TURN = [], ICE_AT = 0;
const VX = { pcs: {}, timer: null, had: false, error: '' };
const mic = { stream: null, muted: false, audio: {}, pm: new Set() };
let ctx = null; // { vid(), send(rid,msg), peers(), toast(msg), changed() }

function iceApply(arr) {
  const l = (arr || []).filter((s) => s && s.urls).map((s) => {
    const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter((u) => !/^turn:[^?]+:443$/.test(u));
    return { ...s, urls: urls.length === 1 ? urls[0] : urls };
  }).filter((s) => s.urls && (!Array.isArray(s.urls) || s.urls.length));
  if (l.length) { ICE_TURN = l; ICE_AT = Date.now(); }
}
export async function iceFetch() {
  if (CFG.TURN_URLS.length && CFG.TURN_USER) iceApply([{ urls: CFG.TURN_URLS, username: CFG.TURN_USER, credential: CFG.TURN_CRED }]);
  if (!CFG.TURN_API) return;
  try { const r = await fetch(CFG.TURN_API); if (r.ok) iceApply(await r.json()); } catch (e) { /* STUN only */ }
}
const servers = () => STUN.concat(ICE_TURN);
export const voiceInfo = () => ({ relay: ICE_TURN.length > 0, configured: hasRelay(), peers: Object.values(VX.pcs).filter((e) => e.ok).length, mic: !!mic.stream, muted: mic.muted, error: VX.error });

const send = (rid, m) => ctx && ctx.send(rid, { t: 'sig', vf: ctx.vid(), ...m });
function pcClose(rid) { const e = VX.pcs[rid]; if (e) { try { e.pc.close(); } catch (x) { /* */ } delete VX.pcs[rid]; } }
function playAudio(rid, stream) {
  let a = mic.audio[rid];
  if (!a) { a = document.createElement('audio'); a.autoplay = true; a.playsInline = true; document.body.appendChild(a); mic.audio[rid] = a; }
  a.srcObject = stream; a.muted = mic.muted || mic.pm.has(rid); a.play().catch(() => {});
}
function getPc(rid, iid, callee) {
  let e = VX.pcs[rid];
  if (e && iid && e.iid !== iid) { pcClose(rid); e = null; }
  if (e) return e;
  const pc = new RTCPeerConnection({ iceServers: servers(), iceCandidatePoolSize: 2 });
  const tr = callee ? null : pc.addTransceiver('audio', { direction: 'sendrecv' });
  e = VX.pcs[rid] = { pc, tr, rid, iid: iid || Math.random().toString(36).slice(2), t0: Date.now(), bad: 0, pend: [], ok: false, iceAt: ICE_AT };
  pc.onicecandidate = (ev) => { if (ev.candidate) { if (ev.candidate.type === 'relay') e.relay = true; send(rid, { k: 'ice', i: e.iid, c: ev.candidate }); } };
  pc.ontrack = (ev) => playAudio(rid, ev.streams && ev.streams[0] ? ev.streams[0] : new MediaStream([ev.track]));
  pc.oniceconnectionstatechange = () => { const s = pc.iceConnectionState; if (s === 'disconnected' || s === 'failed') { try { pc.restartIce(); } catch (x) { /* */ } } };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'connected') { e.bad = 0; if (!e.ok) { e.ok = true; if (VX.had && ctx) ctx.toast('voiceBack'); VX.had = true; } }
    if (ctx) ctx.changed();
  };
  if (mic.stream && tr) { const tk = mic.stream.getAudioTracks()[0]; if (tk) tr.sender.replaceTrack(tk).catch(() => {}); }
  return e;
}
async function offer(rid) {
  const e = getPc(rid), pc = e.pc;
  try { const o = await pc.createOffer(); await pc.setLocalDescription(o); send(rid, { k: 'off', i: e.iid, d: pc.localDescription }); } catch (x) { pcClose(rid); }
}
export async function signal(p) {
  if (!ctx || !ctx.vid() || !p.vf) return; const rid = p.vf;
  try {
    if (p.k === 'off') {
      const e = getPc(rid, p.i, true); await e.pc.setRemoteDescription(p.d);
      if (!e.tr) {
        e.tr = e.pc.getTransceivers().find((x) => x.receiver && x.receiver.track && x.receiver.track.kind === 'audio');
        if (e.tr) { try { e.tr.direction = 'sendrecv'; } catch (x) { /* */ } if (mic.stream) { const tk = mic.stream.getAudioTracks()[0]; if (tk) e.tr.sender.replaceTrack(tk).catch(() => {}); } }
      }
      for (const c of e.pend.splice(0)) await e.pc.addIceCandidate(c).catch(() => {});
      const a = await e.pc.createAnswer(); await e.pc.setLocalDescription(a); send(rid, { k: 'ans', i: e.iid, d: e.pc.localDescription });
    } else if (p.k === 'ans') {
      const e = VX.pcs[rid]; if (!e || e.iid !== p.i) return; await e.pc.setRemoteDescription(p.d);
      for (const c of e.pend.splice(0)) await e.pc.addIceCandidate(c).catch(() => {});
    } else if (p.k === 're') {
      if (ctx.vid() < rid) { pcClose(rid); offer(rid); }
    } else if (p.k === 'ice') {
      const e = VX.pcs[rid];
      if (!e || e.iid !== p.i) { if (!e) getPc(rid, p.i, true).pend.push(p.c); return; }
      if (e.pc.remoteDescription) await e.pc.addIceCandidate(p.c).catch(() => {}); else e.pend.push(p.c);
    }
  } catch (x) { pcClose(rid); }
}
function tick() {
  if (!ctx || !ctx.vid() || typeof RTCPeerConnection === 'undefined') return;
  const me = ctx.vid(), want = new Set(Object.values(ctx.peers() || {}).filter((x) => x && x !== me));
  for (const rid of Object.keys(VX.pcs)) if (!want.has(rid) && VX.pcs[rid].t0 < Date.now() - 20000 && me < rid) { pcClose(rid); if (mic.audio[rid]) { mic.audio[rid].remove(); delete mic.audio[rid]; } }
  for (const rid of want) {
    const e = VX.pcs[rid];
    if (!(me < rid)) { if (e) { const s2 = e.pc.connectionState; if (s2 === 'failed' || s2 === 'closed' || (s2 === 'disconnected' && ++e.bad > 2)) { pcClose(rid); send(rid, { k: 're' }); } } continue; }
    if (!e) { offer(rid); continue; }
    const st = e.pc.connectionState, age = Date.now() - e.t0;
    if (!e.ok && ICE_AT > (e.iceAt || 0) && st !== 'connected') { pcClose(rid); offer(rid); continue; }
    if (st === 'failed' || st === 'closed' || (st === 'disconnected' && ++e.bad > 2) || ((st === 'new' || st === 'connecting') && age > 14000)) { if (VX.had || age > 14000) ctx.toast('voiceRetry'); pcClose(rid); offer(rid); }
  }
}
export function start(c) { ctx = c; clearInterval(VX.timer); VX.timer = setInterval(tick, 2000); iceFetch(); }
export function stop() {
  clearInterval(VX.timer); VX.timer = null; for (const r of Object.keys(VX.pcs)) pcClose(r); VX.had = false;
  if (mic.stream) { mic.stream.getTracks().forEach((x) => x.stop()); mic.stream = null; }
  Object.values(mic.audio).forEach((a) => a.remove()); mic.audio = {}; ctx = null;
}
export const micOn = () => !!mic.stream;
export async function toggleMic() {
  VX.error = '';
  if (mic.stream) {
    mic.stream.getTracks().forEach((x) => { x.onended = null; x.stop(); }); mic.stream = null;
    for (const e of Object.values(VX.pcs)) if (e.tr) e.tr.sender.replaceTrack(null).catch(() => {});
    return 'off';
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { VX.error = 'unsupported'; return 'unsupported'; }
  try {
    mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const tk = mic.stream.getAudioTracks()[0];
    for (const e of Object.values(VX.pcs)) if (e.tr) e.tr.sender.replaceTrack(tk).catch(() => {});
    tk.onended = () => { mic.stream = null; if (ctx) ctx.changed(); };
    return 'on';
  } catch (e) { VX.error = (e && e.name) || 'error'; return e && e.name === 'NotFoundError' ? 'nomic' : 'denied'; }
}
export function toggleMute() { mic.muted = !mic.muted; Object.entries(mic.audio).forEach(([k, a]) => { a.muted = mic.muted || mic.pm.has(k); }); return mic.muted; }
export const replay = () => Object.values(mic.audio).forEach((a) => { if (a.paused && a.srcObject) a.play().catch(() => {}); });
