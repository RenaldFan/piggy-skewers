export const rules = Object.freeze({
  laneCount: 4,
  laneCapacity: 11,
  initialCount: 8,
  refillFloor: 8,
  colorCount: 4,
  minExtract: 2,
  minSnap: 2,
  seedPacketSize: 6,
  structuredPacketRate: 0.4,
  bridgeManualThreshold: 5,
  bridgeSnapThreshold: 2,
  maxBridges: 2,
  maxBridgeSpawnPerTurn: 1,
  energyCapacity: 12,
  rescueClearCount: 3,
  warningCount: 10,
  criticalCount: 11,
  recoveryCount: 9,
  graceTurns: 1,
  firstBlessingTurn: 16,
  secondBlessingTurn: 36,
  bridgeEvolutionTurn: 37,
  standardRunTurns: 60,
});
export const recipes = ['三颗成糖', '跨串成糖', '单串成糖'];
export const talents = ['拉丝缓串', '拉丝充能', '拉丝弹尾'];
export const position = (j, k) => ({
  x: 195 + (j - 1.5) * 62 + 10 * Math.sin(0.58 * k - 0.8),
  y: 162 + 52 * k,
});
export const point = (s, j, k) => ({ j, k, id: s.lanes[j]?.[k]?.id });
export const playable = (s) => !s.end && !s.choice;
export const danger = (s) => s.lanes.flatMap((a, j) => (a.length === rules.criticalCount ? [j] : []));
export function tailLink(a) {
  return a.length === rules.criticalCount && !a.some((b, k) => k && b.color === a[k - 1].color);
}

function joins(s, p, q) {
  if (Math.abs(p.j - q.j) + Math.abs(p.k - q.k) !== 1) return false;
  const a = s.lanes[p.j],
    left = a[p.k],
    right = s.lanes[q.j][q.k];
  return (
    left.bridge ||
    right.bridge ||
    left.color === right.color ||
    (p.j === q.j && Math.min(p.k, q.k) === a.length - 2 && tailLink(a))
  );
}
export function extendable(s, path, q) {
  if (!q || !Number.isInteger(q.j) || !Number.isInteger(q.k) || !q.id || s.lanes[q.j]?.[q.k]?.id !== q.id)
    return false;
  const p = path.at(-1);
  return !p || (joins(s, p, q) && !path.some((t) => t.id === q.id || (t.j === q.j && p.j !== q.j)));
}
export function valid(s, path) {
  if (
    !playable(s) ||
    !Array.isArray(path) ||
    path.length < rules.minExtract ||
    path.length > rules.laneCapacity * rules.laneCount
  )
    return false;
  // Array.every would skip missing entries in a sparse gesture.
  const prefix = [];
  for (const q of path) {
    if (!extendable(s, prefix, q)) return false;
    prefix.push(q);
  }
  return true;
}
export function neighbors(s, path) {
  const { j, k } = path.at(-1);
  return [point(s, j, k - 1), point(s, j, k + 1), point(s, j - 1, k), point(s, j + 1, k)].filter((q) =>
    extendable(s, path, q)
  );
}
export function pairs(s) {
  const list = [];
  s.lanes.forEach((a, j) =>
    a.forEach((b, k) => {
      const p = point(s, j, k);
      for (const q of [point(s, j, k + 1), point(s, j + 1, k)]) if (q.id && joins(s, p, q)) list.push([p, q]);
    })
  );
  return list;
}
// A reversed path has the same gaps. Keep each set of selected IDs only once.
export function paths(s) {
  if (!playable(s)) return [];
  const list = [],
    seen = new Set();
  function visit(path) {
    if (path.length > 1) {
      const key = path
        .map((p) => p.id)
        .sort((a, b) => a - b)
        .join(',');
      if (!seen.has(key)) {
        seen.add(key);
        list.push(path);
      }
    }
    for (const q of neighbors(s, path)) visit([...path, q]);
  }
  s.lanes.forEach((a, j) => a.forEach((_, k) => visit([point(s, j, k)])));
  return list;
}
export function hit(s, pt, allow = () => true) {
  let nearest,
    min = 28.001;
  s.lanes.forEach((a, j) =>
    a.forEach((b, k) => {
      if (!allow(j, b.id)) return;
      const { x, y } = position(j, k),
        d = Math.hypot(x - pt.x, y - pt.y);
      if (d < min) {
        nearest = point(s, j, k);
        min = d;
      }
    })
  );
  return nearest;
}
// Project legal candidates onto the remaining segment. A 4px dead band at
// cell boundaries prevents toggling when a finger rests between two beads.
export function sweep(s, path, from, to, allow = () => true, notify = () => {}) {
  if (!path.length || !path.every((p) => s.lanes[p.j]?.[p.k]?.id === p.id)) return [];
  const result = path.slice(),
    dx = to.x - from.x,
    dy = to.y - from.y,
    len2 = dx * dx + dy * dy;
  if (!len2) return result;
  let cursor = 0;
  for (let i = 0; i < rules.laneCapacity * rules.laneCount; i++) {
    const prev = result.at(-2),
      last = result.at(-1),
      options = neighbors(s, result);
    if (prev) options.push(prev);
    const start = position(last.j, last.k);
    let next,
      time = 2;
    for (const p of options) {
      if (!allow(p.j, p.id)) continue;
      const { x, y } = position(p.j, p.k);
      const t = Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / len2);
      if (t <= cursor || t >= time) continue;
      const u = from.x + dx * t,
        v = from.y + dy * t,
        d = Math.hypot(x - u, y - v);
      if (d <= 28 && d + 4 < Math.hypot(start.x - u, start.y - v)) {
        next = p;
        time = t;
      }
    }
    if (!next) break;
    if (next === prev) result.pop();
    else result.push(next);
    notify(result.length, next === prev);
    cursor = time;
  }
  return result;
}
