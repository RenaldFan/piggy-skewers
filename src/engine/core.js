import { rules, recipes, talents, playable, danger, pairs, paths, valid } from './paths.js';

export function dailySeed(date = new Date()) {
  const d = new Date(date.getTime() + 8 * 3600000);
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}
export function random(stream) {
  let t = (stream.state = (stream.state + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function packet(stream) {
  const color = () => Math.floor(random(stream) * rules.colorCount);
  if (random(stream) >= rules.structuredPacketRate)
    return Array.from({ length: rules.seedPacketSize }, color);
  const other = (c) => (c + 1 + Math.floor(random(stream) * (rules.colorCount - 1))) % rules.colorCount;
  const a = color(),
    b = other(a),
    c = other(b);
  return [a, b, c, c, b, a];
}
function stock(q) {
  while (q.colors.length < rules.refillFloor + 2) q.colors.push(...packet(q));
}
function feed(s, j) {
  const q = s.queues[j],
    bead = { id: s.nextId++, color: q.colors.shift(), bridge: false };
  s.lanes[j].unshift(bead);
  stock(q);
  return bead;
}
function ensurePair(s) {
  if (pairs(s).length) return false;
  // A deterministic swap guarantees a pair, preserving all colours, IDs and queues.
  const a = s.lanes[0],
    i = a.findIndex((b, k) => a.slice(0, k).some((u) => u.color === b.color));
  const k = a.findIndex((b) => b.color === a[i].color);
  [a[k + 1], a[i]] = [a[i], a[k + 1]];
  return true;
}
export function create(seed, daily = false) {
  const s = {
    seed: seed >>> 0,
    daily,
    lanes: [[], [], [], []],
    queues: [],
    nextId: 1,
    pointer: 0,
    turn: 0,
    score: 0,
    energy: 0,
    choice: 0,
    recipe: null,
    talent: null,
    end: null,
    rescues: 0,
    waves: 0,
    medals: 0,
    highlight: null,
  };
  for (let j = 0; j < rules.laneCount; j++) {
    const q = { state: (s.seed ^ Math.imul(j + 1, 0x9e3779b9)) >>> 0, colors: [] };
    s.queues.push(q);
    stock(q);
    for (let k = 0; k < rules.initialCount; k++) feed(s, j);
  }
  ensurePair(s);
  return s;
}
export function choose(s, index) {
  const label = (s.choice === 1 ? recipes : talents)[index];
  if (!s.choice || !Number.isInteger(index) || !label) return s;
  return { ...s, [s.choice === 1 ? 'recipe' : 'talent']: label, choice: 0 };
}
export const pointsFor = ({ H, N, E, R, X }) =>
  10 * H + 5 * (H - N) + 10 * E + 10 * Math.max(0, R - 1) + 10 * X;
export function pressure(turn, m, talent, grace) {
  if (grace || turn <= 8 || turn >= rules.standardRunTurns) return 0;
  return Math.max(
    0,
    (turn < rules.bridgeEvolutionTurn ? 1 : 2) -
      Number(m.W >= 2 || m.R >= 2) -
      Number(talent === talents[0] && m.b > 0)
  );
}
function split(s, path) {
  const lanes = s.lanes.map((a) => a.slice()),
    gaps = [],
    route = [],
    turn = s.turn + 1;
  let b = 0;
  for (const { j, k } of path) {
    if (!gaps[j]) {
      gaps[j] = { j, k, n: 0, depth: 0 };
      route.push(j);
    }
    const g = gaps[j];
    g.k = Math.min(g.k, k);
    g.n++;
    if (lanes[j][k].bridge) b++;
  }
  const m = {
    N: path.length,
    H: path.length,
    b,
    W: 0,
    R: 0,
    E: 0,
    X: 0,
    route,
    gaps,
    events: [],
    tails: [],
    turn,
  };
  for (const j of route) {
    const g = gaps[j],
      a = lanes[j];
    g.removed = a.splice(g.k, g.n);
    g.force = turn >= rules.bridgeEvolutionTurn ? b : 0;
  }
  // Each pass resolves one wave simultaneously on every still-open gap.
  for (let wave = 1; ; wave++) {
    let changed = false;
    for (const j of route) {
      const g = gaps[j],
        a = lanes[j],
        k = g.k;
      if (g.depth !== wave - 1 || k === 0 || k === a.length) continue;
      const l = a[k - 1].color,
        r = a[k].color,
        gold = l !== r;
      if (gold && !g.force) continue;
      if (gold) g.force--;
      let lo = k - 1,
        hi = k + 1;
      while (lo && a[lo - 1].color === l) lo--;
      while (hi < a.length && a[hi].color === r) hi++;
      const beads = a.splice(lo, hi - lo);
      m.events.push({ wave, j, k, lo, beads, gold });
      m.H += beads.length;
      if (!g.depth) m.R++;
      g.k = lo;
      g.depth = m.W = wave;
      m.E++;
      changed = true;
    }
    if (!changed) break;
  }
  if (b && s.talent === talents[2]) {
    for (const j of route) {
      const a = lanes[j];
      if (a.length && !a.at(-1).bridge) {
        m.tails.push({ j, bead: a.pop() });
        m.X++;
      }
    }
  }
  m.points = pointsFor(m);
  m.grace = danger(s);
  m.saved = m.grace.length > 0 && m.grace.every((j) => lanes[j].length <= rules.recoveryCount);
  m.failed = m.grace.length > 0 && !m.saved;
  m.push = pressure(turn, m, s.talent, m.grace.length);
  return { lanes, m };
}
function glaze(s, m) {
  if (
    m.b ||
    !(
      m.N >= rules.bridgeManualThreshold ||
      m.W >= rules.bridgeSnapThreshold ||
      (s.recipe === recipes[0] && m.N >= 3) ||
      (s.recipe === recipes[1] && m.route.length >= 2 && m.E) ||
      (s.recipe === recipes[2] && m.route.length === 1)
    )
  )
    return;
  if (s.lanes.reduce((sum, a) => sum + a.filter((b) => b.bridge).length, 0) >= rules.maxBridges) return;
  const order = m.gaps.filter(Boolean).sort((a, b) => b.depth - a.depth || b.k - a.k || a.j - b.j);
  for (let j = 0; j < rules.laneCount; j++) if (!m.gaps[j]) order.push({ j, k: 0 });
  for (const { j, k } of order) {
    const a = s.lanes[j];
    for (let dist = 0; dist <= a.length; dist++) {
      for (const i of [k + dist, k - dist - 1])
        if (a[i] && !a[i].bridge) {
          a[i] = { ...a[i], bridge: true };
          m.spawn = a[i].id;
          return;
        }
    }
  }
}
function supply(s, m) {
  m.incoming = s.lanes.map(() => []);
  if (m.failed || m.turn === rules.standardRunTurns) return;
  const add = (j) => m.incoming[j].push(feed(s, j));
  s.lanes.forEach((a, j) => {
    while (a.length < rules.refillFloor) add(j);
  });
  for (let n = 0; n < m.push; n++) {
    const j = s.pointer;
    add(j);
    s.pointer = (j + 1) % rules.laneCount;
    if (s.lanes[j].length === rules.criticalCount) break;
  }
}
function copyState(s, lanes) {
  return { ...s, lanes, queues: s.queues.map((q) => ({ ...q, colors: q.colors.slice() })) };
}
// Prediction and commit run the same pure transaction. No preview advances the PRNG.
export function resolve(s, path) {
  if (!valid(s, path)) return null;
  const { lanes, m } = split(s, path),
    next = copyState(s, lanes);
  next.turn = m.turn;
  next.score += m.points;
  next.waves += m.W;
  next.energy = Math.min(
    rules.energyCapacity,
    s.energy + 1 + (m.R >= 2 ? 1 : 0) + (m.b && s.talent === talents[1] ? 2 : 0)
  );
  glaze(next, m);
  const after = lanes.map((a) => a.slice());
  next.end = m.failed ? 'full' : m.turn === rules.standardRunTurns ? 'complete' : null;
  supply(next, m);
  if (!next.end) {
    m.shuffled = ensurePair(next);
    next.choice = m.turn === rules.firstBlessingTurn ? 1 : m.turn === rules.secondBlessingTurn ? 2 : 0;
  }
  capture(s, next, path, m, after);
  return { state: next, m, after };
}
export function rescue(s, j) {
  if (!playable(s) || s.energy !== rules.energyCapacity || !Number.isInteger(j) || !s.lanes[j]) return null;
  const next = { ...s, energy: 0, rescues: s.rescues + 1, lanes: s.lanes.map((a) => a.slice()) };
  const removed = next.lanes[j].splice(-rules.rescueClearCount);
  const m = {
    turn: s.turn,
    partner: true,
    j,
    removed,
    route: [j],
    H: removed.length,
    N: 0,
    b: 0,
    R: 0,
    E: 0,
    W: 0,
    X: 0,
    points: 0,
    saved: s.lanes[j].length === rules.criticalCount,
    events: [],
    incoming: [[], [], [], []],
  };
  const after = next.lanes.map((a) => a.slice());
  m.shuffled = ensurePair(next);
  capture(s, next, [], m, after);
  return { state: next, m, after };
}
function capture(s, next, path, m, after) {
  const achievements = [
    next.end === 'complete',
    m.R >= 2,
    m.R >= 3,
    m.b === 2,
    m.saved,
    m.H + m.X >= 10,
    next.score >= 5500,
    next.rescues >= 3,
  ];
  achievements.forEach((yes, i) => {
    if (yes) next.medals |= 1 << i;
  });
  const rank = Number(m.saved) * 75 + Number(m.b === 2) * 53 + m.R * 18 + m.W * 6 + m.H + m.X;
  if (!s.highlight || rank > s.highlight.rank) {
    const mini = (lanes) => lanes.map((a) => a.map((b) => b.color + (b.bridge ? 4 : 0)));
    const { turn, H, X, W, R, b, saved, partner } = m;
    next.highlight = {
      rank,
      turn,
      H,
      X,
      W,
      R,
      b,
      saved,
      partner,
      j: m.j,
      before: mini(s.lanes),
      after: mini(after),
      path: path.map((p) => [p.j, p.k]),
    };
  }
}
export function caption(h) {
  const event = [
    h.saved ? '11 颗告急，绝地翻盘' : null,
    h.b === 2 ? '双桥连龙' : null,
    h.R >= 2 ? '零一二三四'[h.R].replace('二', '双') + '串齐合' : h.W ? h.W + ' 波合缝' : null,
  ].filter(Boolean);
  return (
    '第 ' +
    h.turn +
    ' 手 · ' +
    [...event, h.partner ? '猪猪一口炫三颗' : '清掉 ' + (h.H + h.X) + ' 颗'].join(' · ')
  );
}
// Score visible actions only. In a crisis every suggested extraction must save the lane.
export function best(s) {
  let value = -Infinity,
    move = null;
  for (const path of paths(s)) {
    const { m } = split(s, path);
    if (m.failed) continue;
    const relief = m.route.reduce(
      (v, j) => v + Math.min(Math.max(0, s.lanes[j].length - 8), m.gaps[j].n) * 5,
      0
    );
    const score = m.points + relief + m.W * 4 + m.R * 3;
    if (score > value) {
      value = score;
      move = path;
    }
  }
  return move;
}
