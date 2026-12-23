'use strict';

const { esc, fmtMoney, icon } = require('./ui');

const VARIANTS = ['table', 'bento', 'split'];

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = n % 10;
  if (a >= 11 && a <= 14) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

function stars(n) {
  let s = '';
  for (let i = 1; i <= 5; i++) s += '<span class="st' + (i <= n ? ' on' : '') + '">' + icon('star') + '</span>';
  return '<span class="stars" aria-hidden="true">' + s + '</span>';
}

function logoImg(c, cls) {
  const initial = esc(c.name.trim().charAt(0).toUpperCase());
  return '<span class="co-logo ' + (cls || '') + '"><span class="co-logo-fallback" aria-hidden="true">' + initial + '</span>' +
    (c.logo ? '<img src="' + esc(c.logo) + '" alt="' + esc(c.name) + '" loading="lazy" onerror="this.style.display=\'none\'">' : '') + '</span>';
}

function dataAttrs(c) {
  const searchName = (c.name + ' ' + c.tags.join(' ') + ' ' + c.countryNames.join(' ')).toLowerCase();
  return 'data-slug="' + c.slug + '" data-cats="' + c.cats.join(',') + '"' +
    ' data-rank="' + c.rank + '" data-rating="' + c.rating + '" data-reviews="' + c.reviews + '"' +
    ' data-price="' + (c.priceUsd > 0 ? c.priceUsd : 100000000) + '" data-term="' + (c.termDays || 9999) + '" data-countries="' + c.countryCount + '"' +
    ' data-name="' + esc(searchName) + '" data-country-names="' + esc(c.countryNames.join('|').toLowerCase()) + '"';
}

function countrySelect(db, list) {
  const present = new Set();
  list.forEach((c) => c.countryNames.forEach((n) => present.add(n)));
  const countries = db.providerCountries.filter((x) => present.has(x.name));
  return '<select data-co-country aria-label="Страна работы"><option value="">Все страны (' + present.size + ')</option>' +
    countries.map((x) => '<option value="' + esc(x.name.toLowerCase()) + '">' + esc(x.name) + '</option>').join('') + '</select>';
}

function sortSelect() {
  return '<select data-co-sort aria-label="Сортировка компаний">' +
    '<option value="rank">По месту в рейтинге</option>' +
    '<option value="rating">По оценке клиентов</option>' +
    '<option value="reviews">По числу отзывов</option>' +
    '<option value="price">Сначала недорогие</option>' +
    '<option value="term">Сначала быстрые</option>' +
    '<option value="countries">По числу стран</option>' +
    '</select>';
}

function catButtonsHtml(db, activeCat, labelAll) {
  const parts = ['<button type="button" class="is-active" data-co-cat="all"><span>' + esc(labelAll || 'Все направления') + '</span><small>' + db.providers.length + '</small></button>'];
  for (const [k, m] of Object.entries(db.content.categories)) {
    parts.push('<button type="button" data-co-cat="' + k + '"><span>' + esc(m.label) + '</span><small>' + db.providersByCategory[k].length + '</small></button>');
  }
  return parts.join('');
}

function emptyState() {
  return '<div class="empty" data-co-empty hidden>' + icon('search') + '<b>По вашему запросу компаний не найдено</b><p>Измените условия фильтра или сбросьте параметры поиска.</p></div>';
}

function extHost(c) {
  try { return new URL(c.siteUrl).hostname.replace(/^www\./, ''); } catch (e) { return 'официальный сайт'; }
}

// ================= 1. TABLE — скоринговый терминал =================
function tableBlock(db, list, o) {
  const id = o.id || 'companies';
  const rows = list.map((c) => {
    const revCount = (db.reviewsByProvider[c.slug] || []).length;
    const barW = Math.max(4, Math.round((c.rating || 0) * 20));
    const svc = c.services.slice(0, 2).map((s) => s.title).join(' · ') || c.tags.slice(0, 2).join(' · ');
    const scoreCell = c.rating > 0
      ? '<b>' + c.rating.toFixed(1) + '</b><div class="sc-bar"><i style="width:' + barW + '%"></i></div><a href="/kompanii/' + c.slug + '/#reviews">' + revCount + ' ' + plural(revCount, 'отзыв', 'отзыва', 'отзывов') + '</a>'
      : '<b class="sc-na">—</b><span class="sc-na-txt">без оценки</span>';
    return '<tr class="co-card sc-row" ' + dataAttrs(c) + '>' +
      '<td class="sc-rank"><span' + (c.rank <= 3 ? ' class="top"' : '') + '>' + String(c.rank).padStart(2, '0') + '</span></td>' +
      '<td class="sc-co"><div class="sc-co-in">' + logoImg(c, 'sc-logo') +
        '<div><a class="sc-name" href="/kompanii/' + c.slug + '/">' + esc(c.name) + '</a><div class="sc-subline">' + esc(svc) + '</div></div></div></td>' +
      '<td class="sc-score">' + scoreCell + '</td>' +
      '<td class="sc-price"><b>' + esc(c.priceLabel) + '</b><small>сопровождение</small></td>' +
      '<td class="sc-term">' + esc(c.termLabel || '—') + '</td>' +
      '<td class="sc-geo"><b>' + c.countryCount + ' ' + plural(c.countryCount, 'страна', 'страны', 'стран') + '</b><span title="' + esc(c.countryNames.slice(0, 40).join(', ')) + '">' + esc(c.countryNames.slice(0, 3).join(', ')) + (c.countryNames.length > 3 ? '…' : '') + '</span></td>' +
      '<td class="sc-go"><a class="sc-ext" href="' + esc(c.siteUrl) + '" target="_blank" rel="noopener nofollow" title="' + esc(c.contactLabel || 'Связаться') + '" aria-label="' + esc(c.contactLabel || 'Связаться') + '">' + icon('arrow-up-right') + '</a>' +
        '<a class="sc-open" href="/kompanii/' + c.slug + '/">Досье</a></td>' +
      '</tr>';
  }).join('');

  return '<section class="section sc-sec" id="' + id + '" aria-labelledby="' + id + '-h" data-co-root>' +
    '<div class="wrap">' +
    '<div class="sc-topline"><div><span class="sc-kicker">Сравнительная ведомость · декабрь 2026</span>' +
    '<h2 class="sc-h2" id="' + id + '-h">' + esc(o.title || 'Сводная таблица сервисов и условий') + '</h2></div>' +
    '<div class="sc-topmeta"><span data-co-count>Показано ' + list.length + ' из ' + list.length + '</span>' +
    '<button type="button" class="link-btn" data-co-reset hidden>Сбросить фильтры</button></div></div>' +
    '<div class="sc-layout">' +
    '<aside class="sc-side" aria-label="Параметры отбора">' +
    '<label class="sc-fld"><span>Строка поиска</span><input type="search" data-co-q placeholder="Компания, услуга, страна…" autocomplete="off"></label>' +
    (o.cat ? '' : '<div class="sc-fld"><span>Направление услуг</span><div class="sc-dirlist">' + catButtonsHtml(db) + '</div></div>') +
    '<label class="sc-fld"><span>Страна работы</span>' + countrySelect(db, list) + '</label>' +
    '<label class="sc-fld"><span>Сортировка строк</span>' + sortSelect() + '</label>' +
    '<div class="sc-side-note">' + icon('shield') + '<p>Порядок по умолчанию — позиция в открытом рейтинге. Все компании независимы от площадки.</p></div>' +
    '</aside>' +
    '<div class="sc-main">' +
    '<div class="sc-twrap"><table class="sc-table">' +
    '<thead><tr><th>Место</th><th>Компания и услуги</th><th>Оценка</th><th>Услуги от</th><th>Срок</th><th>География</th><th aria-label="Действия"></th></tr></thead>' +
    '<tbody data-co-list>' + rows + '</tbody>' +
    '</table></div>' +
    emptyState() +
    '<p class="sc-note">Стоимость и срок указаны «от» по данным компаний; инвестиция, госпошлины и переводы документов считаются отдельно. Полные условия и отзывы — в досье каждой компании.</p>' +
    '</div>' +
    '</div>' +
    (o.showAllLink ? '<p class="sc-all"><a class="btn btn-ghost btn-sm" href="/kompanii/">Открыть полный каталог исполнителей ' + icon('arrow') + '</a></p>' : '') +
    '</div></section>';
}

// ================= 2. BENTO — витрина и карточки =================
function bentoCard(db, c) {
  const revCount = (db.reviewsByProvider[c.slug] || []).length;
  const seg = ['vnzh', 'pmzh', 'grazhdanstvo', 'vizy'].map((k) => {
    const on = c.cats.indexOf(k) !== -1;
    return '<div class="bc-seg' + (on ? ' on' : '') + '"><i></i><span>' + esc(db.content.categories[k].label) + '</span></div>';
  }).join('');
  return '<article class="co-card b-card" ' + dataAttrs(c) + '>' +
    '<div class="bc-top"><div class="bc-brand">' + logoImg(c, 'bc-logo') + '<span class="bc-rank">№ ' + c.rank + '</span></div>' +
      (c.rating > 0 ? '<div class="bc-score"><b>' + icon('star') + c.rating.toFixed(1) + '</b><span>' + esc(c.ratingLabel || '') + '</span></div>' : '<div class="bc-score is-none"><span>Нет оценки</span></div>') +
    '</div>' +
    '<h3 class="bc-name"><a href="/kompanii/' + c.slug + '/">' + esc(c.name) + '</a></h3>' +
    '<p class="bc-tags">' + esc(c.tags.slice(0, 3).join(' · ') || c.services.slice(0, 2).map((s) => s.title).join(' · ')) + '</p>' +
    '<div class="bc-kpis"><div><span>Сопровождение</span><b>' + esc(c.priceLabel) + '</b></div><div><span>Оформление</span><b>' + esc(c.termLabel || '—') + '</b></div></div>' +
    '<div class="bc-cats" title="Направления работы компании">' + seg + '</div>' +
    '<div class="bc-geo"><span>География:</span> ' + esc(c.countryNames.slice(0, 3).join(', ')) + ' <em>+' + Math.max(0, c.countryNames.length - 3) + '</em></div>' +
    '<div class="bc-actions">' +
      '<a class="btn btn-primary" href="' + esc(c.siteUrl) + '" target="_blank" rel="noopener nofollow">' + esc(c.contactLabel || 'Перейти на сайт') + ' ' + icon('arrow-up-right') + '</a>' +
      '<a class="btn btn-ghost" href="/kompanii/' + c.slug + '/">Карточка' + (revCount ? ' · ' + revCount : '') + '</a>' +
    '</div>' +
    '</article>';
}

function bentoBlock(db, list, o) {
  const id = o.id || 'companies';
  return '<section class="section b-sec" id="' + id + '" aria-labelledby="' + id + '-h" data-co-root>' +
    '<div class="wrap">' +
    '<div class="b-sec-head"><div><span class="sc-kicker">Витрина исполнителей · ' + list.length + ' сервисов</span>' +
    '<h2 class="sc-h2" id="' + id + '-h">' + esc(o.title || 'Лидеры рейтинга и сетка предложений') + '</h2>' +
    '<p class="sec-sub">Первые три видимые карточки автоматически выходят в витрину — переключайте направление или сортировку, чтобы сравнить условия.</p></div>' +
    (o.showAllLink ? '<a class="btn btn-ghost btn-sm" href="/kompanii/">Все компании ' + icon('arrow') + '</a>' : '') + '</div>' +
    '<div class="b-filterbar">' +
    '<div class="b-tabs" role="group" aria-label="Направление услуг">' +
      (o.cat
        ? '<span class="b-fixed-cat">Направление: <b>' + esc(db.content.categories[o.cat].label) + '</b></span>'
        : '<button type="button" class="is-active" data-co-cat="all">Все услуги</button>' +
          Object.entries(db.content.categories).map(([k, m]) => '<button type="button" data-co-cat="' + k + '">' + esc(m.label) + '</button>').join('')) +
    '</div>' +
    '<div class="b-inputs">' +
      '<label class="fsearch b-q">' + icon('search') + '<input type="search" data-co-q placeholder="Поиск: страна, услуга или название…" aria-label="Поиск компаний" autocomplete="off"></label>' +
      countrySelect(db, list) +
      sortSelect() +
      '<span class="b-count" data-co-count>Показано ' + list.length + ' из ' + list.length + '</span>' +
      '<button type="button" class="link-btn" data-co-reset hidden>Сбросить</button>' +
    '</div>' +
    '</div>' +
    '<div class="bento-grid" data-co-list>' + list.map((c) => bentoCard(db, c)).join('') + '</div>' +
    emptyState() +
    '</div></section>';
}

// ================= 3. SPLIT — список + досье =================
function dossierPane(db, c, active) {
  const revs = db.reviewsByProvider[c.slug] || [];
  const avg = revs.length ? (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1) : null;
  const revHtml = revs.slice(0, 3).map((r) =>
    '<article class="sp-rev"><div class="sp-rev-h"><b>' + esc(r.author) + '</b>' + stars(r.rating) + '<time>' + esc(r.date) + '</time></div><p>' + esc(r.text) + '</p></article>'
  ).join('');
  const dirBadges = ['vnzh', 'pmzh', 'grazhdanstvo', 'vizy'].map((k) => {
    const on = c.cats.indexOf(k) !== -1;
    return '<span class="sp-dir' + (on ? ' on' : '') + '">' + (on ? '✓ ' : '— ') + esc(db.content.categories[k].label) + '</span>';
  }).join('');

  return '<div class="sp-pane" data-pane-slug="' + c.slug + '"' + (active ? '' : ' hidden') + '>' +
    '<div class="sp-d-head">' + logoImg(c, 'sp-d-logo') +
      '<div class="sp-d-title"><div class="sp-d-kicker">Досье № ' + String(c.rank).padStart(2, '0') + ' в общем рейтинге</div>' +
      '<h3><a href="/kompanii/' + c.slug + '/">' + esc(c.name) + '</a></h3>' +
      '<div class="sp-d-tags">' + esc(c.tags.slice(0, 4).join(' · ')) + '</div></div>' +
      (c.rating > 0 ? '<div class="sp-d-rate"><b>' + c.rating.toFixed(1) + '</b>' + stars(Math.round(avg || c.rating)) + '<a href="/kompanii/' + c.slug + '/#reviews">' + revs.length + ' ' + plural(revs.length, 'отзыв', 'отзыва', 'отзывов') + '</a></div>' : '') +
    '</div>' +
    '<div class="sp-dirs">' + dirBadges + '</div>' +
    '<div class="sp-kpis">' +
      '<div><span>Услуги от</span><b>' + esc(c.priceLabel) + '</b></div>' +
      '<div><span>Срок от</span><b>' + esc(c.termLabel || '—') + '</b></div>' +
      '<div><span>География</span><b>' + c.countryCount + ' ' + plural(c.countryCount, 'страна', 'страны', 'стран') + '</b></div>' +
      '<div><span>Услуг в профиле</span><b>' + c.services.length + '</b></div>' +
    '</div>' +
    '<div class="sp-sec"><h4>Что делает компания</h4><ul class="sp-srv">' +
      c.services.slice(0, 8).map((s) => '<li>' + icon('check') + '<span>' + esc(s.title) + '</span></li>').join('') + '</ul>' +
      (c.services.length > 8 ? '<a class="link-btn" href="/kompanii/' + c.slug + '/#services">Все ' + c.services.length + ' услуг в профиле →</a>' : '') +
    '</div>' +
    '<div class="sp-sec"><h4>Страны работы</h4><div class="sp-countries">' +
      c.countryNames.slice(0, 14).map((n) => '<span>' + esc(n) + '</span>').join('') +
      (c.countryNames.length > 14 ? '<a href="/kompanii/' + c.slug + '/#countries">ещё ' + (c.countryNames.length - 14) + ' →</a>' : '') +
    '</div></div>' +
    (revHtml
      ? '<div class="sp-sec"><div class="sp-rev-title"><h4>Последние отзывы клиентов</h4><span class="demo-pill">Демо-контент прототипа</span></div>' + revHtml + '</div>'
      : '') +
    '<div class="sp-d-foot">' +
      '<a class="btn btn-primary" href="' + esc(c.siteUrl) + '" target="_blank" rel="noopener nofollow">' + esc(c.contactLabel || 'Перейти на сайт') + ' ' + icon('arrow-up-right') + '</a>' +
      '<a class="btn btn-ghost" href="/kompanii/' + c.slug + '/">Полное досье и все ' + revs.length + ' отзывов</a>' +
    '</div>' +
    '</div>';
}

function splitBlock(db, list, o) {
  const id = o.id || 'companies';
  const items = list.map((c, i) =>
    '<div class="co-card sp-item' + (i === 0 ? ' is-selected' : '') + '" role="button" tabindex="0" aria-selected="' + (i === 0 ? 'true' : 'false') + '" data-pane-target="' + c.slug + '" ' + dataAttrs(c) + '>' +
    '<span class="sp-rk">' + c.rank + '</span>' + logoImg(c, 'sp-lg') +
    '<div class="sp-it-main"><span class="sp-it-name">' + esc(c.name) + '</span><small>' + esc(c.priceLabel) + ' · ' + esc(c.termLabel || '') + '</small></div>' +
    (c.rating > 0 ? '<span class="sp-it-score">' + icon('star') + c.rating.toFixed(1) + '</span>' : '') +
    '</div>'
  ).join('');

  return '<section class="section sp-sec" id="' + id + '" aria-labelledby="' + id + '-h" data-co-root data-split-root>' +
    '<div class="wrap">' +
    '<div class="sp-sec-bar"><div><span class="sc-kicker">Режим живого сравнения</span>' +
    '<h2 class="sc-h2" id="' + id + '-h">Выберите исполнителя слева — досье откроется справа</h2></div>' +
    '<div class="sp-bar-ctrl">' + sortSelect() + '<span data-co-count>Показано ' + list.length + ' из ' + list.length + '</span>' +
    '<button type="button" class="link-btn" data-co-reset hidden>Сбросить</button></div></div>' +
    '<div class="sp-shell">' +
    '<div class="sp-left">' +
    '<div class="sp-left-filters">' +
      '<label class="fsearch sp-q">' + icon('search') + '<input type="search" data-co-q placeholder="Найти в списке…" aria-label="Поиск компаний" autocomplete="off"></label>' +
      '<div class="sp-frow">' + countrySelect(db, list) + '</div>' +
      (o.cat ? '' : '<div class="sp-cats">' +
        '<button type="button" class="is-active" data-co-cat="all">Все</button>' +
        Object.entries(db.content.categories).map(([k, m]) => '<button type="button" data-co-cat="' + k + '">' + esc(m.label) + '</button>').join('') + '</div>') +
    '</div>' +
    '<div class="sp-list" data-co-list>' + items + '</div>' +
    '</div>' +
    '<div class="sp-right">' + list.map((c, i) => dossierPane(db, c, i === 0)).join('') +
      '<div class="empty" data-co-empty hidden>' + icon('search') + '<b>Ничего не подходит под фильтр</b><p>Измените запрос, чтобы увидеть досье.</p></div>' +
    '</div>' +
    '</div>' +
    '</div></section>';
}

function renderRatingBlock(db, o) {
  const variant = VARIANTS.indexOf(o.variant) !== -1 ? o.variant : 'table';
  const list = o.cat ? db.providersByCategory[o.cat] : db.providers;
  if (variant === 'bento') return bentoBlock(db, list, o);
  if (variant === 'split') return splitBlock(db, list, o);
  return tableBlock(db, list, o);
}

// ================= HERO =================
function heroView(db, variant, minByCat) {
  const c = db.content;
  const cats = Object.entries(c.categories);
  if (variant === 'bento') {
    const routes = cats.map(([k, meta], i) =>
      '<a class="hx-route" href="/' + k + '/"><span class="hx-route-n">0' + (i + 1) + '</span>' +
      '<span class="hx-route-b"><b>' + esc(meta.label) + '</b><small>' + db.providersByCategory[k].length + ' компаний · от ' + fmtMoney(minByCat[k]) + '</small></span>' +
      icon('arrow', 'hx-route-arr') + '</a>'
    ).join('');
    return '<section class="hero-x hx-bento"><div class="wrap hx-bento-in">' +
      '<div class="hx-b-left">' +
      '<span class="hx-kicker">Независимая витрина сервисов · 19 участников</span>' +
      '<h1>ВНЖ, ПМЖ и вторые паспорта: условия сервисов в одном окне</h1>' +
      '<p class="lead">Отобрали 19 компаний и сравнили их по стоимости сопровождения, срокам, услугам и реальным отзывам клиентов. Листайте витрину, открывайте досье и считайте бюджет до разговора с менеджерами.</p>' +
      '<form class="hero-search hx-search" id="hero-search" action="#companies" role="search">' +
      icon('search') + '<input type="search" id="hero-q" placeholder="Например: Турция, покупка недвижимости, MaFirma…" aria-label="Поиск по рейтингу">' +
      '<button type="submit" class="btn btn-primary">Показать</button></form>' +
      '</div>' +
      '<div class="hx-routes" aria-label="Маршруты по направлениям">' + routes +
      '<a class="hx-route hx-route-all" href="/kompanii/"><span class="hx-route-n">→</span><span class="hx-route-b"><b>Весь каталог компаний</b><small>Список, цены и официальные контакты</small></span>' + icon('arrow', 'hx-route-arr') + '</a></div>' +
      '</div></section>';
  }
  if (variant === 'split') {
    return '<section class="hero-x hx-split"><div class="wrap hx-split-in">' +
      '<div><span class="hx-kicker">Рабочий стол сравнения · 19 досье</span>' +
      '<h1>Исполнители по ВНЖ, ПМЖ, гражданству и визам — досье без лишних переходов</h1></div>' +
      '<div class="hx-split-right"><p class="lead">Кликните по компании в списке: условия, услуги, страны и три последних отзыва сразу появятся в панели справа.</p>' +
      '<div class="hero-quick"><a href="/vnzh/">ВНЖ</a><a href="/pmzh/">ПМЖ</a><a href="/grazhdanstvo/">Гражданство</a><a href="/vizy/">Визы</a><a href="/kalkulyatory/">Калькуляторы</a></div></div>' +
      '</div></section>';
  }
  // table (default)
  const minAll = fmtMoney(Math.min.apply(null, cats.map(([k]) => minByCat[k] || 100000)));
  const rows = cats.map(([k, meta]) =>
    '<div class="hx-stat-row"><span>' + esc(meta.label) + '</span><b>' + db.providersByCategory[k].length + ' сервисов</b><small>от ' + fmtMoney(minByCat[k]) + '</small></div>'
  ).join('');
  return '<section class="hero-x hx-table"><div class="wrap hx-table-in">' +
    '<div class="hx-t-copy">' +
    '<span class="hx-kicker">Мониторинг иммиграционных сервисов · декабрь 2026</span>' +
    '<h1>Кто оформляет ВНЖ, ПМЖ и гражданство: сводная ведомость 19 компаний</h1>' +
    '<p class="lead">Никаких рекламных вывесок — только сопоставимые параметры: цена услуг, срок оформления, страны работы и оценки клиентов.</p>' +
    '<form class="hero-search hx-search" id="hero-search" action="#companies" role="search">' +
    icon('search') + '<input type="search" id="hero-q" placeholder="Найти в ведомости: Вануату, ОАЭ, удалённо…" aria-label="Поиск по ведомости">' +
    '<button type="submit" class="btn btn-primary">Отфильтровать</button></form>' +
    '</div>' +
    '<div class="hx-t-panel" aria-label="Сводные показатели"><div class="hx-t-panel-h"><span>Параметры рынка</span><b>вход от ' + minAll + '</b></div>' +
    rows + '<div class="hx-t-foot">' + db.programs.length + ' иммиграционных программ и 4 калькулятора бюджета</div></div>' +
    '</div></section>';
}

function viewSwitcherBar(currentPath, variant) {
  const base = currentPath && currentPath !== '/' ? currentPath.replace(/\/+$/, '') + '/' : '/';
  const items = [
    ['exnode', 'Светлый', 'Светлый авторский рейтинг с отзывами клиентов'],
    ['table', 'Таблица', 'Сводная таблица с боковыми фильтрами'],
    ['bento', 'Витрина', 'Крупные карточки и витрина лидеров'],
    ['split', 'Досье', 'Список компаний и досье рядом'],
  ];
  return '<div class="viewbar"><div class="wrap viewbar-in">' +
    '<span class="viewbar-lbl">Компоновка рейтинга:</span>' +
    '<div class="viewbar-btns" role="group" aria-label="Выбор компоновки рейтинга">' +
    items.map(([key, label, hint]) =>
      '<a href="' + esc(base) + '?v=' + key + '" class="viewbar-btn' + (key === variant ? ' is-active' : '') + '"' +
      (key === variant ? ' aria-current="true"' : '') + ' title="' + esc(hint) + '" data-layout-link="' + key + '">' + esc(label) + '</a>'
    ).join('') +
    '</div><span class="viewbar-hint">' + esc((items.find((x) => x[0] === variant) || items[0])[2]) + '</span>' +
    '</div></div>';
}

module.exports = { VARIANTS, renderRatingBlock, heroView, viewSwitcherBar };
