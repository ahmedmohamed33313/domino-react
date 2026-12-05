const E = (function (root) {
  const E = {};
  const pips = (t) => t[0] + t[1];
  const isDouble = (t) => t[0] === t[1];
  E.pips = pips; E.isDouble = isDouble;

  E.allTiles = function () {
    const r = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) r.push([a, b]);
    return r;
  };
  E.shuffle = function (arr, rnd) {
    rnd = rnd || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const same = (x, y) => x[0] === y[0] && x[1] === y[1];
  E.same = same;

  // cfg: {mode:'egy'|'fives', n:2|4, target, names:[], types:[], difficulty}
  E.newMatch = function (cfg) {
    const n = cfg.n;
    const teams = n === 4;
    const st = {
      mode: cfg.mode, n, teams, target: cfg.target,
      difficulty: cfg.difficulty || 'normal',
      players: [], scores: teams ? [0, 0] : new Array(n).fill(0),
      round: 0, phase: 'idle', lastWinner: null, log: [], turn: 0, mustLead: null,
      layout: null, boneyard: [], roundResult: null, matchWinner: null,
      drawRule: !(cfg.mode === 'egy' && n === 4),
      spinnerOn: cfg.mode === 'fives', lastMove: null,
    };
    for (let i = 0; i < n; i++) st.players.push({ name: cfg.names[i], type: cfg.types[i] || 'bot', hand: [], seat: i, mic: false });
    return st;
  };
  const sideOf = (st, p) => (st.teams ? p % 2 : p);
  E.sideOf = sideOf;

  E.startRound = function (st, rnd) {
    st.round += 1;
    const tiles = E.shuffle(E.allTiles(), rnd);
    let per = 7;
    if (st.mode === 'fives' && st.n === 4) per = 5;
    for (let i = 0; i < st.n; i++) st.players[i].hand = tiles.splice(0, per);
    st.boneyard = st.drawRule ? tiles : [];
    st.layout = { center: null, L: [], R: [], U: [], D: [], spinner: null };
    st.phase = 'play'; st.roundResult = null; st.lastMove = null;
    // who leads
    let leader = null, lead = null;
    const winnerOpens = st.mode === 'egy' && st.lastWinner !== null && st.round > 1;
    if (winnerOpens) { leader = st.lastWinner; lead = null; }
    else {
      let best = -1;
      for (let i = 0; i < st.n; i++) for (const t of st.players[i].hand) if (isDouble(t) && t[0] > best) { best = t[0]; leader = i; lead = t; }
      if (!lead) {
        let bp = -1;
        for (let i = 0; i < st.n; i++) for (const t of st.players[i].hand) {
          const k = pips(t) * 10 + Math.max(t[0], t[1]);
          if (k > bp) { bp = k; leader = i; lead = t; }
        }
      }
    }
    st.turn = leader; st.mustLead = lead ? [lead[0], lead[1]] : null;
    st.log.push({ k: 'round', n: st.round, p: leader });
    return st;
  };

  // ---- layout helpers
  const armBase = (L, arm) => {
    if (arm === 'L') return L.center[0];
    if (arm === 'R') return L.center[1];
    const sp = spinnerTile(L); return sp ? sp[0] : null;
  };
  function spinnerTile(L) {
    if (!L.spinner) return null;
    if (L.spinner.at === 'C') return L.center;
    const e = L[L.spinner.at][L.spinner.idx]; return e;
  }
  E.spinnerOpen = function (L) {
    if (!L.spinner) return false;
    const s = L.spinner;
    if (s.at === 'C') return L.L.length > 0 && L.R.length > 0;
    return L[s.at].length > s.idx + 1;
  };
  E.availableArms = function (L) {
    if (!L.center) return [];
    const a = ['L', 'R'];
    if (E.spinnerOpen(L)) a.push('U', 'D');
    return a;
  };
  E.endNum = function (L, arm) {
    const arr = L[arm];
    return arr.length ? arr[arr.length - 1][1] : armBase(L, arm);
  };
  E.endsSum = function (L) {
    if (!L.center) return 0;
    const cdbl = isDouble(L.center);
    if (cdbl && !L.L.length && !L.R.length) return L.center[0] * 2;
    let sum = 0;
    for (const arm of E.availableArms(L)) {
      const arr = L[arm];
      if (arr.length) {
        const t = arr[arr.length - 1];
        sum += t[0] === t[1] ? t[1] * 2 : t[1];
      } else if (arm === 'L' || arm === 'R') {
        sum += cdbl ? L.center[0] * 2 : armBase(L, arm);
      }
    }
    return sum;
  };

  E.legalMoves = function (st, p) {
    const L = st.layout, hand = st.players[p].hand, out = [];
    if (!L.center) {
      for (const t of hand) {
        if (st.mustLead && !same(t, st.mustLead)) continue;
        out.push({ tile: t, end: 'C' });
      }
      return out;
    }
    const arms = E.availableArms(L);
    for (const t of hand) for (const arm of arms) {
      const n = E.endNum(L, arm);
      if (t[0] === n || t[1] === n) out.push({ tile: t, end: arm });
    }
    return out;
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  E.clone = clone;

  function applyToLayout(L, tile, end, spinnerOn) {
    if (end === 'C') {
      L.center = [tile[0], tile[1]];
      if (isDouble(tile) && spinnerOn) L.spinner = { at: 'C', idx: 0 };
      return;
    }
    const n = E.endNum(L, end);
    const entry = tile[0] === n ? [tile[0], tile[1]] : [tile[1], tile[0]];
    L[end].push(entry);
    if (isDouble(tile) && spinnerOn && !L.spinner && (end === 'L' || end === 'R')) L.spinner = { at: end, idx: L[end].length - 1 };
  }
  // preview score of a move
  E.previewScore = function (st, tile, end) {
    const L = clone(st.layout); applyToLayout(L, tile, end, st.spinnerOn);
    const s = E.endsSum(L);
    return st.mode === 'fives' && s > 0 && s % 5 === 0 ? s : 0;
  };

  const roundTo5 = (x) => Math.round(x / 5) * 5;
  function handTotal(st, p) { return st.players[p].hand.reduce((a, t) => a + pips(t), 0); }

  function addScore(st, p, pts) { st.scores[sideOf(st, p)] += pts; }
  function checkMatch(st) {
    let best = -1, bi = -1;
    st.scores.forEach((s, i) => { if (s >= st.target && s > best) { best = s; bi = i; } });
    if (bi >= 0) { st.phase = 'matchOver'; st.matchWinner = bi; return true; }
    return false;
  }

  E.play = function (st, p, tile, end) {
    if (st.phase !== 'play' || st.turn !== p) return { ok: false, err: 'turn' };
    const mv = E.legalMoves(st, p).find((m) => same(m.tile, tile) && m.end === end);
    if (!mv) return { ok: false, err: 'illegal' };
    const hand = st.players[p].hand;
    const idx = hand.findIndex((t) => same(t, tile));
    const t = hand.splice(idx, 1)[0];
    applyToLayout(st.layout, t, end, st.spinnerOn);
    st.mustLead = null;
    st.lastMove = { p, tile: t, end };
    let gained = 0;
    if (st.mode === 'fives') {
      const s = E.endsSum(st.layout);
      if (s > 0 && s % 5 === 0) { gained = s; addScore(st, p, s); }
    }
    st.log.push({ k: 'play', p, tile: t, end, gained });
    if (gained && checkMatch(st)) { st.roundResult = { type: 'target', winner: p, points: 0, play: gained }; return { ok: true }; }
    if (hand.length === 0) { finishOut(st, p, gained); return { ok: true }; }
    st.turn = (p + 1) % st.n;
    E.settle(st);
    return { ok: true };
  };

  function finishOut(st, p, gained) {
    let others = 0;
    for (let i = 0; i < st.n; i++) if (sideOf(st, i) !== sideOf(st, p)) others += handTotal(st, i);
    let pts = st.mode === 'fives' ? roundTo5(others) : others;
    addScore(st, p, pts);
    st.lastWinner = p;
    st.roundResult = { type: 'out', winner: p, points: pts, play: gained, hands: st.players.map((x) => x.hand.slice()) };
    st.log.push({ k: 'out', p, pts });
    st.phase = 'roundOver';
    checkMatch(st);
  }

  E.draw = function (st, p) {
    if (st.phase !== 'play' || st.turn !== p || !st.drawRule || !st.boneyard.length) return { ok: false };
    if (E.legalMoves(st, p).length) return { ok: false, err: 'havemove' };
    st.players[p].hand.push(st.boneyard.pop());
    st.log.push({ k: 'draw', p });
    E.settle(st);
    return { ok: true };
  };

  // auto-pass players that cannot move, detect blocked rounds
  E.settle = function (st) {
    let guard = 0;
    while (st.phase === 'play' && guard++ < 10) {
      const p = st.turn;
      if (E.legalMoves(st, p).length) return;
      if (st.drawRule && st.boneyard.length) return; // must draw
      // pass
      st.log.push({ k: 'pass', p });
      let anyone = false;
      for (let i = 0; i < st.n; i++) if (E.legalMoves(st, i).length) { anyone = true; break; }
      if (!anyone && !(st.drawRule && st.boneyard.length)) { finishBlocked(st); return; }
      st.turn = (p + 1) % st.n;
    }
  };

  function finishBlocked(st) {
    const tot = st.players.map((_, i) => handTotal(st, i));
    const min = Math.min(...tot);
    const holders = tot.map((v, i) => (v === min ? i : -1)).filter((i) => i >= 0);
    const sides = new Set(holders.map((i) => sideOf(st, i)));
    let res = { type: 'block', winner: null, points: 0, hands: st.players.map((x) => x.hand.slice()) };
    if (sides.size === 1) {
      const w = holders[0];
      let others = 0, mine = 0;
      for (let i = 0; i < st.n; i++) (sideOf(st, i) === sideOf(st, w) ? (mine += tot[i]) : (others += tot[i]));
      let pts = st.mode === 'fives' ? roundTo5(Math.max(0, others - mine)) : others;
      addScore(st, w, pts);
      res.winner = w; res.points = pts; st.lastWinner = w;
    } else { st.lastWinner = null; }
    st.roundResult = res; st.phase = 'roundOver';
    st.log.push({ k: 'block', winner: res.winner, pts: res.points });
    checkMatch(st);
  }

  // ---- bot
  E.botMove = function (st, p) {
    const moves = E.legalMoves(st, p);
    if (!moves.length) return { k: 'draw' };
    const hand = st.players[p].hand;
    const easy = st.difficulty === 'easy';
    if (easy && Math.random() < 0.5) { const m = moves[Math.floor(Math.random() * moves.length)]; return { k: 'play', tile: m.tile, end: m.end }; }
    let best = null, bs = -1e9;
    for (const m of moves) {
      let s = 0;
      const L = clone(st.layout); applyToLayout(L, m.tile, m.end, st.spinnerOn);
      const sum = E.endsSum(L);
      if (st.mode === 'fives') {
        if (sum > 0 && sum % 5 === 0) s += sum * 3;
        // avoid leaving opponent easy fives: mild penalty if sum is near multiple
        s += pips(m.tile) * 0.5;
      } else {
        s += pips(m.tile) * 1.2;
        if (isDouble(m.tile)) s += 2;
      }
      // keep flexibility: count tiles matching new ends
      for (const arm of E.availableArms(L)) {
        const v = E.endNum(L, arm);
        for (const t of hand) if (!same(t, m.tile) && (t[0] === v || t[1] === v)) s += 0.8;
      }
      s += Math.random() * (easy ? 4 : 0.6);
      if (s > bs) { bs = s; best = m; }
    }
    return { k: 'play', tile: best.tile, end: best.end };
  };

  E.view = function (st, seat) {
    const v = clone(st);
    v.players.forEach((pl, i) => { if (i !== seat) pl.hand = pl.hand.map(() => null); });
    v.boneyardN = st.boneyard.length; v.boneyard = [];
    if (v.roundResult && v.roundResult.hands) { /* revealed at round end */ }
    v.seat = seat;
    return v;
  };
  return E;
})({});
export default E;
