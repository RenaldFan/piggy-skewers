import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { chrome } from '../scripts/chrome.mjs';
import { position, paths, pairs, neighbors, danger } from '../src/engine/paths.js';
import { create, choose, best, resolve, rescue, dailySeed, caption } from '../src/engine/core.js';
import { saveKey } from '../src/engine/storage.js';

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const file = new URL('../docs/index.html', import.meta.url);
const check = () => execFileSync(process.execPath, ['scripts/build.mjs', '--check'], { stdio: 'inherit' });
test('mobile Chrome | 390 x 844 @2x', async (t) => {
  mkdirSync('preview', { recursive: true });
  await chrome(async ({ js, send, errors, requests, shot, size }) => {
    await size(390, 844, 2);
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    // Fix only the initial seed. The second call must deliver a fresh run.
    // Collect copy output locally, without changing the desktop clipboard.
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
      let testSeed=6;
      crypto.getRandomValues=array=>{array[0]=testSeed++;return array};
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}});
    `,
    });
    const until = async (expr, timeout = 2600) => {
      const end = performance.now() + timeout;
      do {
        if (await js(expr).catch(() => false)) return;
        await wait(12);
      } while (performance.now() < end);
      throw Error(
        'Timed out waiting for ' +
          expr +
          ' ' +
          JSON.stringify(
            await js('[canvas.dataset.page, data.game?.turn, ui.path,ui.gesture]').catch(() => errors)
          )
      );
    };
    const load = async (url) => {
      await send('Page.navigate', { url });
      await until("document.readyState==='complete' && !!document.querySelector('canvas')?.dataset.page");
    };
    const snapshot = async (name) => {
      await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
      const img = await shot();
      assert.equal(img.readUInt32BE(16), 780);
      assert.equal(img.readUInt32BE(20), 1688);
      writeFileSync('preview/' + name + '.png', img);
    };
    const touch = (type, pt) =>
      send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ ...pt, id: 0 }] : [] });
    const down = (p) => touch('touchStart', p),
      move = async (p) => {
        await touch('touchMove', p);
        await until(
          '!ui.gesture || (Math.abs(ui.gesture.last.x-' +
            p.x +
            ')<1 && Math.abs(ui.gesture.last.y-' +
            p.y +
            ')<1)'
        );
      },
      up = () => touch('touchEnd');
    const tap = async (x, y) => {
      await down({ x, y });
      await up();
    };
    const at = (p) => position(p.j, p.k);
    const drawPath = async (route) => {
      await down(at(route[0]));
      for (const p of route.slice(1)) await move(at(p));
    };
    const stable = async () => until('performance.now()>=ui.settle && !ui.gesture');
    const game = () => js('data.game');
    const equalState = async (expected) =>
      assert.deepEqual(await game(), JSON.parse(JSON.stringify(expected)));
    const names = new URLSearchParams({ from: '猪猪', to: '兔兔', note: '今晚，第一串给你。' });
    await load(
      file.href +
        '?' +
        new URLSearchParams({
          from: '<b>春风</b>0123456789',
          to: ' <>&',
          note: '<img src=x onerror=alert(1)>' + String.fromCodePoint(0x1f338) + '甜'.repeat(60),
        })
    );
    await t.test('strict URL limits and escaping', async () => {
      const n = await js('ui.names');
      assert.equal(n.from.length, 8);
      assert.equal(n.to, '兔兔');
      assert.equal(n.note.length, 48);
      assert.doesNotMatch(JSON.stringify(n), /[<>&=\p{Extended_Pictographic}]/u);
      assert.equal(await js('document.images.length'), 0);
    });
    await load(file.href + '?' + names);
    await t.test('mute, resume and five taps', async () => {
      await until("ui.names.note==='今晚，第一串给你。'");
      await snapshot('01-home');
      await tap(360, 35);
      assert.equal(await js('data.muted'), true);
      await tap(360, 35);
      await until("!data.muted && synth.ctx?.state==='running'");
      await tap(360, 35);
      await until('data.muted && synth.bus.gain.value<0.01');
      await tap(360, 35);
      await until("!data.muted && synth.ctx.state==='running' && synth.bus.gain.value>0.3");
      for (let i = 1; i <= 5; i++) {
        await tap(286, 381);
        assert.equal(await js('ui.secret'), i === 5);
      }
      await tap(338, 492);
      assert.equal(await js('ui.secret'), false);
    });
    let s = create(6),
      criticalSave,
      criticalBoard;
    const first = paths(s).find(
      (p) =>
        p.length >= 3 &&
        new Set(p.map((q) => q.j)).size >= 2 &&
        neighbors(s, p).length &&
        resolve(s, p).m.H >= 5
    );
    const result = resolve(s, first),
      timings = [];
    await t.test('touch sweep, undo, no spend, true cross-lane preview', async () => {
      await tap(192, 586);
      await equalState(s);
      await down(at(first[0]));
      await move(at(first[1]));
      await move(at(first[0]));
      assert.equal(await js('ui.path.length'), 1);
      await up();
      await equalState(s);
      await down(at(first[0]));
      await move(at(first[2]));
      assert.equal(await js('ui.path.length'), 3);
      for (const p of first.slice(3)) await move(at(p));
      assert.deepEqual(await js('ui.path'), first);
      assert.deepEqual(await js('ui.preview.m.incoming'), result.m.incoming);
      await snapshot('02-swipe-preview');
    });
    await t.test('unaffected lane starts within 120 ms during prior extraction', async () => {
      const next = pairs(result.state).find((p) => p.every((q) => !result.m.route.includes(q.j)));
      await up();
      await down(at(next[0]));
      const timing = await js(
        '[ui.path[0]?.id,ui.idle-ui.fx.at(-1).t,performance.now()<ui.settle,ui.commitMs]'
      );
      assert.equal(timing[0], next[0].id);
      assert(timing[1] >= 0 && timing[1] <= 120, timing);
      assert(timing[2]);
      await move(at(next[1]));
      await up();
      s = resolve(result.state, next).state;
      await equalState(s);
      timings.push(timing[3], await js('ui.commitMs'));
      console.log('Early touch ms', timing[1]);
      await stable();
    });
    await t.test('refresh during play, idle hint and cancel', async () => {
      await send('Page.reload', { ignoreCache: true });
      await until("canvas.dataset.page==='board' && data.game.turn===2");
      await equalState(s);
      await until('ui.hint?.length>=2', 4600);
      assert.deepEqual(await js('ui.hint'), best(s));
      await down(at(best(s)[0]));
      await touch('touchCancel');
      await equalState(s);
    });
    await t.test('60 real gestures, blessings, evolved bridges and critical recovery', async () => {
      let seenDanger = false,
        gold = 0,
        partner = 0;
      const choices = [];
      while (!s.end) {
        await stable();
        if (s.choice) {
          const index = s.choice === 1 ? 0 : 2;
          choices.push(s.turn);
          await until("canvas.dataset.page==='choice'");
          if (s.choice === 1) {
            const before = await js('canvas.toDataURL()');
            await wait(685);
            await snapshot('03-blessing-pick');
            assert.notEqual(await js('canvas.toDataURL()'), before);
          }
          await tap(73 + index * 122, 470);
          s = choose(s, index);
          await equalState(s);
          await until("canvas.dataset.page==='board'");
        }
        if (s.energy === 12 && (s.turn < 33 || seenDanger)) {
          const lengths = s.lanes.map((a) => a.length),
            j = lengths.indexOf(Math.max(...lengths));
          const p = position(j, lengths[j] - 1);
          if (partner % 2) {
            await down({ x: 62, y: 790 });
            await move(p);
            await up();
          } else {
            await tap(62, 790);
            assert(await js('ui.aim'));
            await tap(p.x, p.y);
          }
          const old = s;
          s = rescue(s, j).state;
          assert.equal(s.turn, old.turn);
          assert.equal(s.lanes[j].length, old.lanes[j].length - 3);
          partner++;
          await equalState(s);
          await stable();
        }
        let route,
          crisis = false;
        if (s.turn >= 36 && !seenDanger) {
          if (danger(s).length) {
            seenDanger = crisis = true;
          } else {
            const list = pairs(s).filter((p) => p.every((q) => q.j === 0 && !s.lanes[q.j][q.k].bridge));
            route = list.find((p) => resolve(s, p).m.W < 2) || list[0];
          }
        }
        route ??= best(s);
        const result = resolve(s, route);
        if (s.turn >= 36 && result.m.events.some((e) => e.gold)) gold++;
        await drawPath(route);
        assert.deepEqual(await js('ui.path'), route, 'real touch path on turn ' + (s.turn + 1));
        if (crisis) {
          assert.equal(s.energy, 12);
          assert(s.lanes.flat().some((b) => b.bridge));
          assert(await js('ui.preview.m.saved'));
          criticalSave = await js("localStorage.getItem('" + saveKey + "')");
          criticalBoard = s;
          await snapshot('04-phase3-climax');
        }
        await up();
        s = result.state;
        timings.push(await js('ui.commitMs'));
        await equalState(s);
        if (s.choice) assert.equal(await js('scene(ui.fx.at(-1).t)'), 'board');
        if (s.turn === 12) {
          const saved = await js(
            "JSON.parse(JSON.parse(localStorage.getItem('" + saveKey + "')).payload).game"
          );
          assert.deepEqual(saved, await game());
          await send('Page.reload', { ignoreCache: true });
          await until('data.game.turn===12 && ui.fx.length===0');
          await equalState(s);
        }
      }
      assert.deepEqual(choices, [16, 36]);
      assert.equal(s.end, 'complete');
      assert.equal(s.turn, 60);
      assert(partner >= 3 && seenDanger && gold > 0);
      timings.sort((a, b) => a - b);
      console.log('Release through save ms, median / p95 / max', timings[29], timings[56], timings.at(-1));
      assert.equal(timings.length, 60);
      assert(timings[56] < 1);
      console.log('Score', s.score, 'gold turns', gold, 'partner', partner, caption(s.highlight));
    });
    await t.test('polaroid, copy, same seed, new seed, medals and daily', async () => {
      await until("canvas.dataset.page==='finish'");
      assert(
        s.highlight.path.length > 0 && s.highlight.before.length === 4 && s.highlight.after.length === 4
      );
      await snapshot('05-highlight-polaroid');
      await tap(195, 798);
      assert((await js('window.copied')).includes(caption(s.highlight)));
      const restart = async (y, seed) => {
        const begin = performance.now();
        await tap(195, y);
        await until("canvas.dataset.page==='board' && data.game.turn===0", 900);
        const ms = performance.now() - begin;
        assert(ms < 350, 'Restart ms ' + ms);
        const g = await game();
        assert.equal(g.seed, seed);
        await equalState(create(seed));
        const p = at(pairs(g)[0][0]);
        await down(p);
        assert.equal(await js('ui.path.length'), 1);
        await up();
        console.log('Restart ms', ms);
      };
      // Exercise both buttons from the same completed save without another 60-turn run.
      const snapshotSave = await js("localStorage.getItem('" + saveKey + "')");
      await restart(731, 6);
      await js("localStorage.setItem('" + saveKey + "'," + JSON.stringify(snapshotSave) + ')');
      await send('Page.reload', { ignoreCache: true });
      await until("canvas.dataset.page==='finish'");
      await equalState(s);
      await restart(660, 7);
      await tap(25, 32);
      await tap(195, 770);
      await until("canvas.dataset.page==='shelf'");
      assert.equal(await js('data.medals'), 255);
      await snapshot('06-shelf');
      await tap(195, 760);
      await tap(195, 668);
      await equalState(create(dailySeed(), true));
      await tap(25, 32);
      await tap(195, 588);
      await equalState(create(7));
    });
    await t.test('damaged primary, partner rescue at 11 and failed rescue settlement', async () => {
      async function restoreCritical() {
        await js(
          "localStorage.setItem('" +
            saveKey +
            "','corrupt'); localStorage.setItem('" +
            saveKey +
            "_backup'," +
            JSON.stringify(criticalSave) +
            ')'
        );
        await send('Page.reload', { ignoreCache: true });
        await until(
          "canvas.dataset.page==='board' && data.game.turn===" + criticalBoard.turn + ' && !ui.fx.length'
        );
        await equalState(criticalBoard);
      }
      await restoreCritical();
      const j = danger(criticalBoard)[0];
      await down({ x: 62, y: 789 });
      await move(position(j, 10));
      await up();
      const saved = rescue(criticalBoard, j);
      await equalState(saved.state);
      assert(saved.m.saved && saved.state.lanes[j].length === 8);
      await restoreCritical();
      const losing = pairs(criticalBoard).find((p) => resolve(criticalBoard, p).m.failed);
      await drawPath(losing);
      assert(await js('ui.preview.m.failed && !ui.preview.m.saved'));
      await up();
      await until("canvas.dataset.page==='finish'");
      const failed = resolve(criticalBoard, losing).state;
      await equalState(failed);
      assert.equal(failed.end, 'full');
      assert(failed.score > criticalBoard.score);
      assert(failed.highlight && failed.medals);
      await tap(195, 731);
      await equalState(create(6));
    });
    await t.test('offline, no system pictographs or runtime errors', async () => {
      assert(
        requests.every((u) => /^(file:|data:)/.test(u)),
        requests.join(',')
      );
      assert.doesNotMatch(
        readFileSync(file, 'utf8'),
        /[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u20E3]/u
      );
      assert.deepEqual(errors, []);
    });
  });
});
test('deterministic release files', check);
