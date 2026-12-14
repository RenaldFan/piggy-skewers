import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chrome } from './chrome.mjs';

const check = process.argv.includes('--check');
const base = (process.env.PUBLIC_BASE_URL || 'https://renaldfan.github.io/piggy-skewers').replace(/\/+$/, '');
assert(/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?(?:\/[\w.-]+)*$/.test(base), 'Use a public HTTPS base URL');
const read = (file) => readFileSync('src/' + file, 'utf8');
const icon = read('favicon.svg');
const files = [
  'engine/paths',
  'engine/core',
  'engine/storage',
  'audio/synth',
  'view/art',
  'view/stall',
  'view/pages',
  'view/board',
  'main',
];
// Keep the same lexical bindings as the source (in particular, the live canvas context).
const code =
  "'use strict';\n" +
  files
    .map(
      (name) =>
        '// ' +
        name +
        '\n' +
        read(name + '.js')
          .replace(/^import \{[^}]*\} from '[^']+';$/gm, '')
          .replace(/^export /gm, '')
    )
    .join('\n');
new Function(code);
const page = read('index.html')
  .replaceAll('{{BASE}}', base)
  .replace('{{ICON}}', encodeURIComponent(icon))
  .replace('{{CODE}}', () => code);
assert(
  !/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u20E3]/u.test(page + icon),
  'System pictograph detected'
);
assert(
  !/<(?:script|img|video|audio|iframe|source)\b[^>]*\bsrc=|\burl\s*\(|@import|\bfetch\s*\(/i.test(page),
  'External resource'
);
function artifact(name, bytes) {
  const file = 'docs/' + name;
  if (check) assert(readFileSync(file).equals(Buffer.from(bytes)), file + ' is stale');
  else writeFileSync(file, bytes);
}
if (!check) mkdirSync('docs', { recursive: true });
artifact('index.html', page);
artifact('favicon.svg', icon);
await chrome(async ({ size, send, js, requests }) => {
  await size(960, 960, 1);
  await send('Page.navigate', { url: pathToFileURL(resolve('docs/index.html')).href + '#cover' });
  for (let i = 0; i < 100; i++) {
    if (await js("document.querySelector('canvas')?.dataset.page === 'cover'").catch(() => false)) break;
    await new Promise((done) => setTimeout(done, 30));
  }
  assert.equal(await js("document.querySelector('canvas').dataset.page"), 'cover');
  assert(
    await js(`(async()=>{
    const img=new Image();
    img.src=document.querySelector('link[rel="icon"]').href;
    await img.decode();
    return img.naturalWidth>0 && canvas.width===960 && canvas.height===960;
  })()`),
    'Icon or cover failed to render'
  );
  const jpeg = await js("document.querySelector('canvas').toDataURL('image/jpeg', .94).split(',')[1]");
  assert(
    requests.every((u) => /^(file:|data:)/.test(u)),
    requests.join(',')
  );
  artifact('share-cover.jpg', Buffer.from(jpeg, 'base64'));
});
console.log((check ? 'Checked' : 'Built') + ' index.html, favicon.svg, share-cover.jpg (960 x 960).');
