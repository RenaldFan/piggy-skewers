import { rules, position, hit, sweep, playable, danger } from './engine/paths.js';
import { create, dailySeed, best, resolve, rescue, choose, caption } from './engine/core.js';
import { dedication, loadGame, save } from './engine/storage.js';
import { Synth } from './audio/synth.js';
import { use, rect, label, ink, cream } from './view/art.js';
import { cover } from './view/stall.js';
import { home, shelf, blessing, finish } from './view/pages.js';
import { animateTurn, bufferedHit, board } from './view/board.js';

const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d', { alpha: false });
const stage = document.getElementById('stage');
const now = () => performance.now();
let storage;
try {
  storage = window.localStorage;
} catch {}
const data = loadGame(storage),
  synth = new Synth(data.muted);
const ui = {
  data,
  names: dedication(location.search),
  screen: data.game && data.inside ? 'board' : 'home',
  path: [],
  preview: null,
  fx: [],
  anim: [],
  settle: 0,
  aim: false,
  target: -1,
  hint: null,
  idle: now(),
  taps: 0,
  lastTap: 0,
  secret: false,
  gesture: null,
  bubble: null,
  toast: null,
};
const persist = () => save(storage, data);
function scene(t = now()) {
  if (ui.screen !== 'board') return ui.screen;
  if (t >= ui.settle) {
    if (data.game.end) return 'finish';
    if (data.game.choice) return 'choice';
  }
  return 'board';
}
function draw(t = now()) {
  const page = scene(t);
  if (page === 'home') home(ui, t);
  else if (page === 'shelf') shelf(ui, t);
  else if (page === 'finish') finish(ui, t);
  else {
    ui.fx = ui.fx.filter((f) => t - f.t < 1300);
    if (!ui.hint && !ui.aim && !ui.gesture && playable(data.game) && t - ui.idle >= 3000 && t >= ui.settle)
      ui.hint = best(data.game);
    board(ui, t);
    if (page === 'choice') blessing(data.game, t);
  }
  if (ui.toast && ui.toast.until > t) {
    rect(38, 689, 314, 39, 18, ink, cream, 1.5);
    label(ui.toast.text, 195, 709, 16, cream);
  }
  if (canvas.dataset.page !== page) {
    canvas.dataset.page = page;
    canvas.setAttribute(
      'aria-label',
      {
        home: '猪猪串串贴，开始串串，今日共串，记忆小橱窗',
        board: '连划相邻同色小猪，松手抽取',
        choice: '选择一份祝福',
        finish: '今日名场面，重玩或复制战绩',
        shelf: '夜市记忆小橱窗',
      }[page]
    );
  }
}
function resize() {
  const box = stage.getBoundingClientRect(),
    scale = Math.min(box.width / 390, box.height / 844);
  canvas.style.width = 390 * scale + 'px';
  canvas.style.height = 844 * scale + 'px';
  const px = Math.min(4, Math.max(1, devicePixelRatio * scale));
  canvas.width = Math.round(390 * px);
  canvas.height = Math.round(844 * px);
  use(ctx);
  ctx.setTransform(canvas.width / 390, 0, 0, canvas.height / 844, 0, 0);
  draw();
}
function clearInput() {
  ui.path = [];
  ui.preview = null;
  ui.hint = null;
  ui.gesture = null;
  ui.idle = now();
  ui.target = -1;
}
function navigate(screen) {
  clearInput();
  Object.assign(ui, {
    screen,
    secret: false,
    taps: 0,
    aim: false,
    bubble: null,
    toast: null,
    anim: [],
    fx: [],
    settle: 0,
  });
  data.inside = screen === 'board';
  persist();
  draw();
}
function start(seed, daily = false) {
  if (seed === undefined) {
    seed = crypto.getRandomValues(new Uint32Array(1))[0];
    if (seed === data.game?.seed) seed = (seed + 1) >>> 0;
  }
  if (data.game && data.game.daily !== daily) data.other = data.game;
  data.game = create(seed, daily);
  data.beaten = false;
  navigate('board');
}
function enter(daily) {
  const current = data.game?.daily === daily ? data.game : data.other;
  if (current && !current.end && (!daily || current.seed === dailySeed())) {
    if (current !== data.game) [data.game, data.other] = [current, data.game];
    navigate('board');
  } else start(daily ? dailySeed() : undefined, daily);
}
function commit(result, began) {
  if (!result) return;
  const old = data.game,
    { state: s, m } = result;
  data.game = s;
  data.medals |= s.medals;
  const record = data.record > 0 && !data.beaten && s.score > data.record;
  if (record) data.beaten = true;
  data.record = Math.max(data.record, s.score);
  persist();
  const t = now();
  ui.commitMs = t - began;
  ui.aim = false;
  clearInput();
  animateTurn(ui, old, result, t);
  synth.play(
    m,
    s.lanes.some((a, j) => a.length >= 10 && a.length > old.lanes[j].length)
  );
  const text = m.saved
    ? '差一颗就串满，神救场！'
    : m.b === 2
      ? '两颗彩虹糖连成龙啦！'
      : m.R === 4
        ? '四条串一起合上啦！'
        : m.R === 3
          ? '三条串齐响，太神啦！'
          : m.R === 2
            ? '两根串一起合上啦！'
            : m.H + m.X >= 10
              ? '一口气串掉 ' + (m.H + m.X) + ' 颗！'
              : record
                ? '刷新个人纪录啦！'
                : '';
  ui.bubble = text ? { text, until: t + 1210 } : null;
}
async function copyScore() {
  const s = data.game;
  const text =
    ui.names.from +
    '，快看' +
    ui.names.to +
    '的《猪猪串串贴》！' +
    (s.daily ? '今日共串 ' + s.seed + '，' : '') +
    s.turn +
    ' 手拿下 ' +
    s.score +
    ' 分。' +
    caption(s.highlight) +
    '！';
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {}
    box.remove();
    if (!copied) {
      window.prompt('长按复制高光战绩', text);
      return;
    }
  }
  ui.toast = { text: '已复制，发给' + ui.names.from + '看看吧！', until: now() + 1500 };
}
function action(p) {
  const page = scene(),
    s = data.game;
  const inside = (x, y, w, h) => Math.abs(p.x - x) <= w / 2 && Math.abs(p.y - y) <= h / 2;
  if (page === 'home') {
    if (ui.secret) return 'secret';
    if (inside(360, 35, 53, 55)) return 'mute';
    if (inside(291, 385, 139, 218)) return 'bunny';
    if (inside(195, 588, 282, 72)) return 'play';
    if (inside(195, 668, 229, 55)) return 'daily';
    if (inside(195, 769, 349, 94)) return 'shelf';
  } else if (page === 'shelf') {
    if (inside(354, 75, 55, 55) || inside(195, 760, 247, 65)) return 'home';
  } else if (page === 'finish') {
    if (inside(354, 48, 50, 50)) return 'home';
    if (inside(195, 660, 280, 64)) return 'new';
    if (inside(195, 731, 276, 56)) return 'retry';
    if (inside(195, 798, 276, 54)) return 'copy';
  } else if (page === 'choice') {
    for (let i = 0; i < 3; i++) if (inside(73 + i * 122, 457, 115, 251)) return 'pick' + i;
  } else {
    if (inside(365, 32, 49, 58)) return 'mute';
    if (inside(25, 32, 49, 58)) return 'home';
    if (!playable(s)) return '';
    if (inside(62, 791, 108, 99)) return 'pig';
    return ui.aim ? 'aim' : 'path';
  }
  return '';
}
function tap(key) {
  const s = data.game;
  if (key === 'mute') {
    data.muted = synth.toggle();
    persist();
  }
  if (key === 'bunny') {
    if (now() - ui.lastTap > 1150) ui.taps = 0;
    ui.lastTap = now();
    ui.secret = ++ui.taps >= 5;
    synth.select(ui.taps);
  } else ui.taps = 0;
  if (key === 'secret') ui.secret = false;
  if (key === 'play' || key === 'daily') enter(key === 'daily');
  if (key === 'home' || key === 'shelf') navigate(key);
  if (key === 'new') start();
  if (key === 'retry') start(s.seed, s.daily);
  if (key === 'copy') copyScore();
  if (key.startsWith('pick')) {
    data.game = choose(s, Number(key.at(-1)));
    persist();
    synth.chord(0);
    ui.bubble = null;
  }
  draw();
}
function coords(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * 390) / r.width, y: ((e.clientY - r.top) * 844) / r.height };
}
function aimAt(p) {
  if (p.y < 87 || p.y > 740 || p.x < 50 || p.x > 340) return -1;
  const k = Math.max(0, Math.min(10, (p.y - 162) / 52));
  return Math.max(0, Math.min(3, Math.round((p.x - position(0, k).x) / 62)));
}
function free(j, t) {
  const a = ui.anim[j];
  return !a || t >= a.t + a.duration;
}
function begin(p, t, g) {
  const s = data.game;
  const q = hit(s, p, (j) => free(j, t));
  if (q) {
    ui.path = [q];
    synth.select(1);
    return;
  }
  for (let j = 0; j < 4; j++) {
    if (free(j, t)) continue;
    g.pending = bufferedHit(ui.anim[j], j, p, t);
    if (g.pending) return;
  }
}
function drag(g, p, t) {
  if (g.pending) {
    g.pending.moves.push(p);
    return;
  }
  if (g.key === 'path' && ui.path.length) {
    const before = ui.path;
    ui.path = sweep(
      data.game,
      before,
      g.last,
      p,
      (j) => free(j, t),
      (n, back) => synth.select(n, back)
    );
    if (before.at(-1)?.id !== ui.path.at(-1)?.id) ui.preview = resolve(data.game, ui.path);
  } else if ((g.key === 'pig' || g.key === 'aim') && ui.aim) ui.target = aimAt(p);
  g.last = p;
}
function release(g, p) {
  if (g.pending) {
    g.end = p;
    return;
  }
  const began = now();
  drag(g, p, began);
  const key = g.key,
    route = ui.path,
    target = ui.target;
  clearInput();
  if (key === 'path') commit(resolve(data.game, route), began);
  else if (key === 'pig' || key === 'aim') {
    if (ui.aim && target >= 0) commit(rescue(data.game, target), began);
    else if (key === 'aim' || g.wasAiming) ui.aim = false;
  } else if (key && key === action(p)) tap(key);
  draw();
}
function flush(t) {
  const g = ui.gesture,
    pending = g?.pending;
  if (!pending || pending.ready > t) return;
  const { q, moves } = pending;
  g.pending = null;
  if (data.game.lanes[q.j]?.[q.k]?.id !== q.id) {
    clearInput();
    return;
  }
  ui.path = [q];
  synth.select(1);
  for (const p of moves) drag(g, p, t);
  if (g.end) release(g, g.end);
}
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  flush(now());
  if (ui.gesture) return;
  canvas.setPointerCapture(e.pointerId);
  const p = coords(e),
    key = action(p);
  if (key !== 'mute') synth.wake();
  clearInput();
  ui.bubble = null;
  const g = (ui.gesture = { id: e.pointerId, key, last: p, wasAiming: ui.aim });
  if (key === 'pig' && data.game.energy === rules.energyCapacity) ui.aim = true;
  if (key === 'aim') ui.target = aimAt(p);
  if (key === 'path') begin(p, now(), g);
  draw();
});
canvas.addEventListener('pointermove', (e) => {
  const g = ui.gesture;
  if (!g || g.id !== e.pointerId || g.end) return;
  for (const sample of e.getCoalescedEvents?.() || []) drag(g, coords(sample), now());
  drag(g, coords(e), now());
});
canvas.addEventListener('pointerup', (e) => {
  const g = ui.gesture;
  if (g?.id === e.pointerId && !g.end) release(g, coords(e));
});
function cancel() {
  clearInput();
  ui.aim = false;
}
canvas.addEventListener('pointercancel', cancel);
window.addEventListener('blur', cancel);
function loop() {
  const t = now();
  flush(t);
  draw(t);
  requestAnimationFrame(loop);
}
if (location.hash === '#cover') {
  canvas.width = canvas.height = 960;
  canvas.style.width = canvas.style.height = '960px';
  cover(ctx);
  canvas.dataset.page = 'cover';
} else {
  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(loop);
}
