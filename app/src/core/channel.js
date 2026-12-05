import { CFG } from './config.js';

// Minimal Phoenix/Supabase Realtime broadcast client with queueing and auto-reconnect.
export function openChan(code, host, onmsg, onstat) {
  const topic = 'realtime:dm-' + code, id = 'c' + Math.random().toString(36).slice(2, 10);
  let ws = null, ref = 1, joined = false, dead = false, everUp = false, queue = [], hbT = null, retry = 0;
  const raw = (p) => { try { ws.send(JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: p }, ref: String(++ref) })); } catch (e) { /* ignore */ } };
  const c = {
    id, up: () => everUp, ready: () => joined,
    send(to, m) { const p = { ...m, to, from: id }; if (!joined) { if (queue.length < 50) queue.push(p); return; } raw(p); },
    close() { dead = true; clearInterval(hbT); try { ws.close(); } catch (e) { /* ignore */ } },
  };
  function connect() {
    if (dead) return;
    try { ws = new WebSocket(CFG.SUPABASE_URL.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + CFG.SUPABASE_KEY + '&vsn=1.0.0'); } catch (e) { setTimeout(connect, 2000); return; }
    const mine = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: 'j1', join_ref: 'j1' }));
      clearInterval(hbT);
      hbT = setInterval(() => { try { mine.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); } catch (e) { /* ignore */ } }, 20000);
    };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.event === 'phx_reply' && m.ref === 'j1') {
        if (m.payload && m.payload.status === 'ok') { joined = true; everUp = true; retry = 0; const q = queue; queue = []; q.forEach(raw); onstat('up'); } else onstat('error');
      } else if (m.event === 'broadcast' && m.topic === topic) {
        const p = m.payload && m.payload.payload; if (!p || p.from === id) return;
        if (p.to === id || p.to === '*' || (p.to === 'H' && host)) onmsg(p);
      }
    };
    ws.onclose = () => { if (ws !== mine) return; joined = false; clearInterval(hbT); if (!dead) { onstat('down'); setTimeout(connect, Math.min(4000, 400 * ++retry)); } };
    ws.onerror = () => {};
  }
  connect();
  return c;
}
