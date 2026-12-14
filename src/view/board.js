import {
  c,
  ink,
  cream,
  gold,
  rose,
  tau,
  group,
  fade,
  paint,
  path,
  oval,
  dot,
  rect,
  grad,
  glow,
  label,
  spark,
  heart,
  sweet,
  fork,
  pig,
  bunny,
  rainbow,
} from './art.js';
import { position, tailLink, neighbors, danger } from '../engine/paths.js';
import { night, wood, roundIcon } from './stall.js';
const ease = (u) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
function track(j) {
  c.beginPath();
  for (let k = -1; k <= 10.7; k += 0.1) {
    const { x, y } = position(j, k);
    c.lineTo(x, y);
  }
  paint(null, '#a5593e', 9);
  paint(null, '#ed9754', 6);
  paint(null, '#ffd489', 3);
  for (let k = 0.42; k < 10.7; k += 0.48) {
    const { x, y } = position(j, k);
    oval(x, y, 1, 3, '#fff6bc', null, 0, -0.23);
  }
}
function pot(s, j, t, preview) {
  const { x } = position(j, 0);
  group(x, 109, 1, () => {
    const inc = preview?.m.incoming[j],
      colors = inc ? inc.map((b) => b.color) : s.queues[j].colors.slice(0, 2);
    const lit = inc?.length > 0;
    if (lit) glow(0, -3, 51, '#ffcf5ccc');
    for (let i = -1; i <= 1; i++) {
      const p = (t / 1400 + i * 0.34 + j * 0.24) % 1;
      fade(0.55 * (1 - p), () => oval(13 * i + 3 * Math.sin(p * 7), -17 - p * 16, 2 + 2 * p, 4, '#fff2c0'));
    }
    oval(0, -2, 26, 8, '#6c3634', '#fba34f', 3);
    for (const d of [-1, 1]) oval(d * 24, 5, 5, 4, null, '#e88a3f', 3.2);
    if (colors.length <= 3) {
      if (lit) rect(-29, -36, 58, 38, 12, grad(-36, 38, '#773145', '#42213e'), gold, 1.6);
      colors.forEach((color, i) =>
        sweet(
          (i - (colors.length - 1) / 2) * (colors.length === 3 ? 18 : 23),
          lit ? -19 : -10,
          colors.length === 3 ? 0.41 : lit ? 0.55 : 0.49,
          { color }
        )
      );
    } else {
      // Queue order reads left to right, starting on the top row.
      const rows = Math.ceil(colors.length / 3),
        scale = rows >= 4 ? 0.26 : 0.304;
      rect(-25, -39, 50, 43, 7, '#633243', gold, 1.6);
      colors.forEach((color, i) =>
        sweet(((i % 3) - 1) * 15, -32 + Math.floor(i / 3) * (rows >= 4 ? 10.6 : 13.4), scale, { color })
      );
    }
    path('M-24 0H24Q23 20 0 20Q-23 20 -24 0Z', grad(0, 20, '#ffcb66', '#cd6632', '#914221'), ink, 2);
    rect(-26, -2, 52, 6, 3, grad(-2, 6, '#fff29f', '#ffb34d'), lit ? '#fff9cc' : '#ac572d', 1.5);
    path('M-17 7Q-15 11 -11 12', null, '#ffdf88', 2);
    if (inc && inc.length) label('+' + inc.length, 0, 11, 12, cream);
    else heart(0, 10, 5, '#ffdd6f');
  });
}
function tray(s, j, t, preview, target) {
  const { x } = position(j, 10),
    n = s.lanes[j].length;
  const check = n === 11 && preview,
    safe = check && preview.after[j].length <= 9;
  const col = safe || target ? '#86f8a7' : n === 11 ? '#ff4c48' : n === 10 ? '#ff9361' : '#ffeab1';
  const pulse = Math.sin(t / (n === 11 ? 125 : 244));
  group(x, 718, 1, () => {
    if (n >= 10 || target) {
      glow(0, 0, 52, col + '88');
      oval(0, 0, 27 + 2 * pulse, 16 + 2 * pulse, null, col, 2);
    }
    oval(0, 3, 25, 12, '#783735', ink, 2);
    oval(0, -1, 25, 11, grad(-10, 20, col, '#d9864c'), col, 2);
    if (safe || target) path('M-8 -1L-2 4L8 -6', null, '#28633a', 3.7);
    else if (n === 11) label(check ? '未脱险' : '救场', 0, -1, 12, '#fffbdc', 900, 43);
    else label(n + ' / 11', 0, -1, 12, ink, 800, 41);
  });
}
export function animateTurn(ui, from, result, t) {
  const { state: s, m, after } = result;
  for (let j = 0; j < 4; j++) {
    const old = from.lanes[j],
      dest = s.lanes[j],
      events = m.events.filter((e) => e.j === j);
    const active = m.route.includes(j);
    if (!active && !m.incoming[j].length && !m.shuffled) continue;
    const frames = [];
    let a = old;
    function remove(items, at, mid, gold = false, duration = 95, snap = false) {
      const next = a.filter((b) => !items.some((item) => item.id === b.id));
      frames.push({ at, a, next, mid, gold, duration, snap });
      a = next;
    }
    if (m.partner && active) {
      for (let i = 0; i < 3; i++) remove([a.at(-1)], 115 + 92 * i, a.length - 1, false, 90);
    } else if (active) {
      const gap = m.gaps[j];
      remove(gap.removed, 0, old.indexOf(gap.removed[0]) + (gap.n - 1) / 2);
      for (const e of events) remove(e.beads, 95 + (e.wave - 1) * 110, e.k - 0.5, e.gold, 95, true);
      const tail = m.tails.find((b) => b.j === j);
      if (tail) remove([tail.bead], 95 + events.length * 110, a.length - 1, true, 65);
    }
    const last = frames.at(-1),
      dropAt = last ? last.at + last.duration : 0;
    const duration = dropAt + (m.incoming[j].length || m.shuffled ? 116 : 0);
    const oldAnim = ui.anim[j];
    const previous = !active && oldAnim && oldAnim.t + oldAnim.duration > t ? oldAnim : null;
    // An automatic top-up can land on a lane still finishing the previous stroke.
    ui.anim[j] = {
      frames,
      after: after[j],
      dest,
      dropAt,
      t: previous ? previous.t + previous.duration : t,
      duration,
      previous,
    };
  }
  ui.fx.push({ m, t });
  ui.settle = ui.anim.reduce((end, a) => Math.max(end, a.t + a.duration), t);
}
// Each visible identity is retained through contraction, then through the top drop.
export function frame(anim, t) {
  const age = t - anim.t;
  if (age < 0 && anim.previous) return frame(anim.previous, t);
  if (age >= anim.duration) return null;
  const f = anim.frames.find((v) => age < v.at + v.duration);
  if (f) {
    const u = ease((age - f.at) / f.duration);
    return f.a.map((b, k) => {
      const idx = f.next.findIndex((n) => n.id === b.id);
      if (idx < 0 && f.snap) {
        const p = Math.max(0, (age - f.at) / f.duration);
        return {
          b,
          k: k + (f.mid - k) * u,
          scale: 1 - 0.89 * p ** 4,
          gold: f.gold,
          joy: true,
          angle: (k < f.mid ? 0 : Math.PI) * u,
        };
      }
      return {
        b,
        k: k + ((idx < 0 ? f.mid : idx) - k) * u,
        scale: idx < 0 ? 1 - u : 1 + 0.08 * Math.sin(u * Math.PI),
        gold: f.gold && idx < 0,
      };
    });
  }
  const u = ease((age - anim.dropAt) / 116);
  return anim.dest.map((b, k) => {
    const idx = anim.after.findIndex((item) => item.id === b.id);
    const start = idx < 0 ? k + anim.after.length - anim.dest.length : idx;
    return { b, k: start + (k - start) * u, scale: 1 };
  });
}
// A buffered press refers to the bead currently under the finger. A newly
// occupied slot cannot stand in for a removed ID, even late in the animation.
export function bufferedHit(anim, j, p, t) {
  const ready = anim.t + anim.duration;
  if (ready <= t || ready - t > 100) return null;
  let distance = 28.001,
    id;
  for (const cell of frame(anim, t)) {
    const pos = position(j, cell.k),
      d = Math.hypot(pos.x - p.x, pos.y - p.y);
    if (pos.y >= 112 && cell.scale > 0.1 && d < distance) {
      id = cell.b.id;
      distance = d;
    }
  }
  const k = anim.dest.findIndex((b) => b.id === id);
  return k < 0 ? null : { q: { j, k, id }, ready, moves: [] };
}
function link(route, s, t, hint = false) {
  if (!route?.length) return;
  c.save();
  const coords = route.map((p) => position(p.j, p.k));
  c.beginPath();
  c.rect(0, 0, 390, 844);
  for (const { x, y } of coords) {
    c.moveTo(x + 12, y);
    c.arc(x, y, 12, 0, tau);
  }
  c.clip('evenodd');
  const rainbowPath = route.some((p) => s.lanes[p.j][p.k].bridge);
  function stroke(w, col, shift = 0) {
    c.beginPath();
    for (const { x, y } of coords) c.lineTo(x + shift, y + shift);
    paint(null, col, w);
  }
  stroke(hint ? 7 : 10, hint ? '#ffe99b' : '#f49147');
  if (rainbowPath && !hint) rainbow.forEach((col, i) => stroke(5, col, i * 1.55 - 4.65));
  else stroke(hint ? 3 : 5, '#fff5a4');
  stroke(2.6, '#fffef0');
  c.restore();
  const phase = 0.28 + 0.44 * ((t / 750) % 1);
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1],
      b = coords[i];
    spark(a.x + (b.x - a.x) * phase, a.y + (b.y - a.y) * phase, 6, 'white');
  }
}
function partner(ui, t) {
  const s = ui.data.game,
    ready = s.energy === 12,
    pulse = Math.sin(t / 173);
  const event = ui.fx.findLast((f) => f.m.partner && t - f.t < 590);
  const bob = ready ? pulse * 3 : 0;
  wood(-8, 750, 406, 100, 19);
  rect(15, 759, 360, 76, 25, '#773746', '#ffcd80', 2);
  rect(111, 800, 240, 25, 12, '#4f253b');
  for (let i = 0; i < 12; i++) {
    rect(
      116 + 19.3 * i,
      804,
      17.1,
      17,
      5,
      i < s.energy ? grad(803, 19, '#fff692', '#ffb32c', '#f97824') : '#976055'
    );
    if (i < s.energy) rect(119 + 19.3 * i, 806, 10, 3, 1.5, '#fff5bc');
    c.beginPath();
    c.arc(62, 791, 41, (i * tau) / 12 + 0.044, ((i + 1) * tau) / 12 - 0.044);
    paint(null, i < s.energy ? gold : '#aa6659', 4);
  }
  if (ready) glow(62, 785, 71, '#ffda70aa');
  if (!event) {
    pig(62, 787 + bob, 0.662, ready, -0.08);
    fork(92, ready ? 764 + bob : 787, 0.72, 0.3);
  }
  const critical = danger(s).length;
  const text = ui.aim
    ? '选一串，炫掉底下三颗'
    : critical
      ? '红托救场，消到 9 颗'
      : ready
        ? '点猪猪，炫掉三颗'
        : s.turn < 2
          ? '划过相邻同色小猪'
          : s.turn >= 36
            ? '黄金拉丝已觉醒'
            : '围巾猪猪';
  label(text, 204, 782, 16, cream, 800, 182);
  label(s.energy + ' / 12', 319, 782, 15, '#ffdb7d', 800, 60);
  if (event) {
    const u = (t - event.t) / 590,
      a = Math.min(1, u * 4, (1 - u) * 4);
    const dest = position(event.m.j, Math.min(10, s.lanes[event.m.j].length + 1));
    const x = 62 + (dest.x - 62) * a,
      y = 787 + (dest.y - 787) * a - 53 * Math.sin(a * Math.PI);
    glow(x, y, 72);
    pig(x, y, 0.72 + 0.13 * a, true, 0.15 * Math.sin(t / 36), u > 0.22);
  }
}
function hud(ui, t) {
  const s = ui.data.game,
    cheer = ui.fx.some((f) => t - f.t < 690 && (f.m.W || f.m.saved));
  rect(0, 0, 390, 65, 0, grad(0, 65, '#56263d', '#8d4144'), '#441c38', 2);
  rect(49, 10, 219, 46, 22, '#50243d', '#f8ac5c', 1.6);
  label('蜜糖分', 99, 23, 12, '#ffc884');
  label(s.score, 99, 42, 23, cream, 900, 85);
  rect(151, 19, 1.6, 28, 1, '#ad6460');
  label(s.daily ? '今日共串' : '已串', 205, 23, 12, '#ffc884');
  label(s.turn + ' / 60', 205, 42, 20, cream);
  roundIcon(25, 32, 'home');
  roundIcon(365, 32, ui.data.muted ? 'mute' : 'sound');
  bunny(307, 39, 0.394, !!cheer, Math.sin(t / 440) * 0.07, cheer ? 0.5 + Math.sin(t / 85) * 0.5 : 0);
  if (ui.hint) {
    group(
      283,
      56,
      1,
      () => {
        path('M0 0L-12 -28', null, gold, 3);
        spark(-12, -28, 10);
      },
      Math.sin(t / 206) * 0.23
    );
  }
  rect(0, 62, 390, 4, 2, '#de7242');
  if (s.turn) rect(0, 62, (390 * s.turn) / 60, 4, 2, '#ffe78b');
}
function effects(ui, t) {
  for (const { t: start, m } of ui.fx) {
    const age = t - start;
    for (const e of m.events) {
      const u = (age - 148 - (e.wave - 1) * 110) / 405;
      if (u < 0 || u >= 1) continue;
      const { x, y } = position(e.j, e.k - 0.5);
      fade(1 - u, () => {
        glow(x, y, 45 + u * 16, e.gold ? '#ffd554ee' : '#fffeb4bb');
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4,
            r = 9 + u * (31 + i * 2);
          spark(x + Math.sin(a) * r, y + Math.cos(a) * r + u * u * 23, 4 + (i % 4), i % 2 ? gold : cream, a);
        }
      });
    }
    if (age < 730) {
      const j = m.route[0],
        base = m.partner ? 635 : position(j, m.gaps[j].k).y;
      const x = m.partner ? 195 : position(j, 0).x;
      fade((730 - age) / 270, () =>
        label(
          m.partner ? '一口炫三颗！' : '+' + m.points,
          x,
          Math.max(145, base - 26) - age * 0.065,
          23,
          '#fff5a4',
          900,
          200,
          ink,
          4
        )
      );
    }
  }
  if (ui.bubble && ui.bubble.until > t && !ui.data.game.choice) {
    const w = Math.min(263, ui.bubble.text.length * 16 + 31);
    rect(307 - w, 68, w, 33, 13, '#fff7d8', ink, 2);
    path('M275 70L286 60L290 71', '#fff7d8');
    label(ui.bubble.text, 307 - w / 2, 85, 15, ink, 800, w - 15);
  }
}
export function board(ui, t) {
  const s = ui.data.game,
    route = ui.path,
    possible = route.length ? neighbors(s, route) : [];
  night(true, t);
  for (let j = 0; j < 4; j++) track(j);
  for (let j = 0; j < 4; j++) {
    const lane = s.lanes[j],
      cells = ui.anim[j] && frame(ui.anim[j], t);
    if (tailLink(lane)) {
      const p = position(j, 9),
        q = position(j, 10);
      rect(q.x - 26, p.y - 25, 52, 103, 26, '#ffc43666', '#ffff97', 3);
      spark(q.x, q.y - 26, 8);
    }
    for (const item of cells || lane.map((b, k) => ({ b, k, scale: 1 }))) {
      const { b, k, scale } = item,
        { x, y } = position(j, k);
      if (y < 112 || scale < 0.02) continue;
      const sel = route.some((p) => p.id === b.id),
        suggest = ui.hint?.some((p) => p.id === b.id);
      const canJoin = possible.some((p) => p.id === b.id);
      if (sel || suggest || canJoin) {
        const r = 26 + (sel ? 0 : 1.5 * Math.sin(t / 155));
        glow(x, y, 41, '#ffdc6eaa');
        dot(x, y, r, null, sel ? '#fffbb2' : '#fff193', sel ? 4 : 2.6);
        if (canJoin) {
          dot(x, y, 28, null, '#fff8bc', 1.4);
          spark(x - 20, y - 18, 6, 'white');
          spark(x + 19, y + 19, 5, 'white');
        }
      }
      if (item.gold) glow(x, y, 40);
      sweet(
        x,
        y,
        scale * (sel ? 1.134 : 1.036),
        b,
        t,
        sel || item.joy,
        s.turn >= 36,
        lane.length >= 10 && k === lane.length - 1,
        item.angle
      );
    }
    const target = ui.aim && ui.target === j;
    tray(s, j, t, ui.preview, target);
    if (ui.aim) {
      const pt = position(j, lane.length - 3);
      rect(pt.x - 26, pt.y - 25, 53, 155, 26, '#ffd55922', target ? '#8ef7a0' : '#ffed86', 3);
    }
  }
  if (ui.hint) fade(0.55 + 0.36 * Math.sin(t / 250), () => link(ui.hint, s, t, true));
  fade(0.75, () => link(route, s, t));
  for (let j = 0; j < 4; j++) pot(s, j, t, ui.preview);
  hud(ui, t);
  partner(ui, t);
  effects(ui, t);
}
