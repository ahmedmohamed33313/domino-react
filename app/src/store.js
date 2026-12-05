import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import * as game from './core/game.js';
import { makeT } from './core/t.js';
import { setSfx } from './core/sfx.js';

export const AVS = ['🦁', '🐯', '🦊', '🐼', '🐸', '🦄', '🐙', '🦉', '🐲', '🦅', '🐺', '🐧', '🦈', '🐻', '🐱', '👑'];
export const BOARDS = ['classic', 'neon', 'wood', 'ocean', 'candy'];
export const TILES = ['ivory', 'ebony', 'sky', 'cb'];
const DEF = { lang: 'ar', board: 'classic', tiles: 'ivory', light: false, sfx: true, name: '', av: 0, tut: false, cfg: { mode: 'egy', n: 2, target: 101, difficulty: 'normal' }, stats: { played: 0, wins: 0, streak: 0, best: 0 } };
const KEY = 'dmr_settings';
function load() { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { return { ...DEF }; } }

export function useSettings() {
  const [s, setS] = useState(load);
  const set = useCallback((patch) => setS((o) => { const n = { ...o, ...(typeof patch === 'function' ? patch(o) : patch) }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) { /* */ } return n; }), []);
  useEffect(() => {
    const h = document.documentElement;
    h.lang = s.lang; h.dir = s.lang === 'ar' ? 'rtl' : 'ltr'; h.dataset.board = s.board; h.dataset.tiles = s.tiles; h.dataset.mode = s.light ? 'light' : 'dark';
    setSfx(s.sfx);
  }, [s.lang, s.board, s.tiles, s.light, s.sfx]);
  const t = makeT(s.lang);
  return { s, set, t };
}
export function useGame() { return useSyncExternalStore(game.subscribe, game.getSnap); }
export { game };
