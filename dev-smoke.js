'use strict';
// Smoke-тест прототипа: запускать при работающем сервере (node server.js)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { loadAll } = require('./lib/data');

const PORT = Number(process.env.PORT) || 3040;
const BASE = 'http://127.0.0.1:' + PORT;
const db = loadAll();

function req(method, p, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request(BASE + p, {
      method,
      headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {},
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

let fails = 0;
function check(cond, label) {
  if (cond) console.log('  ok   ' + label);
  else { fails++; console.log('  FAIL ' + label); }
}

(async () => {
  const pages = ['/', '/vnzh/', '/pmzh/', '/grazhdanstvo/', '/vizy/', '/kalkulyatory/', '/metodika/', '/programma/vanuatu/', '/programma/oae-zolotaya-viza/', '/sitemap.xml', '/robots.txt', '/assets/style.css', '/assets/app.js', '/assets/favicon.svg'];
  console.log('Pages:');
  for (const p of pages) {
    const r = await req('GET', p);
    check(r.status === 200, p + ' → 200 (' + r.body.length + ' b)');
  }

  console.log('404:');
  const nf = await req('GET', '/programma/no-such-slug/');
  check(nf.status === 404 && nf.body.includes('Страница не найдена'), 'unknown program → 404 page');
  const nf2 = await req('GET', '/abrakadabra');
  check(nf2.status === 404, 'unknown route → 404');

  console.log('SEO:');
  const home = await req('GET', '/');
  check(home.body.includes('<title>') && home.body.includes('canonical'), 'home: title + canonical');
  check(home.body.includes('"@type":"FAQPage"'), 'home: FAQPage JSON-LD');
  check(home.body.includes('"@type":"ItemList"'), 'home: ItemList JSON-LD');
  const prog = await req('GET', '/programma/vanuatu/');
  check(prog.body.includes('"@type":"BreadcrumbList"') && prog.body.includes('"@type":"Service"') && prog.body.includes('"@type":"FAQPage"'), 'program: Breadcrumb + Service + FAQ JSON-LD');
  check(prog.body.includes('<h1>') && prog.body.includes('Гражданство Вануату'), 'program: H1 + content');
  const cat = await req('GET', '/vnzh/');
  check(cat.body.includes('"@type":"FAQPage"') && (cat.body.match(/co-card ex-card/g) || []).length === db.providers.length, 'category exnode: FAQ + company cards');
  const catLegacy = await req('GET', '/vnzh/?v=table');
  check((catLegacy.body.match(/class="pcard"/g) || []).length === db.byCategory.vnzh.length, 'category legacy (?v=table): cards count = ' + db.byCategory.vnzh.length);
  const rd = await req('GET', '/ratings/vnz');
  check(rd.status === 301 && rd.headers.location === '/', '/ratings/vnz → 301 to /');
  const allCo = await req('GET', '/kompanii/');
  check(allCo.status === 200 && allCo.body.includes('data-layout="exnode"'), '/kompanii/ renders exnode layout');
  const sm = await req('GET', '/sitemap.xml');
  const locs = (sm.body.match(/<loc>/g) || []).length;
  check(locs === db.programs.length + db.providers.length + 8, 'sitemap: ' + locs + ' urls (expected ' + (db.programs.length + db.providers.length + 8) + ')');
  check(sm.body.includes('/programma/vanuatu/'), 'sitemap: includes program url');
  const rob = await req('GET', '/robots.txt');
  check(rob.body.includes('Sitemap:') && rob.body.includes('Disallow: /api/'), 'robots.txt');

  console.log('API:');
  const api = await req('GET', '/api/programs');
  const apiJson = JSON.parse(api.body);
  check(api.status === 200 && apiJson.count === db.programs.length, '/api/programs → ' + apiJson.count + ' programs');
  check(db.programs.every((p) => p.c.score >= 1 && p.c.score <= 10), 'all scores in 1..10');
  const ranked = db.ranked.map((p) => p.c.score);
  check(ranked.every((v, i) => i === 0 || ranked[i - 1] >= v), 'ranking sorted desc');

  console.log('Lead API:');
  const leadsFile = path.join(__dirname, 'data', 'leads.jsonl');
  const before = fs.existsSync(leadsFile) ? fs.readFileSync(leadsFile, 'utf8').split('\n').filter(Boolean).length : 0;
  const bad = await req('POST', '/api/lead', { name: 'A', contact: '' });
  check(bad.status === 400 && JSON.parse(bad.body).ok === false, 'invalid lead → 400');
  const hp = await req('POST', '/api/lead', { name: 'Spam', contact: 'spam@x', _hp: 'bot' });
  check(hp.status === 200 && JSON.parse(hp.body).ok === true, 'honeypot → silently ok');
  const good = await req('POST', '/api/lead', { name: 'Тест Тестов', contact: '@test_smoke', service: 'ВНЖ', comment: 'Проверка формы', _program: 'Гражданство Вануату', _source: '/programma/vanuatu/' });
  check(good.status === 200 && JSON.parse(good.body).ok === true, 'valid lead → ok');
  const after = fs.readFileSync(leadsFile, 'utf8').split('\n').filter(Boolean);
  check(after.length === before + 1, 'lead persisted to data/leads.jsonl (+1, honeypot not saved)');
  const last = JSON.parse(after[after.length - 1]);
  check(last.name === 'Тест Тестов' && last._hp === undefined && last.program === 'Гражданство Вануату', 'saved lead fields correct');

  console.log('Calc & client data:');
  check(home.body.includes('window.__DATA__='), 'home embeds client data');
  check(home.body.includes('data-ex-budget'), 'home exnode embeds budget calculator');
  const homeTable = await req('GET', '/?v=table');
  check(homeTable.body.includes('id="cb-program"') && homeTable.body.includes('id="quiz-pane"') && homeTable.body.includes('id="tp-program"'), 'home legacy (?v=table) embeds 3 calculators');
  check(prog.body.includes('data-pcalc="vanuatu"'), 'program page embeds mini calculator');

  console.log('Methodology check:');
  const p = db.bySlug.get('vanuatu');
  check(p.budget === 130000 + 15000 + 8000, 'vanuatu budget = ' + p.budget);
  check(p.c.score > 0 && p.rank >= 1, 'vanuatu score ' + p.c.score + ', rank ' + p.rank);

  console.log(fails === 0 ? '\nALL CHECKS PASSED' : '\nFAILED: ' + fails);
  process.exit(fails === 0 ? 0 : 1);
})().catch((e) => { console.error('Smoke test error:', e.message); process.exit(1); });
