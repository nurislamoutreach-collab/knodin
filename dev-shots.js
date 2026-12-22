'use strict';
// Dev-инструмент: скриншоты страниц прототипа через Chrome DevTools Protocol (без зависимостей).
// Использование: node dev-shots.js [outDir]
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots'));
const PORT = 9333;
const BASE = 'http://localhost:' + (process.env.PORT || 3040);

fs.mkdirSync(OUT, { recursive: true });

function httpJson(method, url) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method }, (res) => {
      const c = [];
      res.on('data', (d) => c.push(d));
      res.on('end', () => { try { resolve(JSON.parse(Buffer.concat(c).toString())); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.rej(new Error(msg.error.message)); else p.res(msg.result);
    } else if (msg.method) events.push(msg.method);
  };
  const send = (method, params) => new Promise((res, rej) => {
    const mid = ++id;
    pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
  return { send, ws, events };
}

async function main() {
  const userDir = path.join(OUT, '_chrome-profile');
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + userDir, 'about:blank',
  ], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 40; i++) {
    try { version = await httpJson('GET', 'http://127.0.0.1:' + PORT + '/json/version'); break; } catch (e) { await sleep(250); }
  }
  if (!version) throw new Error('Chrome did not start');
  const targets = await httpJson('GET', 'http://127.0.0.1:' + PORT + '/json/list');
  let page = targets.find((t) => t.type === 'page');
  if (!page) page = await httpJson('PUT', 'http://127.0.0.1:' + PORT + '/json/new?about:blank');
  const c = await connect(page.webSocketDebuggerUrl);
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });

  async function setViewport(width, height, mobile) {
    await c.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: !!mobile });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: !!mobile });
  }
  async function navigate(url) {
    await c.send('Page.navigate', { url });
    for (let i = 0; i < 60; i++) {
      await sleep(120);
      const r = await c.send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
      if (r.result.value === 'complete') break;
    }
    await sleep(450);
    await evalJs('document.documentElement.style.scrollBehavior = "auto"');
  }
  async function evalJs(expr) {
    const r = await c.send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result.value;
  }
  async function shot(name, scrollExpr) {
    if (scrollExpr) {
      await evalJs('(function(){' + scrollExpr + '})()');
      await sleep(250);
    }
    const r = await c.send('Page.captureScreenshot', { format: 'png' });
    const file = path.join(OUT, name + '.png');
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    console.log('saved', name + '.png');
  }

  const desktop = [1440, 1000];
  const mobile = [390, 844];

  // 1. Home: hero
  await setViewport(desktop[0], desktop[1], false);
  await navigate(BASE + '/');
  await shot('01-home-hero', 'window.scrollTo(0,0)');
  await shot('02-home-rating', 'window.scrollTo(0, document.querySelector("#rating").offsetTop - 70)');
  await shot('03-home-catalog', 'window.scrollTo(0, document.querySelector("#catalog").offsetTop - 70)');
  await shot('04-home-catalog2', 'window.scrollTo(0, document.querySelector("#catalog").offsetTop + 700)');
  await shot('05-home-calc', 'window.scrollTo(0, document.querySelector("#calc").offsetTop - 70)');
  await shot('06-home-calc-quiz', 'document.querySelector(\'.calc-tab[data-pane="quiz"]\').click(); window.scrollTo(0, document.querySelector("#calc").offsetTop - 70)');
  await shot('07-home-calc-path', 'document.querySelector(\'.calc-tab[data-pane="path"]\').click(); window.scrollTo(0, document.querySelector("#calc").offsetTop - 70)');
  await shot('08-home-popular', 'window.scrollTo(0, document.querySelector("#popular").offsetTop - 70)');
  await shot('09-home-choose', 'window.scrollTo(0, document.querySelector("#choose").offsetTop - 70)');
  await shot('10-home-steps', 'window.scrollTo(0, document.querySelector("#steps").offsetTop - 70)');
  await shot('11-home-why', 'window.scrollTo(0, document.querySelector("#why").offsetTop - 70)');
  await shot('12-home-faq', 'window.scrollTo(0, document.querySelector("#faq").offsetTop - 70)');
  await shot('13-home-lead', 'window.scrollTo(0, document.querySelector("#lead").offsetTop - 40)');
  await shot('14-home-footer', 'window.scrollTo(0, document.body.scrollHeight)');

  // 2. Category page
  await navigate(BASE + '/vnzh/');
  await shot('15-cat-top', 'window.scrollTo(0,0)');
  await shot('16-cat-catalog', 'window.scrollTo(0, document.querySelector("#catalog").offsetTop - 70)');
  await shot('17-cat-table', 'window.scrollTo(0, document.querySelector("#table").offsetTop - 70)');

  // 3. Program page
  await navigate(BASE + '/programma/oae-zolotaya-viza/');
  await shot('18-program-top', 'window.scrollTo(0,0)');
  await shot('19-program-facts', 'window.scrollTo(0, document.querySelector("#facts").offsetTop - 80)');
  await shot('20-program-calc', 'window.scrollTo(0, document.querySelector("#calc").offsetTop - 80)');
  await shot('21-program-path', 'window.scrollTo(0, document.querySelector("#path").offsetTop - 80)');
  await shot('22-program-similar', 'window.scrollTo(0, document.querySelector("#similar").offsetTop - 80)');

  // 4. Calculators & methodology
  await navigate(BASE + '/kalkulyatory/');
  await shot('23-calc-page', 'window.scrollTo(0, 150)');
  await navigate(BASE + '/metodika/');
  await shot('24-method-top', 'window.scrollTo(0, 0)');
  await shot('25-method-table', 'window.scrollTo(0, document.querySelector("#full-rating").offsetTop - 70)');

  // 5. Mobile home + program
  await setViewport(mobile[0], mobile[1], true);
  await navigate(BASE + '/');
  await shot('30-mob-hero', 'window.scrollTo(0,0)');
  await shot('31-mob-rating', 'window.scrollTo(0, document.querySelector("#rating").offsetTop - 70)');
  await shot('32-mob-catalog', 'window.scrollTo(0, document.querySelector("#catalog").offsetTop - 70)');
  await navigate(BASE + '/programma/oae-zolotaya-viza/');
  await shot('33-mob-program', 'window.scrollTo(0,0)');
  await shot('34-mob-program-facts', 'window.scrollTo(0, document.querySelector("#facts").offsetTop - 70)');

  // 6. Dark theme home
  await setViewport(desktop[0], desktop[1], false);
  await navigate(BASE + '/');
  await evalJs('document.documentElement.setAttribute("data-theme","dark")');
  await shot('40-dark-hero', 'window.scrollTo(0,0)');
  await shot('41-dark-catalog', 'window.scrollTo(0, document.querySelector("#catalog").offsetTop - 70)');
  await shot('42-dark-calc', 'window.scrollTo(0, document.querySelector("#calc").offsetTop - 70)');

  c.ws.close();
  chrome.kill();
  console.log('done →', OUT);
}

main().catch((e) => { console.error(e); process.exit(1); });
