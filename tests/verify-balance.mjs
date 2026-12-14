import assert from 'node:assert/strict';
import { pairs, paths, danger, rules } from '../src/engine/paths.js';
import { create, choose, resolve, rescue, best, random } from '../src/engine/core.js';

const count = Number(process.argv[2] || 500);
assert(Number.isInteger(count) && count >= 200 && count <= 500);
const pick = (a, rng) => a[Math.floor(random(rng) * a.length)];
const key = (path) =>
  path
    .map((p) => p.id)
    .sort((a, b) => a - b)
    .join('-');
function verify(s) {
  const beads = s.lanes.flat();
  assert(s.lanes.length === 4 && s.lanes.every((a) => a.length <= rules.laneCapacity));
  assert.equal(new Set(beads.map((b) => b.id)).size, beads.length);
  assert(beads.filter((b) => b.bridge).length <= rules.maxBridges);
  assert(beads.every((b) => b.color >= 0 && b.color < rules.colorCount));
  assert(s.energy >= 0 && s.energy <= rules.energyCapacity && danger(s).length <= 1);
  assert(Number.isSafeInteger(s.score) && s.score >= 0);
  assert(s.end || pairs(s).length > 0);
}
const paired = [];
function simulate(strategy) {
  const t = {
    strategy,
    count,
    score: 0,
    waves: 0,
    turns: 0,
    help: 0,
    generated: 0,
    continuing: 0,
    early: 0,
    stage2: 0,
    complete: 0,
  };
  for (let seed = 1; seed <= count; seed++) {
    let s = create(seed),
      rng = { state: seed ^ 0xabcdef };
    verify(s);
    while (!s.end) {
      assert(s.turn < rules.standardRunTurns);
      if (s.choice) s = choose(s, strategy === '随机' ? Math.floor(random(rng) * 3) : s.choice === 1 ? 0 : 2);
      const max = Math.max(...s.lanes.map((a) => a.length));
      if (s.energy === 12 && max >= (strategy === '高手' ? 10 : 11)) {
        s = rescue(
          s,
          s.lanes.findIndex((a) => a.length === max)
        ).state;
        t.help++;
        verify(s);
      }
      const options = pairs(s),
        old = new Set(options.map(key));
      const full = danger(s)[0];
      // Short-chain player takes an obvious adjacent pair and attends to red lanes.
      const move =
        strategy === '高手'
          ? best(s)
          : strategy === '随机'
            ? pick(paths(s), rng)
            : pick(full === undefined ? options : options.filter((p) => p.every((q) => q.j === full)), rng);
      const { state, m } = resolve(s, move);
      assert(m.H >= 2 && m.H <= 44 && m.W <= 5 && m.E <= 20);
      assert.equal(m.E, m.events.length);
      assert.equal(m.H, m.N + m.events.reduce((n, e) => n + e.beads.length, 0));
      assert.equal(state.lanes.flat().length, s.lanes.flat().length - m.H - m.X + m.incoming.flat().length);
      assert(m.incoming.every((a, j) => a.every((bead, k) => bead.color === s.queues[j].colors[k])));
      assert(!m.b || !m.spawn);
      assert(!m.failed || state.end === 'full');
      assert.equal(state.turn, s.turn + 1);
      verify(state);
      if (!state.end) {
        t.continuing++;
        if (pairs(state).some((path) => !old.has(key(path)))) t.generated++;
      }
      s = state;
    }
    t.score += s.score;
    t.waves += s.waves;
    t.turns += s.turn;
    if (strategy === '短链') paired.push({ seed, score: s.score, waves: s.waves });
    if (strategy === '高手') {
      const row = paired[seed - 1];
      assert.equal(row.seed, seed);
      row.expertScore = s.score;
      row.expertWaves = s.waves;
    }
    if (s.end === 'full' && s.turn <= 16) t.early++;
    if (s.turn > 36) t.stage2++;
    if (s.end === 'complete') t.complete++;
  }
  return {
    ...t,
    D: t.turns / (t.turns + t.help),
    G: t.generated / t.continuing,
    avgScore: t.score / count,
    avgWaves: t.waves / count,
    phaseRate: t.stage2 / count,
  };
}
const rows = ['随机', '短链', '高手'].map(simulate),
  [, short, expert] = rows;
console.table(rows);
const scoreRatio = expert.score / short.score,
  waveRatio = expert.waves / short.waves;
console.log({ scoreRatio, waveRatio });
const pairedScore = paired.reduce((v, r) => v + r.expertScore / r.score, 0) / count;
const pairedWaves = paired.reduce((v, r) => v + r.expertWaves / Math.max(1, r.waves), 0) / count;
console.log({ pairedScore, pairedWaves });
assert(short.D >= 0.9 && short.G >= 0.88);
assert(short.early === 0 && short.phaseRate >= 0.95);
assert(scoreRatio >= 2 && waveRatio >= 2);
assert(pairedScore >= 2 && pairedWaves >= 2);
