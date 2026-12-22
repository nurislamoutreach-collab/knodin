'use strict';
// Dev-проверка горизонтального оверфлоу на разных ширинах: node dev-overflow.js
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:' + (process.env.PORT || 3040);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function j(method, url) {
  return new Promise((res, rej) => {
    const q = http.request(url, { method }, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(JSON.parse(Buffer.concat(c).toString()))); });
    q.on('error', rej); q.end();
  });
}
(async () => {
  const profile = path.join(require('os').tmpdir(), 'mf-overflow-profile');
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9335', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 40; i++) { try { list = await j('GET', 'http://127.0.0.1:9335/json/list'); break; } catch (e) { await sleep(250); } }
  const page = list.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map();
  ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id && pend.has(msg.id)) { pend.get(msg.id)(msg.result || msg.error); pend.delete(msg.id); } };
  const send = (method, params) => new Promise((r) => { const mid = ++id; pend.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params: params || {} })); });
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;

  const pages = ['/', '/vnzh/', '/pmzh/', '/grazhdanstvo/', '/vizy/', '/programma/oae-zolotaya-viza/', '/kalkulyatory/', '/metodika/'];
  const widths = [1440, 1200, 1024, 900, 820, 768, 700, 620, 560, 480, 414, 390, 360];
  let bad = 0;
  for (const w of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 800 });
    for (const p of pages) {
      await send('Page.navigate', { url: BASE + p });
      await sleep(600);
      const r = await ev(`(() => { const cw = document.documentElement.clientWidth; const sw = document.documentElement.scrollWidth; return { cw, sw }; })()`);
      if (r.sw > r.cw + 1) { bad++; console.log('OVERFLOW ' + w + 'px ' + p + ' sw=' + r.sw + ' cw=' + r.cw); }
    }
  }
  console.log(bad === 0 ? 'NO HORIZONTAL OVERFLOW' : 'issues: ' + bad);
  ws.close(); chrome.kill();
})();
