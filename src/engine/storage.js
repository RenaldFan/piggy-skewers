import { rules, recipes, talents } from './paths.js';

export const saveKey = 'piggy_skewers_v1';
function digest(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function save(store, data) {
  const payload = JSON.stringify(data),
    encoded = JSON.stringify({ v: 1, hash: digest(payload), payload });
  let copies = 0;
  for (const key of [saveKey, saveKey + '_backup']) {
    try {
      store.setItem(key, encoded);
      copies++;
    } catch {
      /* Keep playing in private browsing. */
    }
  }
  return copies;
}
const within = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
function intact(s) {
  if (
    !within(s.seed, 0xffffffff) ||
    !within(s.turn, 60) ||
    !within(s.pointer, 3) ||
    !within(s.energy, 12) ||
    !within(s.score, 1e8) ||
    !within(s.choice, 2) ||
    !within(s.medals, 255) ||
    ![null, 'full', 'complete'].includes(s.end) ||
    ![null, ...recipes].includes(s.recipe) ||
    ![null, ...talents].includes(s.talent) ||
    s.lanes.length !== 4 ||
    s.queues.length !== 4
  )
    return false;
  const beads = s.lanes.flat();
  return (
    s.lanes.every((a) => Array.isArray(a) && a.length <= rules.laneCapacity && (s.end || a.length >= 5)) &&
    beads.every((b) => within(b.color, 3) && within(b.id, s.nextId - 1) && typeof b.bridge === 'boolean') &&
    new Set(beads.map((b) => b.id)).size === beads.length &&
    beads.filter((b) => b.bridge).length <= 2 &&
    s.queues.every(
      (q) => within(q.state, 0xffffffff) && q.colors.length >= 10 && q.colors.every((c) => within(c, 3))
    )
  );
}
export function loadGame(store) {
  for (const key of [saveKey, saveKey + '_backup']) {
    try {
      const { v, hash, payload } = JSON.parse(store.getItem(key));
      if (v !== 1 || hash !== digest(payload)) continue;
      const data = JSON.parse(payload);
      if (
        within(data.medals, 255) &&
        within(data.record, 1e8) &&
        (!data.game || intact(data.game)) &&
        (!data.other || intact(data.other))
      )
        return data;
    } catch {
      /* Try the independent copy. */
    }
  }
  return { game: null, record: 0, medals: 0, muted: false };
}
export function dedication(search) {
  const params = new URLSearchParams(search);
  function clean(key, n, fallback) {
    const text = (params.get(key) || '')
      .normalize('NFC')
      .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}]/gu, '')
      .replace(/[^\p{L}\p{N} ，。！？、·～…“”‘’!,.?\-]/gu, '')
      .trim();
    return [...text].slice(0, n).join('') || fallback;
  }
  return {
    from: clean('from', 8, '猪猪'),
    to: clean('to', 8, '兔兔'),
    note: clean('note', 48, '今晚的第一串甜，留给最爱的你。'),
  };
}
