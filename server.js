'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadAll } = require('./lib/data');
const { renderHome, renderCategory, absUrl } = require('./lib/pages');
const {
  renderProgram,
  renderCompaniesPage,
  renderCompanyProfile,
  renderCalculators,
  renderMethodology,
  renderNotFound,
} = require('./lib/pages-extra');
const explore = require('./lib/explore');
const { renderServiceGuidePage } = require('./lib/service-guides');
const { renderChecklistPage, renderPodborPage, renderComparePage } = require('./lib/tools');

const PORT = Number(process.env.PORT) || 3040;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const LEADS_FILE = process.env.LEADS_FILE || path.join(__dirname, 'data', 'leads.jsonl');
const db = loadAll();
const CATS = Object.keys(db.content.categories);

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

const siteCache = new Map();
function baseFromReq(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const fwdProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const proto = fwdProto === 'https' ? 'https' : 'http';
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || ('localhost:' + PORT)).split(',')[0].trim();
  const cleanHost = rawHost.replace(/[^a-zA-Z0-9.\-:[\]]/g, '') || ('localhost:' + PORT);
  return proto + '://' + cleanHost;
}
function dbForBase(base) {
  let cached = siteCache.get(base);
  if (!cached) {
    cached = Object.assign({}, db, {
      content: Object.assign({}, db.content, { site: Object.assign({}, db.content.site, { url: base }) }),
    });
    siteCache.set(base, cached);
  }
  return cached;
}

function baseHeaders(extra) {
  return Object.assign({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }, extra || {});
}

function send(res, status, body, headers, isHead) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body || '', 'utf8');
  res.writeHead(status, baseHeaders(Object.assign({ 'Content-Length': buf.length }, headers || {})));
  res.end(isHead ? undefined : buf);
}

function sendHtml(res, status, html, isHead, extraHeaders) {
  send(res, status, html, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }, extraHeaders || {}), isHead);
}

function sendJson(res, status, obj, isHead, extraHeaders) {
  send(res, status, JSON.stringify(obj), Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extraHeaders || {}), isHead);
}

function serveStatic(res, relPath, isHead) {
  const clean = path.normalize(relPath).replace(/^([/\\])+/, '');
  const full = path.join(PUBLIC_DIR, clean);
  if (!full.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden', { 'Content-Type': 'text/plain; charset=utf-8' }, isHead);
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' }, isHead);
    const mime = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
    const stream = fs.createReadStream(full);
    res.writeHead(200, baseHeaders({ 'Content-Type': mime, 'Content-Length': st.size, 'Cache-Control': 'public, max-age=3600' }));
    if (isHead) { stream.destroy(); res.end(); return; }
    stream.pipe(res);
  });
}

function sitemap(rdb) {
  const urls = [];
  const add = (p, priority) => urls.push({ loc: absUrl(rdb, p), priority: priority || '0.7' });
  add('/', '1.0');
  CATS.forEach((c) => add('/' + c + '/', '0.9'));
  add('/kompanii/', '0.9');
  db.programs.forEach((p) => add('/programma/' + p.slug + '/', '0.8'));
  db.providers.forEach((co) => add('/kompanii/' + co.slug + '/', '0.8'));
  add('/kalkulyatory/', '0.8');
  add('/metodika/', '0.5');
  explore.exploreUrls(rdb).forEach((u) => add(u, u.split('/').filter(Boolean).length <= 1 ? '0.8' : '0.7'));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url><loc>' + u.loc + '</loc><lastmod>2026-12-22</lastmod><changefreq>weekly</changefreq><priority>' + u.priority + '</priority></url>').join('\n') +
    '\n</urlset>\n';
}

function readJsonBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (ch) => {
      size += ch.length;
      if (size > limit) { reject(new Error('payload_too_large')); req.destroy(); return; }
      chunks.push(ch);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (e) { reject(new Error('bad_json')); }
    });
    req.on('error', () => reject(new Error('network')));
  });
}

function cleanStr(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

async function handleLead(req, res) {
  const cors = { 'Access-Control-Allow-Origin': '*' };
  let body;
  try { body = await readJsonBody(req, 32 * 1024); }
  catch (e) { return sendJson(res, e.message === 'payload_too_large' ? 413 : 400, { ok: false, error: 'Некорректный запрос' }, false, cors); }

  if (cleanStr(body._hp, 50)) return sendJson(res, 200, { ok: true }, false, cors);

  const name = cleanStr(body.name, 80);
  const contact = cleanStr(body.contact, 120);
  if (name.length < 2) return sendJson(res, 400, { ok: false, error: 'Укажите имя (минимум 2 символа)' }, false, cors);
  if (contact.length < 3) return sendJson(res, 400, { ok: false, error: 'Укажите Telegram, телефон или email' }, false, cors);

  const entry = {
    ts: new Date().toISOString(),
    name,
    contact,
    service: cleanStr(body.service, 60),
    comment: cleanStr(body.comment, 300),
    program: cleanStr(body._program, 200),
    source: cleanStr(body._source, 200),
    ip: cleanStr((req.socket && req.socket.remoteAddress) || '', 60),
  };
  try {
    fs.appendFileSync(LEADS_FILE, JSON.stringify(entry) + '\n', 'utf8');
  } catch (e) {
    return sendJson(res, 500, { ok: false, error: 'Не удалось сохранить заявку, попробуйте ещё раз' }, false, cors);
  }
  console.log('[lead]', entry.ts, entry.name, '|', entry.contact, '|', entry.program || entry.service || '—');
  return sendJson(res, 200, { ok: true }, false, cors);
}

const server = http.createServer(async (req, res) => {
  const isHead = req.method === 'HEAD';
  let pathname, parsedUrl;
  try { parsedUrl = new URL(req.url, 'http://localhost'); pathname = decodeURIComponent(parsedUrl.pathname); }
  catch (e) { return send(res, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' }, isHead); }

  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');

  if (req.method === 'OPTIONS' && pathname === '/api/lead') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    });
    res.end();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && pathname === '/api/lead')) {
    return send(res, 405, 'Method Not Allowed', { 'Content-Type': 'text/plain; charset=utf-8' }, isHead);
  }

  const rdb = dbForBase(baseFromReq(req));
  const LAYOUTS = { exnode: 1, table: 1, bento: 1, split: 1 };
  const qv = parsedUrl.searchParams.get("v");
  let layoutVariant = "exnode";
  let layoutHeaders;
  if (qv && LAYOUTS[qv]) {
    layoutVariant = qv;
    layoutHeaders = { "Set-Cookie": "vlayout=" + layoutVariant + "; Path=/; Max-Age=31536000; SameSite=Lax" };
  } else {
    const mCookie = (req.headers.cookie || "").match(/(?:^|;\s*)vlayout=(exnode|table|bento|split)(?:;|$)/);
    if (mCookie && LAYOUTS[mCookie[1]]) layoutVariant = mCookie[1];
  }
  if (layoutHeaders) {
    res.setHeader('Set-Cookie', layoutHeaders['Set-Cookie']);
  }

  const exRatingRedirects = { '/ratings': '/', '/ratings/vnz': '/', '/ratings/vnzh': '/', '/ratings/pmzh': '/pmzh/', '/ratings/grazhdanstvo': '/grazhdanstvo/', '/ratings/vizy': '/vizy/' };
  if (exRatingRedirects[pathname] && req.method !== 'POST') {
    res.writeHead(301, { Location: exRatingRedirects[pathname] });
    res.end();
    return;
  }

  try {
    if (pathname === '/api/lead' && req.method === 'POST') return await handleLead(req, res);

    if (pathname.startsWith('/assets/')) return serveStatic(res, pathname.slice('/assets/'.length), isHead);

    if (pathname === '/robots.txt') {
      const txt = 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ' + absUrl(rdb, '/sitemap.xml') + '\n';
      return send(res, 200, txt, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }, isHead);
    }
    if (pathname === '/sitemap.xml') {
      return send(res, 200, sitemap(rdb), { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }, isHead);
    }
    if (pathname === '/api/programs') return sendJson(res, 200, { count: rdb.programs.length, programs: rdb.programs }, isHead);
    if (pathname === '/api/companies') return sendJson(res, 200, { count: rdb.providers.length, companies: rdb.providers }, isHead);
    const mRevApi = pathname.match(/^\/api\/reviews\/([a-z0-9-]+)$/);
    if (mRevApi) {
      const co = rdb.byProviderSlug.get(mRevApi[1]);
      if (!co) return sendJson(res, 404, { ok: false, error: 'Компания не найдена' }, isHead);
      return sendJson(res, 200, { slug: co.slug, name: co.name, logo: co.logo, rating: co.rating, reviews: rdb.reviewsByProvider[co.slug] || [] }, isHead);
    }

    if (pathname === '/') return sendHtml(res, 200, renderHome(rdb, layoutVariant), isHead, layoutHeaders);

    if (pathname === '/kompanii') return sendHtml(res, 200, renderCompaniesPage(rdb, layoutVariant), isHead, layoutHeaders);
    const mCo = pathname.match(/^\/kompanii\/([a-z0-9-]+)$/);
    if (mCo) {
      const co = rdb.byProviderSlug.get(mCo[1]);
      if (co) return sendHtml(res, 200, renderCompanyProfile(rdb, co, layoutVariant), isHead, layoutHeaders);
    }

    const catKey = pathname.slice(1);
    if (CATS.includes(catKey)) return sendHtml(res, 200, renderCategory(rdb, catKey, layoutVariant), isHead, layoutHeaders);

    if (pathname === '/kalkulyatory') return sendHtml(res, 200, renderCalculators(rdb, layoutVariant), isHead, layoutHeaders);
    if (pathname === '/metodika') return sendHtml(res, 200, renderMethodology(rdb, layoutVariant), isHead, layoutHeaders);

    if (pathname === '/strany') return sendHtml(res, 200, explore.renderCountriesIndex(rdb), isHead);
    const mStrany = pathname.match(/^\/strany\/([a-z0-9-]+)$/);
    if (mStrany) { const pg = explore.renderCountryPage(rdb, mStrany[1]); if (pg) return sendHtml(res, 200, pg, isHead); }

    if (pathname === '/akademiya') return sendHtml(res, 200, explore.renderAcademyIndex(rdb), isHead);
    const mAk = pathname.match(/^\/akademiya\/([a-z0-9-]+)$/);
    if (mAk) { const pg = explore.renderArticlePage(rdb, mAk[1]); if (pg) return sendHtml(res, 200, pg, isHead); }

    if (pathname === '/voprosy') return sendHtml(res, 200, explore.renderQuestionsPage(rdb), isHead);
    if (['/perevody', '/relocation', '/banki', '/biznes'].includes(pathname)) return sendHtml(res, 200, renderServiceGuidePage(rdb, pathname.slice(1)), isHead);
    if (pathname === '/cheklist') return sendHtml(res, 200, renderChecklistPage(rdb), isHead);
    if (pathname === '/podbor') return sendHtml(res, 200, renderPodborPage(rdb), isHead);
    if (pathname === '/sravnenie') return sendHtml(res, 200, renderComparePage(rdb), isHead);

    const m = pathname.match(/^\/programma\/([a-z0-9-]+)$/);
    if (m) {
      const p = rdb.bySlug.get(m[1]);
      if (p) return sendHtml(res, 200, renderProgram(rdb, p, layoutVariant), isHead, layoutHeaders);
    }

    return sendHtml(res, 404, renderNotFound(rdb), isHead);
  } catch (err) {
    console.error('[error]', err);
    return send(res, 500, '<h1>500 — внутренняя ошибка</h1>', { 'Content-Type': 'text/html; charset=utf-8' }, isHead);
  }
});

function lanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach((k) => {
    (nets[k] || []).forEach((n) => {
      if (n.family === 'IPv4' && !n.internal) urls.push('http://' + n.address + ':' + port + '/');
    });
  });
  return urls;
}

function listen(port, attempt) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attempt < 10) {
      listen(port + 1, attempt + 1);
    } else {
      console.error('Не удалось запустить сервер:', err.message);
      process.exit(1);
    }
  });
  server.listen(port, HOST, () => {
    const local = HOST === '0.0.0.0' || HOST === '127.0.0.1' ? 'localhost' : HOST;
    console.log('Knodin · каталог компаний и программ запущен');
    console.log('  Локально:  http://' + local + ':' + port + '/');
    if (HOST === '0.0.0.0') {
      lanUrls(port).forEach((u) => console.log('  В сети:    ' + u));
    }
    console.log('  Базовый URL для SEO/canonical: ' + (process.env.SITE_URL || 'авто по заголовку Host (задайте SITE_URL=https://ваш-домен.ru для прода)'));
    console.log('Программ: ' + db.programs.length + ' · компаний: ' + db.providers.length + ' · нажмите Ctrl+C для остановки');
  });
}

listen(PORT, 0);
