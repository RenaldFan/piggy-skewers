// All artwork is drawn in logical pixels. Paths are local to each little cutout.
export let c;
export function use(context) {
  c = context;
  c.lineJoin = c.lineCap = 'round';
}
export const ink = '#673239',
  cream = '#fff3cd',
  gold = '#ffbd49',
  rose = '#ec4258';
export const tau = Math.PI * 2;
export function group(x, y, s, fn, angle = 0, sy = s) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, sy);
  fn();
  c.restore();
}
export function fade(a, fn) {
  c.save();
  c.globalAlpha *= Math.min(1, Math.max(0, a));
  fn();
  c.restore();
}
export function paint(f, stroke, w = 1, path) {
  if (f) {
    c.fillStyle = f;
    path ? c.fill(path) : c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    path ? c.stroke(path) : c.stroke();
  }
}
export function path(d, f, stroke, w) {
  paint(f, stroke, w, new Path2D(d));
}
export function oval(x, y, a, b, f, stroke, w, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, a, b, angle, 0, tau);
  paint(f, stroke, w);
}
export function dot(x, y, r, f, stroke, w) {
  oval(x, y, r, r, f, stroke, w);
}
export function rect(x, y, w, h, r, f, stroke, l) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(f, stroke, l);
}
export function grad(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
export function glow(x, y, r, col = '#ffd36788') {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + '00');
  dot(x, y, r, g);
}
export function label(str, x, y, size, f = ink, weight = 800, max = 380, stroke, w = 0, align = 'center') {
  c.font = weight + ' ' + size + 'px "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif';
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.strokeText(str, x, y, max);
  }
  c.fillStyle = f;
  c.fillText(str, x, y, max);
}
export function spark(x, y, r, col = cream, angle = 0) {
  group(x, y, r, () => path('M0 -1 Q.14 -.12 .8 0 Q.1 .13 0 1 Q-.12 .13 -.8 0 Q-.13 -.16 0 -1', col), angle);
}
export function heart(x, y, r, f = rose, stroke, w = 0) {
  group(x, y, r, () => path('M0 1 C-2 -.25 -.54 -1.56 0 -.57 C.58 -1.56 1.97 -.25 0 1Z', f, stroke, w / r));
}
export function leaf(x, y, r, angle, f = '#78bb51') {
  group(
    x,
    y,
    r,
    () => {
      path('M0 0Q-1 -.62 0 -1.6Q.87 -.72 0 0Z', f, '#48623a', 0.12);
      path('M0 -.19L-.06 -.98', null, '#ddf68c', 0.09);
    },
    angle
  );
}
export function berry(x, y, r, angle = 0) {
  group(
    x,
    y,
    r,
    () => {
      path(
        'M0 1.1C-.6 .95 -1.45 -.39 -.63 -.8Q0 -1.16 .63 -.8C1.41 -.45 .63 .98 0 1.1Z',
        grad(-0.8, 1.7, '#ff9690', '#f9424b', '#ba2237'),
        ink,
        0.12
      );
      for (const [x, y] of [
        [-0.52, -0.29],
        [0, -0.2],
        [0.51, -0.29],
        [-0.27, 0.25],
        [0.29, 0.23],
        [0, 0.68],
      ])
        oval(x, y, 0.065, 0.099, '#fff0a2');
      path(
        'M0 -.78Q-.71 -1.33 -.92 -.61L-.37 -.69L-.24 -.4L.07 -.69L.49 -.44L.45 -.73L.94 -.68Q.56 -1.26 0 -.78Z',
        '#91c94e',
        '#466438',
        0.1
      );
    },
    angle
  );
}
export function crown(x, y, r) {
  group(x, y, r, () => {
    path(
      'M-1 -.55L-.47 -.12L0 -.84L.48 -.12L1 -.55L.75 .4Q0 .21 -.75 .4Z',
      grad(-0.84, 1.24, '#fff9a0', '#ffce34', '#ef7d16'),
      '#994719',
      0.12
    );
    for (const [x, y] of [
      [-1, -0.55],
      [0, -0.84],
      [1, -0.55],
    ])
      dot(x, y, 0.15, cream, '#b56823', 0.07);
    heart(0, 0, 0.23, rose);
  });
}
function cheek(x, y, r) {
  oval(x, y, r, r * 0.6, '#ff797888');
  for (let i = -1; i <= 1; i++) oval(x + i * r * 0.4, y, r * 0.068, r * 0.23, '#e9555f99', null, 0, 0.4);
}
function eye(x, y, r, joy = false) {
  if (joy) {
    group(x, y, r, () => path('M-1.1 .38Q0 -1.36 1.1 .38', null, '#522737', 0.59));
    return;
  }
  oval(x, y, r * 0.79, r * 1.1, '#552934');
  dot(x - r * 0.19, y - r * 0.42, r * 0.28, '#fffdf2');
}
function nose(x, y, r) {
  oval(x, y, r, r * 0.7, grad(y - r, r * 2, '#ffdfba', '#ff8f91'), '#a54348', r * 0.143);
  for (const d of [-1, 1]) oval(x + d * r * 0.35, y + 0.03 * r, r * 0.133, r * 0.245, '#983941');
  oval(x - r * 0.23, y - r * 0.45, r * 0.28, r * 0.09, '#fff2d5');
}
const candy = [
  ['#ffacaa', '#ff6374', '#ed3454', '#89233c', '#ffb6a0'],
  ['#fff599', '#ffcc39', '#f58a18', '#a74e19', '#ffdb88'],
  ['#e6ffac', '#a6df59', '#59ab49', '#376243', '#cff086'],
  ['#cbebff', '#80bcff', '#6874ed', '#39478e', '#b4cfff'],
];

function sweetFace(color, joy, worry) {
  const [light, middle, deep, line, tint] = candy[color];
  for (const d of [-1, 1]) {
    group(
      14 * d,
      -12,
      1,
      () => {
        path('M-6 -2Q-2 -10 4 -7Q9 -4 5 6L-4 5Z', middle, line, 1.55);
        oval(1, -1, 3.7, 4.3, '#ff948a', null, 0, -0.6);
      },
      worry,
      d
    );
  }
  const shell = 'M-21 2 C-21 -11 -14 -18 0 -18 C14 -18 21 -10 21 2 C22 14 12 20 0 20 C-12 20 -22 14 -21 2Z';
  path(shell, grad(-17, 37, light, middle, middle, deep), line, 1.8);
  path('M-19 4Q-18 17 0 17Q18 17 19 4Q14 11 0 11Q-13 11 -19 4', deep + '55');
  path('M-17 -5Q-13 -15 0 -15Q13 -15 17 -5Q1 -11 -17 -5', '#ffffff44');
  oval(-12, -8, 4.1, 1.9, '#fffce6', null, 0, -0.52);
  dot(-16, -3.8, 1.3, '#ffffff');
  oval(15, 10, 2.6, 1.1, tint, null, 0, -0.7);
  for (const d of [-1, 1]) {
    eye(9 * d, 1.4, joy ? 2.8 : 2.55, joy);
    cheek(d * 13, 6, joy ? 5 : 3.5);
  }
  nose(0, 6.2, 6.6);
  if (joy) path('M-2 12 Q0 15 2 12', null, line, 1.35);
  if (color === 0) {
    for (const [x, y] of [
      [-6, -6],
      [1, -8],
      [8, -5],
      [16, -2],
    ])
      oval(x, y, 0.78, 1.35, '#ffefd1', null, 0, -0.3);
    path(
      'M-1 -17Q-8 -23 -12 -14L-5 -15L-6 -11L0 -14L5 -11L5 -15L12 -13Q9 -21 2 -17L3 -21L-1 -22Z',
      '#83ca55',
      '#416831',
      1.4
    );
    path('M-7 -16L-1 -17L2 -15', null, '#d6eb76', 1);
  } else if (color === 1) {
    leaf(0, -15, 7, 1.03);
    leaf(0, -15, 5.6, -1.05, '#abd953');
    path('M1 -15Q-3 -17 -2 -22', null, '#784024', 1.7);
    spark(12, -6, 3.4, '#fffed9');
  } else if (color === 2) {
    leaf(4, -15, 6, 1.18);
    path(
      'M-10 -13Q-12 -17 -6 -18Q-7 -21 -3 -21Q2 -21 1 -25Q7 -24 6 -19Q12 -15 7 -12Q0 -10 -10 -13Z',
      grad(-24, 13, '#fffdf9', '#fff4c8'),
      '#93703c',
      1.35
    );
    path('M-6 -17Q-1 -15 5 -19 M-2 -20Q2 -19 3 -21', null, '#e6ae6a', 1.1);
    oval(9, -14, 3, 2.4, '#ae5055', '#612d39', 1);
  } else {
    for (const d of [-1, 1]) {
      dot(d * 16, -12, 5.1, grad(-17, 10, '#99a2ff', '#4d50b9'), '#423f88', 1.3);
      dot(d * 16 - 1, -14, 1.3, '#f9ffff');
    }
    spark(5, -9, 5, '#fffff0');
    spark(10, -5, 2.6);
  }
  if (worry) path('M16 -6Q23 1 19 4Q11 6 16 -6Z', '#acf4ff', '#497293', 1.2);
}
const sprites = new Map();
function cachedFace(color, joy, worry) {
  const key = color + ':' + joy + ':' + worry;
  if (!sprites.has(key)) {
    const img = document.createElement('canvas'),
      old = c;
    img.width = img.height = 224;
    use(img.getContext('2d'));
    c.scale(4, 4);
    c.translate(28, 28);
    sweetFace(color, joy, worry);
    use(old);
    sprites.set(key, img);
  }
  c.drawImage(sprites.get(key), -28, -28, 56, 56);
}
export const rainbow = ['#ff5366', '#ff9740', '#ffea61', '#82ed89', '#66e6ff', '#7599ff', '#e995ff'];
export function sweet(x, y, size, b, t = 0, joy = false, wing = false, worry = false, angle = 0) {
  group(
    x,
    y,
    size,
    () => {
      oval(0, 3, 22, 20, '#310f3955');
      if (b.bridge) {
        glow(0, 0, 39, '#ffec73dd');
        if (wing)
          for (const d of [-1, 1])
            group(
              d * 17,
              -2,
              d,
              () => {
                path(
                  'M0 -2 Q8 -6 15 -15 Q20 -5 12 -2 Q18 -3 15 3 Q12 7 8 6 Q12 12 0 10Z',
                  grad(-14, 23, '#fffdd1', '#ffe376', '#e98611'),
                  '#a05813',
                  1.5
                );
                path('M2 1L11 -6M4 5L10 3', null, cream, 1.6);
              },
              d * 0.19 * Math.sin(t / 100),
              1
            );
        dot(0, 0, 23, '#fffacd');
        rainbow.forEach((col, i) => {
          const a = t / 480 + (i * tau) / 7;
          c.beginPath();
          c.arc(0, 0, 23, a, a + tau / 7 + 0.07);
          paint(null, col, 3.4);
        });
      }
      cachedFace(b.color, joy, worry ? Math.round(Math.sin(t / 100) * 3) / 16 : 0);
      if (b.bridge) {
        crown(0, -20, 10);
        spark(Math.sin(t / 310) * 23, Math.cos(t / 310) * 22, 5, 'white');
      }
    },
    angle
  );
}
export function fork(x, y, s, angle) {
  group(
    x,
    y,
    s,
    () => {
      path('M-6 -23L-6 -14Q-6 -7 0 -7Q6 -7 6 -14L6 -23M0 -23V14', null, '#924522', 5);
      path('M-6 -23L-6 -14Q-6 -7 0 -7Q6 -7 6 -14L6 -23M0 -23V14', null, '#ffd354', 3);
      path('M-6 -21V-15M0 -10V10', null, '#fff9b0', 1);
      dot(0, 15, 3, '#ffcb37', ink, 1);
    },
    angle
  );
}
export function pig(x, y, s, joy = false, tilt = 0, eating = false) {
  group(
    x,
    y,
    s,
    () => {
      const skin = grad(-47, 45, '#fff2dd', '#ffb7ac', '#ff9095');
      oval(0, 36, 39, 34, '#ffa49d', ink, 3);
      for (const d of [-1, 1])
        group(
          d * 34,
          -29,
          d,
          () => {
            path('M-19 -4Q-5 -28 10 -17C21 -3 15 13 9 17Z', skin, ink, 3);
            oval(4, -3, 7, 11, '#ed6d76', null, 0, -0.4);
          },
          0,
          1
        );
      path('M-36 18Q4 26 37 17L39 35Q0 51 -38 35Z', '#bb2846', ink, 2);
      group(
        -22,
        33,
        1,
        () => {
          rect(-9, 0, 21, 35, 5, rose, ink, 2);
          for (let i = -6; i <= 10; i += 4) rect(i, 32, 2, 8, 1, '#b32b46');
          path('M-8 24H11M-8 28H11', null, '#ffcb9d', 2);
        },
        0.2
      );
      rect(-42, 20, 84, 21, 10, grad(20, 22, '#ff7964', '#f43b50', '#bd2446'), ink, 2.5);
      for (let i = -34; i < 38; i += 7) path('M' + i + ' 25l-4 10', null, '#cc2c4188', 2);
      heart(0, 31, 8, cream);
      path(
        'M-48 -3C-49 -32 -32 -44 0 -44C32 -44 49 -29 48 -3C55 36 -54 34 -48 -3Z',
        grad(-44, 68, '#ffe5d3', '#ffb5ac', '#ff9896'),
        ink,
        3
      );
      for (const d of [-1, 1]) {
        cheek(d * 31, 3, 10);
        eye(21 * d, -6, 5.3, joy);
        path('M' + 19 * d + ' -18q4 -3 7 0', null, '#a7554b', 2);
      }
      oval(-17, -32, 9, 3, '#fff4e3', null, 0, -0.25);
      if (eating) oval(0, 12, 13, 10, '#813744', ink, 2);
      else path('M-5 13Q0 19 5 13', null, ink, 2);
      nose(0, 1, 14);
      if (eating)
        for (const [x, y] of [
          [-13, 14],
          [16, 10],
          [20, 15],
          [-19, 11],
        ])
          dot(x, y, 3, cream);
      for (const d of [-1, 1]) oval(34 * d, 45, 11, 9, '#ffb5aa', ink, 2.6, d * 0.5);
    },
    tilt
  );
}
export function bunny(x, y, s, joy = false, tilt = 0, clap = 0) {
  group(
    x,
    y,
    s,
    () => {
      const fur = grad(-41, 77, '#fffefa', '#fff8e9', '#ffdeba');
      for (const d of [-1, 1])
        group(
          22 * d,
          -28,
          1,
          () => {
            oval(0, -27, 14, 37, fur, ink, 3);
            oval(0, -30, 7.8, 25, '#ffb0aa');
            oval(-2, -39, 2.6, 9, '#ffcfc4');
          },
          d * (0.19 + clap * 0.09)
        );
      oval(0, 40, 39, 32, '#fff2da', ink, 3);
      path('M-21 26Q0 39 21 26L31 64H-31Z', grad(24, 44, '#ff9784', '#f55860'), ink, 2.8);
      path('M-23 28Q0 45 23 28', null, cream, 5);
      berry(0, 50, 8);
      path('M-45 -10 C-39 -53 39 -53 45 -10 C64 40 -64 40 -45 -10Z', fur, ink, 3);
      for (const d of [-1, 1]) {
        cheek(31 * d, 7, 9);
        eye(19 * d, -2, 5.2, joy);
        if (!joy) path('M' + 21 * d + ' -4l' + 4 * d + ' -3', null, ink, 2.1);
        oval(d * (32 - 8 * clap), 43 - 16 * clap, 10, 12, '#fff4dc', ink, 2.5, d * 0.65);
      }
      if (joy) path('M-5 9Q0 23 5 9L0 7Z', '#f5646b', ink, 1.7);
      path('M-9 7Q-5 12 0 6Q5 12 9 7', null, ink, 2);
      oval(0, 4, 3.7, 2.6, '#8f4946');
      group(
        21,
        -37,
        0.95,
        () => {
          for (const d of [-1, 1])
            group(
              0,
              0,
              d,
              () => {
                path(
                  'M2 -3Q30 -32 26 -3Q33 22 3 5Z',
                  grad(-14, 29, '#ff9491', '#ff4356', '#cb2640'),
                  ink,
                  2.6
                );
                dot(19, -6, 2.2, cream);
                dot(16, 5, 1.7, cream);
                path('M6 0L13 -2', null, '#bd2843', 2.5);
              },
              0,
              1
            );
          berry(0, 0, 12);
        },
        0.26
      );
    },
    tilt
  );
}
