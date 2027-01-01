// Takes the frames of film.html with headless Chrome. node shoot.mjs <fps> <from> <to> <out folder> [every nth]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [fps, from, to, out] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4]), process.argv[5]];
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(here, 'chrome-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1', '--window-size=1280,640', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const portFile = join(profile, 'DevToolsActivePort');
while (!existsSync(portFile)) await wait(50);
await wait(200);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0; const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d.result ?? d.error); waiting.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 640, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `file:///${here.replaceAll('\\', '/')}/film.html` });
await wait(600);
await send('Runtime.evaluate', { expression: 'Promise.all([...document.images].map((i) => i.decode()).concat(document.fonts.ready))', awaitPromise: true });
const first = Math.round(from * fps), last = Math.round(to * fps);
const only = process.env.ONLY ? process.env.ONLY.split(',').map((t) => Math.round(t * fps)) : null; // single moments, to look at
for (let n = first; n < last; n++) {
  if (only && !only.includes(n)) continue;
  const r = await send('Runtime.evaluate', { expression: `seek(${n / fps}); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`, awaitPromise: true });
  if (r.exceptionDetails) { console.error(r.exceptionDetails.exception?.description); break; }
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true });
  writeFileSync(join(out, `${String(n).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'));
}
send('Browser.close'); await Promise.race([new Promise((r) => chrome.once('exit', r)), wait(3000)]); // Chrome may close without an answer
console.log(`frames ${first} to ${last - 1}`);
process.exit(0);
