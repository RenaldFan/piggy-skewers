import {
  c,
  ink,
  cream,
  gold,
  rose,
  tau,
  group,
  fade,
  path,
  oval,
  dot,
  rect,
  grad,
  glow,
  label,
  spark,
  heart,
  leaf,
  berry,
  crown,
  sweet,
  fork,
  pig,
  bunny,
} from './art.js';
import { night, wood, title, welcome, button, roundIcon } from './stall.js';
import { recipes, talents } from '../engine/paths.js';
import { caption } from '../engine/core.js';

const prizes = [
  '夜市小灯',
  '双响樱桃',
  '三色甜筒',
  '彩虹之约',
  '翻盘王冠',
  '满糖星星',
  '金蜜糖罐',
  '围巾猪猪',
];
const unlock = [
  '串满 60 手',
  '双串共振',
  '三串共振',
  '连穿双桥',
  '11 颗脱险',
  '一手 10 颗',
  '单局 5500 分',
  '一局炫串 3 次',
];
function prize(i, x, y, s, lit) {
  group(x, y, s, () => {
    if (!lit) {
      dot(0, 1, 21, '#52233f55', '#f3ae7455', 1.5);
      path('M-6 0V-5C-6 -14 6 -14 6 -5V0', null, '#d7916a', 3);
      rect(-10, -1, 20, 14, 4, '#e5a776');
      dot(0, 5, 2, ink);
      rect(-1, 5, 2, 5, 1, ink);
      return;
    }
    glow(0, 0, 37, '#ffc946a8');
    switch (i) {
      case 0:
        oval(0, -1, 17, 19, grad(-20, 38, '#ff5d3e', '#ffe870', '#ef4d2e'), ink, 2);
        for (const d of [-1, 1]) rect(-9, 17 * d - 3, 18, 6, 2, ink);
        heart(0, -1, 8);
        rect(-2, 19, 4, 8, 2, gold);
        break;
      case 1:
        path('M-11 8Q-3 -13 8 -16L12 7', null, '#cec85b', 3);
        leaf(6, -14, 8, -1.25);
        for (const d of [-1, 1]) berry(d * 11, 8, 12, d * 0.3);
        break;
      case 2:
        path('M-16 1H16L0 26Z', '#ffb757', ink, 2);
        for (const [x, y, j] of [
          [-10, 0, 0],
          [10, 0, 2],
          [0, -13, 3],
        ])
          sweet(x, y, 0.5, { color: j });
        break;
      case 3:
        sweet(0, 1, 0.96, { color: 3, bridge: true }, 0, true, true);
        break;
      case 4:
        crown(0, 0, 23);
        spark(0, 20, 6);
        break;
      case 5:
        path(
          'M0 -25L8 -9L25 -7L13 6L15 22L0 14L-15 22L-13 5L-24 -7L-8 -10Z',
          grad(-24, 44, '#fff8a9', '#ffd343', '#ff8b13'),
          ink,
          2
        );
        heart(0, 1, 7);
        break;
      case 6:
        rect(-17, -12, 34, 34, 10, grad(-13, 35, '#fff593', '#ffad1c', '#df6728'), ink, 2);
        rect(-19, -19, 38, 10, 4, '#ff7f71', ink, 2);
        heart(0, 5, 10, cream);
        break;
      case 7:
        pig(0, -5, 0.428, true);
        break;
    }
    spark(18, -19, 6);
  });
}
export function home(ui, t) {
  const { data, secret, names } = ui;
  night(false, t);
  title(165);
  welcome(t);
  roundIcon(360, 35, data.muted ? 'mute' : 'sound');
  const normal = data.game?.daily ? data.other : data.game;
  const active = normal && !normal.end;
  button(195, 588, 276, 66, active ? '接着串' : '开始串串', true, 'play', 28);
  button(195, 668, 222, 49, '今日共串', false, 'calendar');
  wood(23, 724, 344, 86, 18);
  rect(32, 734, 326, 66, 13, '#723c3c', '#ffca7f', 2);
  const count = prizes.filter((_, i) => data.medals & (1 << i)).length;
  label('夜市记忆小橱窗', 162, 752, 17, cream);
  label(count + ' / 8', 258, 752, 15, '#ffcf68');
  for (let i = 0; i < 8; i++) prize(i, 63 + i * 34.7, 781, 0.565, data.medals & (1 << i));
  path('M330 762l7 7 -7 7', null, cream, 3);
  for (const x of [28, 362]) spark(x, 725, 10);
  if (data.record) label('最高分  ' + data.record, 195, 829, 13, cream);
  if (ui.taps && !secret) for (let i = 0; i < ui.taps; i++) heart(245 + 20 * i, 300, 7, rose, cream, 1);
  if (secret) {
    rect(0, 0, 390, 844, 0, '#301630aa');
    glow(198, 389, 194, '#ffcc6077');
    pig(113, 428, 1.54, true, -0.12);
    bunny(282, 405, 1.32, true, 0.08, 1);
    group(
      191,
      372,
      1,
      () => {
        rect(-4, -120, 8, 222, 4, '#ffdd87', ink, 2);
        for (let i = 0; i < 3; i++) {
          heart(0, 30 - i * 65, 42, grad(-5 - i * 65, 72, '#ffb49b', '#ff465b', '#d0224a'), cream, 3);
          berry(-3, 28 - i * 65, 21);
        }
      },
      0.22 * Math.sin(t / 610)
    );
    rect(25, 487, 340, 174, 25, '#fff5d8', '#fcad61', 4);
    label(names.from + '  送给  ' + names.to, 195, 522, 22, '#d83853', 900, 294);
    const letters = [...names.note];
    for (let i = 0; i < 3; i++)
      label(letters.slice(i * 16, i * 16 + 16).join(''), 195, 562 + i * 30, 17, ink, 700, 298);
    roundIcon(339, 491, 'close');
  }
}
export function shelf(ui, t) {
  night(false, t);
  roundIcon(354, 75, 'close');
  label('夜市记忆小橱窗', 195, 179, 34, cream, 900, 315, ink, 7);
  label(ui.names.from + '  和  ' + ui.names.to + '  的甜蜜收藏', 195, 221, 17, '#ffdea0', 700, 308);
  wood(17, 257, 356, 376, 25);
  rect(27, 269, 336, 349, 18, grad(270, 348, '#663042', '#8c4242'), '#ffbd79', 2);
  for (let i = 0; i < 8; i++) {
    const x = 72 + (i % 4) * 82,
      y = 335 + Math.floor(i / 4) * 170,
      lit = ui.data.medals & (1 << i);
    rect(x - 37, y - 52, 74, 135, 14, '#3d183b55', '#f3be7944', 1.4);
    path('M' + x + ' ' + (y - 50) + 'v23', null, '#ffc983', 2);
    dot(x, y - 47, 4, gold);
    prize(i, x, y - 3 + 2 * Math.sin(i + t / 500), 1.15, lit);
    label(prizes[i], x, y + 43, 15, lit ? cream : '#e8b48d', 800, 70);
    label(unlock[i], x, y + 65, 11, lit ? '#ffde87' : '#ecc09e', 600, 70);
  }
  wood(19, 423, 352, 15, 6);
  wood(16, 602, 358, 22, 8);
  pig(79, 669, 0.74, true);
  bunny(314, 665, 0.69, true, 0, 0.7);
  button(195, 760, 240, 58, '回到糖摊', true);
}
function demo(i, y, t) {
  const f = (t % 2000) / 2000,
    meet = Math.min(1, Math.max(0, (f - 0.16) * 3)),
    done = f > 0.54;
  const candy = (x, v, col, bridge = false) => sweet(x, y + v, 0.69, { color: col, bridge }, t, done, i >= 3);
  if (i < 3) {
    const a = 1 - 0.29 * meet;
    for (const d of [-1, 1]) {
      if (i === 1) candy(d * 21 * a, 0, 2);
      else candy(0, d * (i === 0 ? 40 : 22) * a, i ? 1 : 0);
    }
    if (i === 0) candy(0, 0, 0);
    if (i === 1) {
      candy(-19, -35 * a, 0);
      candy(-19, 35 * a, 0);
    }
    if (f > 0.47)
      fade((f - 0.47) * 5, () => {
        glow(0, y, 53);
        sweet(0, y, 1.27, { color: i, bridge: true }, t, true);
      });
  } else {
    candy(0, -21, 1, true);
    if (i === 3) {
      for (const d of [-1, 1]) {
        if (d === 1 && done) continue;
        const x = d * 19;
        group(x, y + 26 + meet * 13, 1, () => path('M-8 -5L0 4L8 -5', null, rose, 5));
      }
    }
    if (i === 4) {
      for (let j = -1; j <= 1; j++)
        rect(j * 21 - 8, y + 15, 16, 30, 5, j < 0 || done ? gold : '#ddae82', ink, 2);
      if (done) label('+2', 0, y + 30, 20, ink);
    }
    if (i === 5) {
      candy(0, 16, 2);
      fade(done ? 1 - (f - 0.54) * 3 : 1, () =>
        candy(done ? (f - 0.54) * 98 : 0, 49 - (done ? (f - 0.54) * 70 : 0), 0)
      );
    }
  }
  if (done)
    for (let n = 0; n < 7; n++)
      spark(40 * Math.sin(n * 3), y + 48 * Math.cos(n * 3), 4 + 3 * Math.sin(f * 17), '#fffef2');
}
export function blessing(s, t) {
  rect(0, 0, 390, 844, 0, '#28152cbb');
  glow(195, 400, 240, '#ffce6444');
  bunny(195, 192, 0.84, true, 0, 0.5 + 0.5 * Math.sin(t / 210));
  label(s.choice === 1 ? '造糖秘方' : '拉丝奇效', 195, 260, 36, cream, 900, 275, ink, 8);
  label('第 ' + s.turn + ' 手   ·   选一份甜蜜祝福', 195, 303, 16, '#ffdf96');
  (s.choice === 1 ? recipes : talents).forEach((name, i) => {
    group(73 + i * 122, 451, 1, () => {
      rect(-55, -103, 110, 231, 20, '#883444', ink, 2);
      rect(
        -55,
        -109,
        110,
        231,
        20,
        grad(-109, 231, '#fffadf', ['#ffb494', '#f6c768', '#a8dd9b'][i]),
        cream,
        3
      );
      rect(-50, -104, 100, 221, 17, null, '#bb664388', 1.5);
      crown(0, -109, 16);
      label(name, 0, -74, 21, ink, 900, 98);
      demo(i + (s.choice === 1 ? 0 : 3), -1, t);
      dot(0, 89, 18, '#cb3a4e');
      dot(0, 86, 18, '#ff5c5b', cream, 2);
      path('M-8 86L-2 92L9 80', null, cream, 3.5);
    });
  });
  for (let i = 0; i < 24; i++)
    spark(20 + ((i * 83) % 357), (i % 2 ? 604 : 114) + 20 * Math.sin(i + t / 470), 3 + (i % 4));
}
function miniature(lanes, route, x, y, partner) {
  group(x, y, 1, () => {
    rect(-73, -107, 146, 214, 10, grad(-107, 214, '#402446', '#884454'), ink, 2);
    const pt = (j, k) => [(j - 1.5) * 31 + 3 * Math.sin(k * 0.58 - 0.8), -90 + k * 17.8];
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      for (let k = 0; k < 11; k++) c.lineTo(...pt(j, k));
      paint(null, '#f4b460', 2);
      lanes[j].forEach((b, k) => sweet(...pt(j, k), 0.382, { color: b % 4, bridge: b >= 4 }));
    }
    if (route.length) {
      c.beginPath();
      for (const p of route) c.lineTo(...pt(...p));
      paint(null, '#ff5572', 6);
      paint(null, '#fff8a8', 3);
      for (const p of route) dot(...pt(...p), 3.8, '#fff8d8', '#ee8d21', 1);
    }
    if (partner !== undefined) pig(...pt(partner, lanes[partner].length - 2), 0.24, true);
  });
}
export function finish(ui, t) {
  const s = ui.data.game,
    h = s.highlight;
  night(false, t);
  roundIcon(354, 48, 'home');
  label(s.end === 'complete' ? '60 手圆满收摊' : '今晚也甜满啦', 195, 112, 31, cream, 900, 270, ink, 6);
  label(s.score, 195, 169, 56, '#ffdf73', 900, 247, ink, 7);
  label(
    (s.daily ? '今日共串' : '蜜糖夜市') + '  ·  ' + s.turn + ' 手  ·  ' + s.waves + ' 波合缝',
    195,
    215,
    16,
    cream
  );
  group(
    195,
    421,
    1,
    () => {
      rect(-170, -167, 340, 357, 12, '#421b3688');
      rect(-170, -173, 340, 356, 10, '#fff9e3', '#ffdea3', 2);
      group(
        0,
        -171,
        1,
        () => {
          rect(-52, -11, 104, 22, 2, '#ffad83dc');
          for (let i = 0; i < 6; i++) heart(-41 + 16 * i, 0, 4, cream);
        },
        -0.09
      );
      label('今日名场面', 0, -136, 22, ink);
      miniature(h.before, h.path, -81, -5, h.partner ? h.j : undefined);
      miniature(h.after, [], 81, -5);
      dot(0, -6, 14, rose, cream, 2);
      path('M-7 -6H7M1 -12L7 -6L1 0', null, cream, 3);
      label('拉丝前', -81, 119, 14);
      label('爆发后', 81, 119, 14);
      label(caption(h), 0, 152, 17, '#c73247', 800, 316);
    },
    -0.023
  );
  button(195, 660, 272, 57, '再串一局', true, 'play', 24);
  button(195, 731, 272, 51, '同局再冲一次');
  button(195, 798, 272, 48, '复制高光战绩', false, 'copy', 18);
}
