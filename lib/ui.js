'use strict';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtMoney(n) {
  return '$' + Math.round(n).toLocaleString('ru-RU');
}

function fmtYears(y) {
  if (y === null || y === undefined) return '—';
  if (y === 0) return 'сразу';
  const abs = y % 100;
  const last = y % 10;
  let word = 'лет';
  if (abs < 11 || abs > 14) {
    if (last === 1) word = 'год';
    else if (last >= 2 && last <= 4) word = 'года';
  }
  return y + ' ' + word;
}

const ICONS = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-up-right': '<path d="M7 17L17 7M8 7h9v9"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h.01M8 15h2M12 15h2M16 15h.01M8 18h2M12 18h2"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  wallet: '<path d="M3 7a2 2 0 012-2h12a2 2 0 012 2v1h-6a3 3 0 000 6h6v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/><path d="M15 11h6v4h-6a2 2 0 010-4z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.5-3.2 2.8-5 6-5s5.5 1.8 6 5"/><path d="M16 5.5a3 3 0 010 5.8M18.5 14.5c1.6.7 2.7 2.2 3 4.5"/>',
  pin: '<path d="M12 21s-7-5.3-7-11a7 7 0 1114 0c0 5.7-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8L12 3z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  scale: '<path d="M12 4v16M5 20h14M7 4h10"/><path d="M7 4l-3 7a3.5 3.5 0 006 0L7 4zM17 4l-3 7a3.5 3.5 0 006 0l-3-7z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4z"/><path d="M5 17a3 3 0 013-3h11"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
};

function icon(name, cls) {
  return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

function jsonLdScript(obj) {
  // защита от закрывающего тега внутри JSON
  const json = JSON.stringify(obj).replace(/</g, '\\u003c');
  return '<script type="application/ld+json">' + json + '</script>';
}

function brandMark() {
  return '<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#215eea"/><path d="M14 11v18M14.5 20.2l9-9.2M17.5 17l8.5 12" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function layout(db, opts) {
  const { content } = db;
  const site = content.site;
  const base = site.url.replace(/\/+$/, '');
  const path = opts.path || '/';
  const canonical = base + path;
  const title = opts.title || site.tagline;
  const desc = opts.description || '';
  const robots = opts.robots || 'index, follow';
  const ld = (opts.jsonld || []).map(jsonLdScript).join('\n');
  const dataScript = opts.data
    ? '<script>window.__DATA__=' + JSON.stringify(opts.data).replace(/</g, '\\u003c') + ';</script>'
    : '';
  const bodyClass = opts.bodyClass || '';
  const layoutVariant = opts.layoutVariant || 'table';
  const isEx = layoutVariant === 'exnode';
  if (isEx) {
    const ex = require('./exnode-page');
    return '<!DOCTYPE html>\n<html lang="ru" data-theme="light" data-layout="exnode">\n<head>\n' +
      '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + esc(title) + '</title>\n' +
      '<meta name="description" content="' + esc(desc) + '">\n' +
      '<meta name="robots" content="' + esc(robots) + '">\n' +
      '<link rel="canonical" href="' + esc(canonical) + '">\n' +
      '<meta property="og:type" content="website">\n' +
      '<meta property="og:site_name" content="' + esc(site.name) + '">\n' +
      '<meta property="og:locale" content="ru_RU">\n' +
      '<meta property="og:title" content="' + esc(title) + '">\n' +
      '<meta property="og:description" content="' + esc(desc) + '">\n' +
      '<meta property="og:url" content="' + esc(canonical) + '">\n' +
      '<meta name="theme-color" content="#ffffff">\n' +
      '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">\n' +
      '<link rel="stylesheet" href="/assets/fonts/onest.css">\n' +
      '<link rel="stylesheet" href="/assets/style.css?v=5">\n' +
      '<link rel="stylesheet" href="/assets/exnode.css?v=11">\n' +
      '<link rel="stylesheet" href="/assets/xk.css?v=1">\n' +
      ld + '\n' +
      '<script>window.__SITE__=' + JSON.stringify({ url: base, name: site.name }) + ';</script>\n' +
      dataScript + '\n' +
      '<script defer src="/assets/app.js?v=15"></script>\n' +
      '</head>\n<body class="' + esc(opts.bodyClass || 'ex-body') + '">\n' +
      '<a class="skip" href="#content">Перейти к содержанию</a>\n' +
      ex.exHeader(path) + '\n' +
      '<main id="content">\n' + (opts.html || '') + '\n</main>\n' +
      ex.exFooter(db, path) + '\n' +
      '<div class="toasts" id="toasts" aria-live="polite"></div>\n' +
      '</body>\n</html>\n';
  }
  const viewBar = opts.viewBar ? require('./rating-views').viewSwitcherBar(path, layoutVariant) : '';
  const nav = [
    ['/kompanii/', 'Компании'],
    ['/vnzh/', 'ВНЖ'],
    ['/pmzh/', 'ПМЖ'],
    ['/grazhdanstvo/', 'Гражданство'],
    ['/vizy/', 'Визы'],
    ['/kalkulyatory/', 'Калькуляторы'],
    ['/metodika/', 'Методика'],
  ];
  const active = (href) => (path === href || (href !== '/' && path.startsWith(href)) ? ' class="is-active" aria-current="page"' : '');
  const navHtml = nav.map(([href, label]) => '<a href="' + href + '"' + active(href) + '>' + label + '</a>').join('');

  return '<!DOCTYPE html>\n<html lang="ru" data-theme="dark" data-layout="' + esc(layoutVariant) + '">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n' +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<meta name="robots" content="' + esc(robots) + '">\n' +
    '<link rel="canonical" href="' + esc(canonical) + '">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:site_name" content="' + esc(site.name + ' — ' + site.product) + '">\n' +
    '<meta property="og:locale" content="ru_RU">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n' +
    '<meta property="og:description" content="' + esc(desc) + '">\n' +
    '<meta property="og:url" content="' + esc(canonical) + '">\n' +
    '<meta name="twitter:card" content="summary">\n' +
    '<meta name="theme-color" content="#0b0d14">\n' +
    '<script>try{var t=localStorage.getItem("portal-theme")||"dark";document.documentElement.dataset.theme=t}catch(e){}</script>\n' +
    '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">\n' +
    '<link rel="preload" href="/assets/style.css?v=5" as="style">\n' +
    '<link rel="stylesheet" href="/assets/style.css?v=5">\n' +
    '<link rel="stylesheet" href="/assets/views.css?v=5">\n' +
    ld + '\n' +
    '<script>window.__SITE__=' + JSON.stringify({ url: base, name: site.name }) + ';</script>\n' +
    dataScript + '\n' +
    '<script defer src="/assets/app.js?v=12"></script>\n' +
    '</head>\n<body class="' + esc(bodyClass) + '">\n' +
    '<a class="skip" href="#content">Перейти к содержанию</a>\n' +
    '<header class="hdr" id="top">\n<div class="wrap hdr-in">\n' +
    '<a class="logo" href="/" aria-label="' + esc(site.name) + ' — на главную">' + brandMark() +
    '<span class="logo-text"><b>' + esc(site.name) + '</b><small>' + esc(site.product) + '</small></span></a>\n' +
    '<nav class="nav" id="nav" aria-label="Основная навигация">' + navHtml + '</nav>\n' +
    '<div class="hdr-actions">\n' +
    '<button class="icon-btn" id="theme-btn" type="button" aria-label="Переключить тему" title="Светлая / тёмная тема"><span class="ic-sun">' + icon('sun') + '</span><span class="ic-moon">' + icon('moon') + '</span></button>\n' +
    '<a class="btn btn-primary btn-sm hdr-cta" href="/#lead">Подобрать</a>\n' +
    '<button class="icon-btn burger" id="burger" type="button" aria-label="Меню" aria-expanded="false">' + icon('menu') + '</button>\n' +
    '</div>\n</div>\n</header>\n' +
    viewBar +
    '<main id="content">\n' + (opts.html || '') + '\n</main>\n' +
    footer(db) + '\n' +
    '<div class="toasts" id="toasts" aria-live="polite"></div>\n' +
    '</body>\n</html>\n';
}

function footer(db) {
  const { content, byCategory } = db;
  const site = content.site;
  const cats = Object.entries(content.categories)
    .map(([key, c]) => '<li><a href="/' + key + '/">' + esc(c.label) + ' — компании и программы</a></li>')
    .join('');
  const top = db.providers.slice(0, 5).map((c) => '<li><a href="/kompanii/' + c.slug + '/">' + esc(c.name) + '</a></li>').join('');
  return '<footer class="ftr">\n<div class="wrap">\n<div class="ftr-grid">\n' +
    '<div class="ftr-col ftr-brand"><div class="ftr-logo">' + brandMark() + '<b>' + esc(site.name) + '</b></div>' +
    '<p>Независимый каталог компаний по ВНЖ, ПМЖ, гражданству и визам и рейтинг иммиграционных программ. Не принадлежит ни одной из компаний списка.</p></div>\n' +
    '<div class="ftr-col"><h4>Направления</h4><ul>' + cats + '</ul></div>\n' +
    '<div class="ftr-col"><h4>Компании в рейтинге</h4><ul>' + top + '<li><a href="/kompanii/">Все компании →</a></li></ul></div>\n' +
    '<div class="ftr-col"><h4>Сервисы</h4><ul>' +
    '<li><a href="/kompanii/">Рейтинг компаний</a></li>' +
    '<li><a href="/#catalog">Каталог программ</a></li>' +
    '<li><a href="/kalkulyatory/">Калькуляторы</a></li>' +
    '<li><a href="/metodika/">Методика рейтинга</a></li>' +
    '<li><a href="/#lead">Оставить заявку</a></li>' +
    '</ul></div>\n</div>\n' +
    '<div class="ftr-legal"><p>' + esc(content.disclaimer) + '</p>' +
    '<p class="ftr-copy">© 2026 ' + esc(site.name) + ' · ' + esc(site.product) + ' · Рейтинг обновлён в декабре 2026</p></div>\n' +
    '</div>\n</footer>';
}

module.exports = { esc, fmtMoney, fmtYears, icon, jsonLdScript, brandMark, layout, footer };
