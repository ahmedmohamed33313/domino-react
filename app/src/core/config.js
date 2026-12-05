// All deploy-time settings come from Vite env vars (see .env.example). Nothing secret is committed.
const env = import.meta.env;
const list = (s) => (s ? String(s).split(',').map((x) => x.trim()).filter(Boolean) : []);

export const CFG = {
  // Realtime relay for online rooms (Supabase Realtime broadcast). Moves travel over this WebSocket,
  // so online games work without TURN. TURN is only needed for live voice chat.
  SUPABASE_URL: env.VITE_SUPABASE_URL || '',
  SUPABASE_KEY: env.VITE_SUPABASE_ANON_KEY || '',
  // Option A (recommended): a URL that returns an ICE server array as JSON.
  //   Metered: https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=KEY
  //   or your own proxy that keeps the key server side (see server/turn-proxy.js).
  TURN_API: env.VITE_TURN_API_URL || '',
  // Option B: static TURN credentials.
  TURN_URLS: list(env.VITE_TURN_URLS),
  TURN_USER: env.VITE_TURN_USERNAME || '',
  TURN_CRED: env.VITE_TURN_CREDENTIAL || '',
};

export const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const hasRelay = () => !!(CFG.TURN_API || (CFG.TURN_URLS.length && CFG.TURN_USER));
export const hasOnline = () => !!(CFG.SUPABASE_URL && CFG.SUPABASE_KEY);
