import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { once } from 'node:events';

// A private DevTools pipe, a fresh local profile, no server or npm dependencies.
export async function chrome(run) {
  const dir = mkdtempSync(resolve('.roll-chrome-'));
  // In a managed macOS sandbox the GUI application cannot register with LaunchServices.
  // Only use this local-file test mode in an already isolated environment.
  const cache = resolve(homedir(),'Library/Caches/ms-playwright');
  const shell = !process.env.CHROME && process.platform==='darwin' && process.env.CODEX_SANDBOX==='seatbelt' && existsSync(cache)
    && readdirSync(cache).filter(n=>n.startsWith('chromium_headless_shell-')).sort().reverse()
      .map(n=>resolve(cache,n,'chrome-headless-shell-mac-arm64/chrome-headless-shell')).find(p=>existsSync(p));
  const proc = spawn(
    shell || process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    [
      '--headless=new',
      ...(shell ? ['--single-process','--in-process-gpu','--no-sandbox'] : []),
      '--disable-background-networking',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-component-update',
      '--disable-sync',
      '--disable-breakpad',
      '--disable-crash-reporter',
      '--disable-extensions',
      '--disable-gpu', '--mute-audio',
      '--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND',
      '--use-mock-keychain',
      '--user-data-dir=' + dir,
      '--remote-debugging-pipe',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], env: { ...process.env, TMPDIR: dir, HOME: dir } }
  );
  let next = 0,
    buffer = '',
    logs = '',
    sessionId;
  const requests = [], errors = [],
    pending = new Map();
  const exited = once(proc, 'exit');
  proc.stderr.on('data', (chunk) => (logs = (logs + chunk).slice(-1000)));
  proc.on('exit', () => {
    for (const { reject } of pending.values()) reject(Error(logs || 'Chrome closed'));
  });
  proc.stdio[4].setEncoding('utf8');
  proc.stdio[4].on('data', (chunk) => {
    buffer += chunk;
    let i;
    while ((i = buffer.indexOf('\0')) >= 0) {
      const m = JSON.parse(buffer.slice(0, i));
      buffer = buffer.slice(i + 1);
      if (
        m.method === 'Runtime.exceptionThrown' ||
        (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') ||
        (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      )
        errors.push(m.params);
      if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
      const task = pending.get(m.id);
      if (task) {
        pending.delete(m.id);
        if (m.error) task.reject(Error(m.error.message));
        else task.resolve(m.result);
      }
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++next;
      pending.set(id, { resolve, reject });
      proc.stdio[3].write(JSON.stringify({ method, id, sessionId, params }) + '\0');
    });
  async function js(expression) {
    const r = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true,
    });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  const size = (width, height, dpr = 2) =>
    send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: true });
  const shot = async (format = 'png') =>
    Buffer.from(
      (await send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 94 } : {}) })).data,
      'base64'
    );
  const timeout = setTimeout(() => proc.kill(), 120000);
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
    for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await send(domain + '.enable');
    await run({ js, send, errors, requests, size, shot });
    if (errors.length) throw Error(JSON.stringify(errors).slice(0, 2000));
  } finally {
    clearTimeout(timeout);
    if (proc.exitCode === null && !proc.signalCode) await send('Browser.close').catch(() => proc.kill());
    await exited;
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
