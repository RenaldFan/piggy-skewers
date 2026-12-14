import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rules,
  recipes,
  talents,
  position,
  point,
  hit,
  valid,
  sweep,
  pairs,
  paths,
  danger,
  tailLink,
} from '../src/engine/paths.js';
import {
  random,
  packet,
  dailySeed,
  create,
  resolve,
  rescue,
  choose,
  best,
  pressure,
  pointsFor,
  caption,
} from '../src/engine/core.js';
import { dedication, saveKey, save, loadGame } from '../src/engine/storage.js';
import { animateTurn, frame, bufferedHit } from '../src/view/board.js';

function fixture(...rows) {
  const s = create(99);
  rows.forEach((row, j) => {
    s.lanes[j] = [...row].map((ch) => ({
      id: s.nextId++,
      color: ch >= 'a' ? ch.charCodeAt(0) - 97 : Number(ch),
      bridge: ch >= 'a',
    }));
  });
  return s;
}
const line = (s, j, k, n = 2) => Array.from({ length: n }, (_, i) => point(s, j, k + i));
const cross = (s, k, n = 2) => Array.from({ length: n }, (_, j) => point(s, j, k));
const bridges = (s) => s.lanes.flat().filter((b) => b.bridge);
const extract = (s, k = 0, n = 2) => resolve(s, line(s, 0, k, n));

test('frozen geometry and hit radius across all 44 slots', () => {
  assert(Object.isFrozen(rules));
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 11; k++) {
      const p = position(j, k);
      assert.equal(p.x, 195 + (j - 1.5) * 62 + 10 * Math.sin(0.58 * k - 0.8));
      assert.equal(p.y, 162 + 52 * k);
    }
  const s = create(6),
    p = position(0, 0);
  assert.deepEqual(hit(s, { x: p.x - 28, y: p.y }), point(s, 0, 0));
  assert.equal(hit(s, { x: p.x - 29, y: p.y }), undefined);
  assert.equal(
    hit(s, p, () => false),
    undefined
  );
});
test('paths reject stale IDs, skips, diagonals, different colors and one-bead releases', () => {
  const s = fixture('0001', '1000'),
    p = point(s, 0, 0);
  for (const path of [
    [],
    [p],
    [p, p],
    [p, point(s, 0, 2)],
    [p, point(s, 1, 1)],
    [p, point(s, 1, 0)],
    [p, { ...point(s, 0, 1), id: 1234 }],
    [p, point(s, -1, 0)],
  ])
    assert.equal(resolve(s, path), null);
  assert(valid(s, [p, point(s, 0, 1), point(s, 1, 1), point(s, 1, 2)]));
  assert(!valid(s, [p, point(s, 0, 1), point(s, 1, 1), point(s, 1, 2), point(s, 0, 2)]));
  assert(paths(s).every((a) => valid(s, a)));
});
test('two bridges permit two color changes but never repeated IDs', () => {
  const s = fixture('0b2c3');
  assert(valid(s, line(s, 0, 0, 5)));
  assert(!valid(s, [...line(s, 0, 0, 3), point(s, 0, 1)]));
  const { state, m } = extract(s, 0, 5);
  assert.equal(m.b, 2);
  assert.equal(m.spawn, undefined);
  assert(state.medals & 8);
  assert.equal(bridges(state).length, 0);
});
test('segment sweep orders hits, filters first, tolerates jitter and undoes one step', () => {
  const s = fixture('00001111', '01230123'),
    p = (k) => position(0, k);
  const a = line(s, 0, 0, 1);
  const scanned = sweep(s, a, p(0), p(7));
  assert.deepEqual(scanned, line(s, 0, 0, 4));
  const mid = { x: p(0).x, y: p(0).y + 27 };
  assert.deepEqual(sweep(s, a, p(0), mid), a);
  assert.deepEqual(sweep(s, scanned, p(3), p(2)), scanned.slice(0, -1));
  assert.deepEqual(
    sweep(s, a, p(0), position(1, 0), (j) => !j),
    a
  );
  assert.deepEqual(sweep(s, a, p(0), position(1, 0)), cross(s, 0));
  s.lanes[0][0].id++;
  assert.deepEqual(sweep(s, a, p(0), p(3)), []);
});
test('only the new seam reacts, removing full matching groups and multiple waves', () => {
  const s = fixture('3122002213', '00112233'),
    { m, after } = extract(s, 4);
  assert.deepEqual([m.N, m.H, m.W, m.R, m.E, m.points], [2, 10, 3, 1, 3, 170]);
  assert.deepEqual(
    m.events.map((e) => e.beads.length),
    [4, 2, 2]
  );
  assert.equal(after[0].length, 0);
  assert.equal(after[1].length, 8);
  assert.equal(m.incoming[0].length, 8);
  const plain = extract(fixture('00112233'));
  assert.equal(plain.m.H, 2);
  assert.equal(plain.m.points, 20);
  assert.equal(plain.m.W, 0);
});
test('automatic snap uses the base color, never spends the unused bridge', () => {
  let s = fixture('a1120231');
  s.turn = 36;
  let r = extract(s, 1);
  assert.equal(r.m.W, 0);
  assert.equal(bridges(r.state).length, 1);
  s = fixture('a1100231');
  r = extract(s, 1);
  assert.equal(r.m.H, 5);
  assert.equal(r.m.b, 0);
  assert.equal(bridges(r.state).length, 0);
});
test('40 percent structured packets, independent streams, deterministic daily replay', () => {
  const q = { state: 1 };
  let mirrored = 0;
  for (let i = 0; i < 20000; i++) {
    const structured = random({ ...q }) < 0.4;
    const a = packet(q);
    assert.equal(a.length, 6);
    assert(a.every((x) => Number.isInteger(x) && x >= 0 && x < 4));
    if (structured) {
      mirrored++;
      assert.deepEqual(a, a.slice().reverse());
      assert(a[0] !== a[1] && a[1] !== a[2]);
    }
  }
  assert(Math.abs(mirrored / 20000 - 0.4) < 0.015);
  const s = create(399);
  assert.equal(new Set(s.queues.map((q) => q.state)).size, 4);
  assert.deepEqual(s, create(399));
  assert.notDeepEqual(s, create(400));
  assert.equal(dailySeed(new Date('2026-12-13T16:00:00Z')), 20261214);
  assert.equal(dailySeed(new Date('2026-12-13T15:59:59Z')), 20261213);
});
test('previews are pure, exact, top-fed in order and never chain on refill', () => {
  const s = fixture('00000000');
  s.turn = 36;
  s.queues[0].colors.splice(0, 9, 3, 3, 3, 3, 3, 3, 3, 3, 3);
  const old = structuredClone(s),
    a = extract(s, 0, 8),
    b = extract(s, 0, 8);
  assert.deepEqual(s, old);
  assert.deepEqual(a, b);
  assert.equal(a.m.W, 0);
  assert.equal(a.m.H, 8);
  assert.equal(a.state.lanes[0].length, 9);
  for (let j = 0; j < 4; j++) {
    const items = a.m.incoming[j];
    assert.deepEqual(
      items.map((b) => b.color),
      s.queues[j].colors.slice(0, items.length)
    );
    assert.deepEqual(a.state.lanes[j].slice(0, items.length), items.slice().reverse());
  }
});
test('bridge spawns only once, at a surviving neighbor, capped and non-reproductive', () => {
  let s = fixture('00000123', '01230123'),
    r = extract(s, 0, 5);
  assert.equal(r.m.spawn, s.lanes[0][5].id);
  assert.equal(bridges(r.state).length, 1);
  assert.equal(r.after[0].length, 3);
  assert.equal(bridges(s).length, 0);
  s = fixture('00000123', 'ab230123');
  assert.equal(extract(s, 0, 5).m.spawn, undefined);
  s = fixture('a0000123');
  s.recipe = recipes[0];
  assert.equal(extract(s, 0, 5).m.spawn, undefined);
  s = fixture('31200213');
  assert(extract(s, 3).m.spawn);
  s = fixture('00001231');
  assert.equal(extract(s, 0, 4).m.spawn, undefined);
});
test('turn 37 alternates gold and natural waves on every participating lane', () => {
  // Remove the bridge at k=3 and the red neighbor. First 1 vs 2, then 0 vs 0, then 3 vs 1.
  const s = fixture('301a2013', '30102013');
  s.turn = 35;
  assert.equal(resolve(s, cross(s, 3)).m.W, 0);
  s.turn = 36;
  const { m, after } = resolve(s, cross(s, 3));
  assert.deepEqual([m.b, m.W, m.R, m.E, m.H], [1, 2, 2, 4, 10]);
  assert.deepEqual(
    m.events.map((e) => [e.wave, e.gold]),
    [
      [1, true],
      [1, true],
      [2, false],
      [2, false],
    ]
  );
  assert.deepEqual(
    after.slice(0, 2).map((a) => a.length),
    [3, 3]
  );
  assert.equal(m.spawn, undefined);
});
test('two golden passes consume entire unlike blocks and leave unrelated lanes intact', () => {
  const s = fixture('3011ab2230', '01230123');
  s.turn = 36;
  const r = extract(s, 4);
  assert.equal(r.m.b, 2);
  assert.equal(r.m.W, 2);
  assert.deepEqual(
    r.m.events.map((e) => e.beads.length),
    [4, 2]
  );
  assert.equal(r.after[0].length, 2);
  assert.deepEqual(r.after[1], s.lanes[1]);
});
test('synchronized resonance counts events and waves separately, throttles only once', () => {
  for (const n of [2, 3, 4]) {
    const s = fixture(...Array(n).fill('12021301'));
    s.turn = 36;
    const { m, state } = resolve(s, cross(s, 2, n));
    assert.deepEqual([m.W, m.R, m.E, m.H, m.push, state.energy], [2, n, 2 * n, 5 * n, 1, 2]);
    assert.equal(m.points, 10 * 5 * n + 5 * 4 * n + 10 * 2 * n + 10 * (n - 1));
    assert(state.medals & 2);
    assert.equal(!!(state.medals & 4), n >= 3);
  }
});
test('all three recipes and negative boundary cases', () => {
  let s = fixture('00013213');
  s.recipe = recipes[0];
  assert(!extract(s).m.spawn);
  assert(extract(s, 0, 3).m.spawn);
  s = fixture('10230123', '20230123');
  s.recipe = recipes[1];
  assert(resolve(s, cross(s, 1)).m.spawn);
  assert(!resolve(s, cross(s, 2)).m.spawn);
  s = fixture('00120312', '00120312');
  s.recipe = recipes[2];
  assert(extract(s).m.spawn);
  assert(!resolve(s, cross(s, 0)).m.spawn);
});
test('slow, charge and tail modifiers apply only to manual bridge use', () => {
  const s = fixture('a0123021', '0012301b');
  s.turn = 16;
  s.talent = talents[0];
  assert.equal(extract(s).m.push, 0);
  s.talent = talents[1];
  assert.equal(extract(s).state.energy, 3);
  s.energy = 11;
  assert.equal(extract(s).state.energy, 12);
  s.talent = talents[2];
  const { m, after } = resolve(s, cross(s, 0));
  assert.deepEqual([m.X, m.H, m.points], [1, 2, 30]);
  assert(after[1].at(-1).bridge);
  assert.equal(after[0].length, 6);
  const r = resolve(s, line(s, 1, 0));
  assert.equal(r.m.X, 0);
  assert.equal(r.m.push, 1);
  assert.equal(pointsFor({ N: 5, H: 17, E: 6, R: 3, X: 4 }), 350);
});
test('pressure boundaries, rotating pointer and immediate stop at first full lane', () => {
  const m = { W: 0, R: 0, b: 0 };
  assert.deepEqual(
    [1, 8, 9, 36, 37, 59, 60].map((k) => pressure(k, m, null, false)),
    [0, 0, 1, 1, 2, 2, 0]
  );
  assert.equal(pressure(37, { W: 2, R: 3, b: 2 }, talents[0], false), 0);
  assert.equal(pressure(16, { W: 2, R: 2, b: 1 }, talents[0], false), 0);
  assert.equal(pressure(37, m, null, true), 0);
  const s = fixture('00120123', '0123012301', '0123012301');
  s.turn = 36;
  s.pointer = 1;
  const { state } = extract(s);
  assert.deepEqual(danger(state), [1]);
  assert.equal(state.pointer, 2);
  assert.equal(state.lanes[2].length, 10);
  assert.equal(state.end, null);
});
test('temporary tail link does not repaint, recovery to nine pauses pressure', () => {
  const s = fixture('01230123012');
  s.turn = 41;
  assert(tailLink(s.lanes[0]));
  assert(!tailLink(s.lanes[0].slice(1)));
  assert(!valid(s, line(s, 0, 0)));
  const { m, state } = extract(s, 9);
  assert(m.saved && !m.failed);
  assert.equal(state.lanes[0].length, 9);
  assert.equal(m.push, 0);
  assert.deepEqual(state.lanes[0], s.lanes[0].slice(0, 9));
  assert(!tailLink(state.lanes[0]));
  assert(state.medals & 16);
  assert(resolve(s, best(s)).m.saved);
  assert(!tailLink(fixture('00123012301').lanes[0]));
});
test('one removed on a red lane is insufficient. Retain score and highlight, skip supply', () => {
  const s = fixture('01230123012', '01230123');
  s.turn = 15;
  const r = resolve(s, cross(s, 0));
  assert.equal(r.state.end, 'full');
  assert(r.m.failed);
  assert.equal(r.state.score, 20);
  assert.equal(r.state.choice, 0);
  assert.equal(r.state.lanes[1].length, 7);
  assert.equal(r.state.highlight.path.length, 2);
  assert.equal(resolve(r.state, cross(r.state, 0)), null);
});
test('partner requires twelve, eats last three including bridges, never takes a turn', () => {
  const s = fixture('0123012301a');
  s.turn = 37;
  s.energy = 11;
  assert.equal(rescue(s, 0), null);
  s.energy = 12;
  s.rescues = 2;
  const r = rescue(s, 0);
  assert(r.m.saved);
  assert.equal(r.state.energy, 0);
  assert.equal(r.state.turn, 37);
  assert.deepEqual(r.state.lanes[0], s.lanes[0].slice(0, 8));
  assert.equal(r.state.pointer, s.pointer);
  assert.equal(r.state.score, 0);
  assert.equal(r.state.rescues, 3);
  assert(r.state.medals & 128);
  assert.equal(r.state.highlight.j, 0);
  assert.equal(rescue(r.state, 0), null);
});
test('free shuffle preserves inventory and queue when the board has no pair', () => {
  const s = fixture('01230123', '12301230', '23012301', '30123012');
  s.energy = 12;
  assert.equal(pairs(s).length, 0);
  const r = rescue(s, 0);
  assert(r.m.shuffled);
  assert(pairs(r.state).length);
  const sorted = (a) => a.flat().sort((a, b) => a.id - b.id);
  assert.deepEqual(sorted(r.state.lanes), sorted(r.after));
  assert.deepEqual(s.queues, r.state.queues);
  assert.equal(r.state.turn, 0);
});
test('blessings appear on 16 and 36 only, block moves and persist across choice', () => {
  let s = create(42),
    turns = [];
  while (!s.end) {
    const r = resolve(s, best(s));
    s = r.state;
    if (s.choice) {
      turns.push(s.turn);
      assert.equal(resolve(s, pairs(s)[0]), null);
      assert.equal(rescue(s, 0), null);
      assert.equal(choose(s, 4), s);
      s = choose(s, 1);
    }
    if (s.turn === 60) {
      assert.deepEqual(r.after, s.lanes);
      assert.equal(r.m.incoming.flat().length, 0);
    }
  }
  assert.deepEqual(turns, [16, 36]);
  assert.equal(s.recipe, recipes[1]);
  assert.equal(s.talent, talents[1]);
  assert.equal(s.end, 'complete');
  assert(s.medals & 1);
});
test('highlight has true before, route and pre-feed result. Medal threshold is inclusive', () => {
  const s = fixture('00120312');
  s.turn = 59;
  s.score = 5480;
  const r = extract(s),
    h = r.state.highlight;
  assert.equal(r.state.score, 5500);
  assert(r.state.medals & 64);
  assert.deepEqual(h.before[0], [0, 0, 1, 2, 0, 3, 1, 2]);
  assert.deepEqual(h.path, [
    [0, 0],
    [0, 1],
  ]);
  assert.deepEqual(h.after[0], [1, 2, 0, 3, 1, 2]);
  assert.match(caption(h), /60 手.*2 颗/);
  s.score--;
  assert(!(extract(s).state.medals & 64));
});
test('per-lane timelines are independent and leave untouched lanes ready', () => {
  const s = fixture('31200213', '00120312'),
    r = extract(s, 3),
    ui = { fx: [], anim: [] };
  animateTurn(ui, s, r, 0);
  assert.equal(ui.anim[1], undefined);
  assert.deepEqual(
    ui.anim[0].frames.map((f) => f.at),
    [0, 95, 205, 315]
  );
  assert(frame(ui.anim[0], 120));
  assert.equal(frame(ui.anim[0], ui.settle), null);
  const next = resolve(r.state, line(r.state, 1, 0));
  animateTurn(ui, r.state, next, 70);
  assert.equal(ui.anim[0].t, 0);
  assert.equal(ui.anim[1].t, 70);
  const restored = { fx: [], anim: [] };
  animateTurn(restored, r.state, next, 70);
  assert(Number.isFinite(restored.settle));
  assert(restored.settle > 70);
});
test('checksum, independent save corruption recovery and unavailable storage', () => {
  const map = new Map(),
    store = { setItem: (k, v) => map.set(k, v), getItem: (k) => map.get(k) };
  const data = { game: create(22), medals: 3, record: 120, muted: false };
  assert.equal(save(store, data), 2);
  assert.equal(map.size, 2);
  map.set(saveKey, '{}');
  assert.deepEqual(loadGame(store), data);
  save(store, data);
  map.set(saveKey + '_backup', 'bad');
  assert.deepEqual(loadGame(store), data);
  map.set(saveKey, map.get(saveKey).replace('120', '121'));
  assert.equal(loadGame(store).game, null);
  assert.equal(save(null, data), 0);
  assert.equal(loadGame(null).game, null);
});
test('custom note has a whitelist and code-point limits', () => {
  assert.deepEqual(dedication('?from=&to='), {
    from: '猪猪',
    to: '兔兔',
    note: '今晚的第一串甜，留给最爱的你。',
  });
  const n = dedication('?note=' + encodeURIComponent('莓'.repeat(60)) + '&from=<script>&to=%00%22');
  assert.equal(n.note.length, 48);
  assert.equal(n.from, 'script');
  assert.equal(n.to, '兔兔');
});
test('100 ms buffer uses the moving ID and cancels a vanished target', () => {
  const s = fixture('00120312');
  s.turn = 59;
  const r = extract(s),
    ui = { fx: [], anim: [] };
  animateTurn(ui, s, r, 0);
  assert.equal(bufferedHit(ui.anim[0], 0, position(0, 0), 0), null);
  const selected = bufferedHit(ui.anim[0], 0, position(0, 2), 0);
  assert.deepEqual(selected.q, point(r.state, 0, 0));
  assert.equal(selected.ready, 95);
  s.turn = 0;
  animateTurn(ui, s, extract(s), 120);
  assert.equal(bufferedHit(ui.anim[0], 0, position(0, 4), 190), null);
  const falling = frame(ui.anim[0], 261).at(-1);
  const lock = bufferedHit(ui.anim[0], 0, position(0, falling.k), 261);
  assert.equal(lock.q.id, falling.b.id);
});
test('pressure waits for another lane to finish without stopping the hand', () => {
  const s = fixture('31200213', '00120312', '01230123');
  s.turn = 8;
  s.pointer = 3;
  const r = extract(s, 3),
    ui = { anim: [], fx: [] };
  animateTurn(ui, s, r, 0);
  const prior = ui.anim[0];
  const next = resolve({ ...r.state, pointer: 0 }, line(r.state, 1, 0));
  animateTurn(ui, r.state, next, 60);
  assert.equal(ui.anim[0].previous, prior);
  assert.equal(ui.anim[1].t, 60);
  assert.deepEqual(frame(ui.anim[0], 95), frame(prior, 95));
  assert.equal(ui.anim[0].t, prior.duration);
});
test('natural matches cost no gold. The next mismatch can trigger another natural match', () => {
  const s = fixture('012ab230');
  s.turn = 36;
  const { m } = extract(s, 3);
  assert.deepEqual(
    m.events.map((e) => e.gold),
    [false, true, false]
  );
  assert.equal(m.H, 8);
});
test('deepest gap is preferred over a shallow seam, regardless of gesture direction', () => {
  const s = fixture('31012230', '21012031');
  const a = resolve(s, cross(s, 2)),
    b = resolve(s, cross(s, 2).reverse());
  assert.deepEqual(
    a.m.gaps.map((g) => g.depth),
    [1, 2]
  );
  assert.equal(a.m.spawn, s.lanes[1][5].id);
  assert.equal(a.m.spawn, b.m.spawn);
});
test('a turn-60 rescue must still save every critical lane', () => {
  const s = fixture('01230123012', '01230123012');
  s.turn = 59;
  const r = extract(s, 9);
  assert.equal(r.state.end, 'full');
  assert.equal(r.state.medals & 1, 0);
  const q = resolve(s, [...line(s, 0, 9), ...line(s, 1, 9).reverse()]);
  assert.equal(q.state.end, 'complete');
  assert(q.m.saved);
  assert(q.state.medals & 1);
  assert(q.state.medals & 16);
});
test('a missing or replaced gesture element cannot remove the new occupant', () => {
  const s = fixture('00000000');
  const a = line(s, 0, 0, 3);
  delete a[1];
  assert.equal(resolve(s, a), null);
  const b = line(s, 0, 0, 2);
  const next = resolve(s, b).state;
  assert.equal(resolve(next, b), null);
  assert.equal(resolve(next, new Array(3)), null);
});
