import {
  c,
  use,
  ink,
  cream,
  gold,
  rose,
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
  leaf,
  berry,
  crown,
  sweet,
  fork,
  pig,
  bunny,
  tau,
} from './art.js';
export function wood(x, y, w, h, r = 10) {
  rect(x, y + 4, w, h, r, '#50243a', '#472239', 2);
  rect(x, y, w, h, r, grad(y, h, '#ffce81', '#ed9251', '#b65a37'), '#74363a', 2);
  rect(x + 3, y + 2, w - 6, h * 0.25, r * 0.55, '#ffe29a77');
  for (let i = 1; i < 5; i++) {
    const a = x + 8 + ((i * 83) % (w - 12)) * 0.61,
      b = y + (h * i) / 5;
    path('M' + a + ' ' + b + 'q' + w * 0.17 + ' -3 ' + w * 0.29 + ' 0', null, '#9f452f66', 1.35);
  }
}
function cloud(x, y, size, col) {
  group(x, y, size, () =>
    path('M-95 0Q-90 -16 -61 -11Q-47 -27 -27 -18C-14 -51 39 -40 41 -15Q76 -22 91 0Q0 6 -95 0', col)
  );
}
export function lantern(x, y, size, t, angle = 0) {
  group(
    x,
    y,
    size,
    () => {
      path('M0 0V-100', null, '#6e3441', 2.3);
      glow(0, 0, 64, '#ff9936a8');
      glow(0, 0, 39, '#ffcf65cc');
      path('M0 18V43M-2 34V44M2 34V44', null, '#ffab38', 2.4);
      dot(0, 30, 3.5, '#fe5550');
      oval(
        0,
        0,
        17,
        22,
        grad(-22, 44, '#ff6845', '#ffbe45', '#ffed86', '#ffa12a', '#f55228'),
        '#9c422b',
        1.7
      );
      for (const i of [-1, 1]) oval(0, 0, i === 1 ? 7 : 13.5, 21, null, '#ec672680', 1);
      for (const i of [-1, 1]) rect(-9, i * 21 - 3, 18, 6, 2, '#7c3840', '#ffbf54', 1);
      heart(0, 0, 7, '#ef493c');
      oval(-10, -8, 2, 5, '#fffabd', null, 0, 0.4);
    },
    angle + 0.065 * Math.sin(t / 800 + x)
  );
}
function roof() {
  rect(-5, -5, 400, 43, 4, '#723448');
  for (let i = -1; i <= 9; i++) {
    const center = i * 46 + 11,
      shift = (195 - center) * 0.046,
      red = i % 2;
    group(center, 0, 1, () => {
      path(
        'M' + (-23 + shift) + ' -8h46L23 34C22 60 -22 60 -23 34Z',
        red ? grad(-6, 60, '#ffae82', '#ff6666', '#d5344e') : grad(0, 57, '#fff7ce', '#ffdea0', '#ffb069'),
        '#8a3744',
        2.2
      );
      path('M-20 34Q0 56 20 34', null, red ? '#ffb875' : '#fff1ba', 3);
      path('M-20 30L20 30', null, '#fff3cb88', 2);
      oval(-13, 13, 3, 13, '#ffffff30', null, 0, shift * 0.024);
    });
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 46 + 34;
    glow(x, 41, 19);
    dot(x, 41, 4.9, '#fff7a4', '#d97635', 1);
  }
}
function sky(board) {
  rect(-3, -3, 396, 850, 0, grad(0, 844, '#242346', '#46376a', '#955375', '#ed8969', '#532a46'));
  if (!board) {
    glow(87, 112, 80, '#ffde8a55');
    dot(87, 112, 31, '#fff2a5');
    dot(98, 101, 28, '#403363');
  }
  for (let i = 0; i < 90; i++) {
    const x = (i * 149) % 389,
      y = 55 + ((i * 79) % 566);
    if (i % 4) dot(x, y, 1 + (i % 3) * 0.4, '#fff7ce88');
    else spark(x, y, 3 + (i % 4), '#fff0b2');
  }
  for (const [x, y, s] of [
    [50, 159, 0.8],
    [335, 135, 0.59],
    [120, 320, 1.6],
    [289, 383, 1.2],
    [45, 428, 1.9],
  ])
    cloud(x, y, s, '#ffc2a326');
  for (const side of [1, -1])
    group(
      side === 1 ? 0 : 390,
      0,
      side,
      () => {
        for (let i = 0; i < 3; i++)
          group(16 + 68 * i, board ? 545 + i * 34 : 365 + i * 43, 1, () => {
            rect(-43, 0, 96, 191, 0, '#693956');
            path('M-62 8Q-17 -8 0 -34Q18 -10 60 8Z', '#4e3151', '#ad5260', 3);
            rect(-59, 6, 118, 9, 4, '#9b4b5c');
            for (let k = -1; k <= 1; k++) {
              rect(k * 28 - 9, 26, 18, 32, 3, '#ffa66599');
              rect(k * 28, 26, 1.8, 32, 0, '#a54848');
            }
          });
        path('M-5 235Q72 334 202 274', null, '#6a354e', 2);
        for (let i = 0; i <= 7; i++) {
          const x = i * 25,
            y = 241 + 1.05 * x - 0.0045 * x * x;
          glow(x, y, 16, '#ffac4788');
          dot(x, y, 3.5, '#ffeb93');
        }
      },
      0,
      1
    );
  for (let i = 0; i < 75; i++) {
    const x = (i * 187) % 390,
      y = 333 + ((i * 111) % 485);
    glow(x, y, 8 + (i % 5) * 6, '#ffbb4c66');
    dot(x, y, 1 + (i % 4), '#ffde8177');
  }
  if (board) {
    rect(39, 63, 312, 679, 42, grad(71, 665, '#492742f2', '#532e50ed', '#743e55eb'), '#5f2c3b', 4);
    rect(48, 69, 294, 663, 34, null, '#ffcd754d', 1.5);
    for (const x of [39, 351]) {
      wood(x - 6, 84, 12, 636, 5);
      for (const y of [125, 662, 672]) rect(x - 9, y, 18, 8, 3, '#ffbc4c', '#934321', 1.6);
    }
  } else {
    rect(-5, 532, 400, 320, 0, grad(532, 315, '#a45449', '#682e44', '#3c243f'));
    for (let i = 0; i < 5; i++) {
      rect(-5, 541 + i * 70, 400, 2, 0, '#471e3c55');
      rect(-5, 543 + i * 70, 400, 1.4, 0, '#ffcc8444');
    }
    roof();
  }
}
const scenes = {};
export function night(board, t) {
  const key = String(board);
  if (!scenes[key]) {
    const old = c,
      img = document.createElement('canvas');
    img.width = 1170;
    img.height = 2532;
    use(img.getContext('2d'));
    c.scale(3, 3);
    sky(board);
    use(old);
    scenes[key] = img;
  }
  c.drawImage(scenes[key], 0, 0, 390, 844);
  if (board) {
    lantern(21, 173, 0.79, t);
    lantern(369, 173, 0.79, t);
    lantern(21, 500, 0.52, t);
    lantern(369, 500, 0.52, t);
  } else {
    lantern(39, 107, 1.27, t, -0.06);
    lantern(351, 107, 1.27, t, 0.07);
    lantern(14, 292, 0.62, t);
    lantern(375, 292, 0.62, t);
  }
  for (let i = 0; i < 19; i++) {
    const x = (i * 53) % 390,
      y = 136 + ((i * 77) % 565);
    if (!board || x < 58 || x > 332)
      spark(x, y + 4 * Math.sin(t / 1000 + i), 3.9 + 2.6 * Math.sin(t / 440 + i), '#fff5b0');
  }
}
export function title(y) {
  const chars = [...'猪猪串串贴'];
  const draw = (i, stage) => {
    const d = i - 2;
    group(
      195 + d * 63,
      y + d * d * 3.2,
      1,
      () => {
        const f =
          i === 2 || i === 3
            ? grad(-29, 60, '#fffabb', '#ffd34d', '#ff9829')
            : grad(-28, 55, '#fffefa', '#fff8d9', '#ffdb8d');
        if (stage === 0) label(chars[i], 0, 6, 60, '#682335', 1000, 61, '#602340', 17);
        if (stage === 1) label(chars[i], 0, 0, 60, cream, 1000, 61, '#fff3bf', 14);
        if (stage === 2) {
          label(chars[i], 0, 2, 60, '#822c38', 1000, 61, '#a73639', 9);
          label(chars[i], 0, 0, 60, f, 1000, 61, f, 2);
        }
      },
      d * 0.093
    );
  };
  for (let stage = 0; stage <= 2; stage++) chars.forEach((_, i) => draw(i, stage));
  spark(37, y - 13, 10, '#fffbc9');
  spark(351, y + 33, 9, '#fffbc9');
  group(195, y + 64, 1, () => {
    for (const d of [-1, 1])
      group(
        0,
        0,
        d,
        () => {
          path('M85 -7L133 -2L122 10L131 24L83 17Z', '#d83b4c', ink, 2);
        },
        0,
        1
      );
    rect(-106, -15, 212, 37, 12, '#b82341', ink, 2.5);
    rect(-106, -19, 212, 36, 11, grad(-19, 36, '#ff8264', '#ed3f4d'), '#ffce78', 2);
    for (const d of [-1, 1]) heart(d * 86, -1, 6, '#ffd780');
    label('兔兔夜市蜜糖摊', 0, 0, 20, '#fffade', 900, 154);
  });
}
export function welcome(t) {
  const beat = Math.sin(t / 460);
  glow(193, 380, 181, '#ffb64f9c');
  oval(193, 508, 193, 42, '#612d39');
  wood(-9, 480, 408, 52, 9);
  for (let i = 0; i < 9; i++) {
    const x = i * 47 + 7;
    oval(x, 515, 23, 21, i % 2 ? '#fa5661' : '#ffdf9c', ink, 1.8);
    dot(x + 23, 523, 3.8, '#fff2a7');
  }
  wood(-7, 483, 404, 28, 8);
  group(
    193,
    398,
    1,
    () => {
      path('M0 91 L0 -87', null, '#703c32', 10);
      path('M0 91 L0 -87', null, '#ffce72', 6);
      [3, 2, 1, 0].forEach((color, i) =>
        sweet(0, 53 - 47 * i, 1.21, { color }, t, i === 3, false, false, i % 2 ? 0.12 : -0.08)
      );
      heart(0, -123, 13, '#ff6474', '#fff3bd', 2);
    },
    -0.11 + beat * 0.025
  );
  pig(98, 417 + 2 * beat, 1.36, true, -0.12);
  fork(36, 453, 1.12, -0.43);
  oval(44, 470, 10, 9, '#ffb4a5', ink, 2.6);
  bunny(289, 404 - 2 * beat, 1.35, true, 0.1, 0.48 + beat * 0.29);
  for (const [x, y, a] of [
    [24, 475, -0.35],
    [47, 482, 0.1],
    [345, 481, -0.1],
    [367, 471, 0.4],
  ])
    berry(x, y, 14, a);
  for (const [x, y] of [
    [50, 323],
    [145, 304],
    [227, 278],
    [343, 330],
    [226, 452],
    [72, 489],
  ])
    spark(x, y, 9 + beat * 2, '#fff4a9');
  for (const [x, y, r] of [
    [91, 314, 11],
    [127, 290, 6],
    [349, 280, 8],
  ]) {
    heart(x, y + beat * 3, r, '#ff6476', '#ffd797', 1.8);
    oval(x - r * 0.42, y + beat * 3 - r * 0.41, r * 0.19, r * 0.11, 'white', null, 0, -0.4);
  }
}
export function button(x, y, w, h, text, primary = false, icon = '', size = 21) {
  const r = h * 0.5;
  rect(x - w / 2, y - r + 6, w, h, r, '#491e38aa');
  rect(x - w / 2, y - r + 4, w, h, r, primary ? '#b42940' : '#c16a39', '#68293a', 2);
  rect(
    x - w / 2,
    y - r,
    w,
    h,
    r,
    primary ? grad(y - r, h, '#ff8873', '#fc495a', '#e52e4d') : grad(y - r, h, '#fffce4', '#ffd890'),
    '#ffebac',
    2.5
  );
  rect(x - w / 2 + 4, y - r + 4, w - 8, h - 8, r - 4, null, primary ? '#ffc597aa' : '#eba24d', 1.5);
  const f = primary ? '#fff9d9' : '#843e30';
  if (icon)
    group(x - w * 0.316, y, 1, () => {
      if (icon === 'play') path('M-6 -9Q-6 -14 -1 -11L11 -3Q15 0 11 4L-1 12Q-6 15 -6 9Z', f);
      if (icon === 'calendar') {
        rect(-11, -10, 22, 21, 4, cream, ink, 2);
        rect(-11, -10, 22, 7, 3, rose, ink, 1.5);
        for (const x of [-6, 6]) rect(x - 1.5, -13, 3, 6, 1.5, ink);
        heart(0, 3, 5, rose);
      }
      if (icon === 'copy') {
        rect(-10, -10, 14, 17, 2, null, f, 2);
        rect(-5, -5, 14, 17, 2, cream, f, 2);
      }
    });
  if (primary) label(text, x + (icon ? 12 : 0), y + 3, size, '#bd3040', 900, w * 0.67);
  label(text, x + (icon ? 12 : 0), y + 0.5, size, f, 900, w * 0.67);
}
export function roundIcon(x, y, type) {
  group(x, y, 1, () => {
    dot(0, 2, 18, '#59263c');
    dot(0, 0, 17.5, '#743749', '#ffdc8a', 1.8);
    if (type === 'home') path('M-10 -1L0 -10L10 -1H7V8H2V2H-2V8H-7V-1Z', cream);
    else if (type === 'close') path('M-6 -6L6 6M6 -6L-6 6', null, cream, 3);
    else {
      path('M-11 -4H-7L-1 -9V9L-7 4H-11Z', cream);
      path(type === 'mute' ? 'M3 -4L10 4M3 4L10 -4' : 'M3 -4Q7 0 3 4M7 -7Q14 0 7 7', null, cream, 2.3);
    }
  });
}
export function cover(context) {
  use(context);
  c.scale(960 / 430, 960 / 430);
  c.translate(20, -80);
  rect(-20, 80, 430, 430, 0, grad(80, 430, '#2b244b', '#713f68', '#e8805d'));
  cloud(80, 290, 2, '#ffcd9c33');
  glow(190, 267, 229);
  for (let i = 0; i < 65; i++) spark(((i * 79) % 430) - 20, 87 + ((i * 97) % 415), 2 + (i % 6), '#fff5b4');
  lantern(12, 188, 1.25, 0);
  lantern(378, 188, 1.25, 0);
  group(0, 80, 1, roof);
  title(164);
  welcome(0);
}
