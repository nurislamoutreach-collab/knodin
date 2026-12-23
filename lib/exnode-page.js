'use strict';

const fs = require('fs');
const path = require('path');
const { esc, layout } = require('./ui');
const { clientData, breadcrumbLd, faqLd, orgLd, absUrl } = require('./pages');

const ASSETS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'ex-assets.json'), 'utf8'));

const TABS = [
  ['vnzh', 'ВНЖ'],
  ['pmzh', 'ПМЖ'],
  ['grazhdanstvo', 'Гражданство'],
  ['vizy', 'Визы'],
];

const CAT_HINTS = {
  vnzh: 'Показаны компании с услугой «Получение ВНЖ». Сначала — лучшее сочетание цены, срока и оценки клиентов для ВНЖ.',
  pmzh: 'Только компании с отдельной услугой «Получение ПМЖ» — их меньше, чем по ВНЖ. Сначала — юридическая практика, география и реалистичный срок.',
  grazhdanstvo: 'Только компании с услугой оформления гражданства. Сначала — сильные юридические и налоговые команды и инвестиционные программы.',
  vizy: 'Только компании с отдельной визовой услугой — большинство сервисов из рейтинга визы не оформляют. Сначала — быстрые и доступные по цене.',
};

const CAT_TAG_SHORT = { vnzh: 'ВНЖ', pmzh: 'ПМЖ', grazhdanstvo: 'Гражданство', vizy: 'Визы' };

function starsFracHtml(rating) {
  const val = Math.max(0, Math.min(5, Number(rating) || 0));
  const pct = ((val / 5) * 100).toFixed(1);
  const star = '<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.47 5 5.53.8-4 3.9.94 5.5L10 14.42 5.06 17l.94-5.5-4-3.9 5.53-.8z"/></svg>';
  return '<span class="ex-stars-r" role="img" aria-label="Оценка ' + val.toFixed(1) + ' из 5">' +
    '<span class="ex-stars-r-base">' + star.repeat(5) + '</span>' +
    '<span class="ex-stars-r-fill" style="width:' + pct + '%"><span class="ex-stars-r-in">' + star.repeat(5) + '</span></span>' +
    '</span>';
}

function renderSvcRowHtml(co, cat) {
  const map = co.svcmap || {};
  const titles = (map[cat] || map.vnzh || co.services.map((s) => s.title)).slice(0, 3);
  const chips = titles.map((title, i) => {
    const src = svcIconSrc(title);
    return '<button type="button" class="rc-svc-chip' + (i === 0 ? ' is-cat-match' : '') + '" data-ex-list="services" data-slug="' + co.slug + '" title="' + esc(title) + '">' +
      (src ? '<img src="' + esc(src) + '" alt="" width="18" height="18" loading="lazy">' : '') +
      '<span>' + esc(title) + '</span></button>';
  }).join('');
  const total = (co.services || []).length;
  const left = total - titles.length;
  const more = left > 0
    ? '<button type="button" class="rc-more-chip" data-ex-list="services" data-slug="' + co.slug + '">+' + left + ' ' + plural(left, 'услуга', 'услуги', 'услуг') + '</button>'
    : '';
  return chips + more;
}

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = n % 10;
  if (a >= 11 && a <= 14) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

function svcIconSrc(title) { return ASSETS.services[title] || ''; }
function flagSrc(c) { return ASSETS.flags[c.name] || '/assets/flags/' + String(c.code || '').toLowerCase() + '.svg'; }

function starsHtml(n, cls) {
  let s = '';
  for (let i = 1; i <= 5; i++) {
    s += '<svg class="' + (i <= n ? 'is-on' : '') + '" width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.47 5 5.53.8-4 3.9.94 5.5L10 14.42 5.06 17l.94-5.5-4-3.9 5.53-.8z"/></svg>';
  }
  return '<span class="ex-stars ' + (cls || '') + '" aria-label="' + n + ' из 5">' + s + '</span>';
}

function brandHtml() {
  return '<svg class="ex-brand-mark" width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">' +
    '<rect width="36" height="36" rx="9" fill="#215eea"/>' +
    '<path d="M12.5 10v16M13 18.2l8-8.2M15.6 15.5l7.9 10.5" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
}

function exHeader(pathname) {
  const top = [
    ['/vnzh/', 'ВНЖ'],
    ['/pmzh/', 'ПМЖ'],
    ['/grazhdanstvo/', 'Гражданство'],
    ['/vizy/', 'Визы'],
    ['/kompanii/', 'Компании'],
    ['/strany/', 'Страны'],
  ];
  const refLinks = [
    ['/akademiya/', 'Академия — гайды'],
    ['/voprosy/', 'Вопросы и ответы'],
    ['/cheklist/', 'Чек-лист документов'],
    ['/metodika/', 'Методика рейтинга'],
  ];
  const svcLinks = [
    ['/podbor/', 'Мастер подбора программ'],
    ['/sravnenie/', 'Сравнение компаний'],
    ['/kalkulyatory/', 'Калькуляторы стоимости'],
    ['/perevody/', 'Переводы и апостиль'],
    ['/relocation/', 'Релокация и переезд'],
    ['/banki/', 'Счета в иностранных банках'],
    ['/biznes/', 'Открытие компаний за рубежом'],
  ];
  const isOn = (list) => list.some(([h]) => pathname === h || (h.length > 2 && pathname.indexOf(h) === 0));
  const navHtml = top.map(([href, label]) =>
    '<a href="' + href + '"' + (pathname === href ? ' class="is-current" aria-current="page"' : '') + '>' + label + '</a>'
  ).join('');
  const dropHtml = (id, label, items) =>
    '<div class="ex-nav-group">' +
    '<button type="button" class="ex-nav-trigger' + (isOn(items) ? ' is-current' : '') + '" aria-expanded="false" aria-controls="' + id + '">' + label + '<span class="ex-nav-caret" aria-hidden="true">▾</span></button>' +
    '<div class="ex-nav-drop" id="' + id + '">' + items.map(([h, l]) => '<a href="' + h + '"' + (pathname === h ? ' class="is-current"' : '') + '>' + l + '</a>').join('') + '</div></div>';
  const deskNav = navHtml + dropHtml('ex-drop-ref', 'Справочник', refLinks) + dropHtml('ex-drop-svc', 'Сервисы', svcLinks);
  const mobLinks = [...top, ...refLinks, ...svcLinks];
  const mobNav = mobLinks.map(([href, label]) =>
    '<a href="' + href + '"' + (pathname === href ? ' class="is-current"' : '') + '>' + label + '</a>'
  ).join('');
  const homeSec = hasHomeSections(pathname);
  const leadHref = homeSec ? '#ex-lead' : '/#ex-lead';
  return '<header class="ex-hdr" id="top">' +
    '<div class="ex-hdr-in">' +
    '<a class="ex-brand" href="/" aria-label="Knodin — на главную">' + brandHtml() +
    '<span class="ex-brand-txt"><b>Knodin</b><small>независимый рейтинг</small></span></a>' +
    '<nav class="ex-nav" aria-label="Основная навигация">' + deskNav + '</nav>' +
    '<div class="ex-hdr-act">' +
    '<a class="ex-btn ex-btn-hdr" href="' + leadHref + '">Подобрать компанию</a>' +
    '<button class="ex-burger" id="ex-burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="ex-mmenu">' +
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
    '</div></div>' +
    '<div class="ex-mmenu" id="ex-mmenu" hidden>' + mobNav + '<a href="' + leadHref + '" class="ex-mmenu-cta">Подобрать компанию</a></div>' +
    '</header>';
}
function hasHomeSections(pathname) {
  return pathname === '/' || ['/vnzh/', '/pmzh/', '/grazhdanstvo/', '/vizy/', '/kompanii/'].indexOf(pathname) !== -1;
}

function exFooter(db, pathname) {
  const cats = TABS.map(([k, l]) => '<li><a href="/' + k + '/">' + l + ' — рейтинг компаний</a></li>').join('');
  const top = db.providers.filter((c) => c.slug !== 'mafirma').slice(0, 6).map((c) => '<li><a href="/kompanii/' + c.slug + '/">' + esc(c.name) + '</a></li>').join('');
  const leadHref = hasHomeSections(pathname) ? '#ex-lead' : '/#ex-lead';
  return '<footer class="ex-ftr"><div class="ex-wrap">' +
    '<div class="ex-ftr-top">' +
    '<div class="ex-ftr-about">' +
    '<a class="ex-brand ex-brand-ftr" href="/">' + brandHtml() + '<span class="ex-brand-txt"><b>Knodin</b><small>независимый рейтинг</small></span></a>' +
    '<p>Независимый каталог компаний по оформлению ВНЖ, ПМЖ и гражданства и иммиграционных программ. Не принадлежит ни одной из компаний списка — все сервисы представлены на равных условиях.</p>' +
    '<div class="ex-ftr-badges"><span>' + db.providers.length + ' профилей</span><span>' + Object.keys(db.reviewsByProvider).reduce((sum, k) => sum + db.reviewsByProvider[k].length, 0) + ' отзывов клиентов</span><span>' + db.programs.length + ' программ</span></div>' +
    '</div>' +
    '<div class="ex-ftr-col"><h4>Направления</h4><ul>' + cats + '</ul></div>' +
    '<div class="ex-ftr-col"><h4>Компании в рейтинге</h4><ul>' + top + '<li><a class="ex-ftr-all" href="/kompanii/">Все компании →</a></li></ul></div>' +
    '<div class="ex-ftr-col"><h4>Полезное</h4><ul>' +
    '<li><a href="/strany/">Страны и программы</a></li>' +
    '<li><a href="/akademiya/">Академия — гайды</a></li>' +
    '<li><a href="/voprosy/">Вопросы и ответы</a></li>' +
    '<li><a href="/cheklist/">Чек-лист документов</a></li>' +
    '<li><a href="/podbor/">Мастер подбора</a></li>' +
    '<li><a href="/sravnenie/">Сравнение компаний</a></li>' +
    '<li><a href="/perevody/">Переводы и апостиль</a></li>' +
    '<li><a href="/relocation/">Релокация</a></li>' +
    '<li><a href="/banki/">Счета в банках</a></li>' +
    '<li><a href="/biznes/">Зарубежные компании</a></li>' +
    '<li><a href="/kalkulyatory/">Калькуляторы стоимости</a></li>' +
    '<li><a href="/metodika/">Как считается рейтинг</a></li>' +
    '<li><a href="' + leadHref + '">Оставить заявку</a></li>' +
    '</ul></div></div>' +
    '<div class="ex-ftr-legal"><p>' + esc(db.content.disclaimer) + '</p>' +
    '<p>© 2026 Knodin · Обновлено в декабре 2026 · Информационный каталог, не юридическая услуга</p></div>' +
    '</div></footer>';
}

function leadFormHtml(source) {
  const opts = TABS.map(([, l]) => '<option value="' + l + '">' + l + '</option>').join('');
  return '<form class="lead-form js-lead-form ex-lead-form" novalidate>' +
    '<input type="hidden" name="_source" value="' + esc(source) + '">' +
    '<input type="hidden" name="_program" value="">' +
    '<div class="hp" aria-hidden="true"><label>Не заполняйте<input type="text" name="_hp" tabindex="-1" autocomplete="off"></label></div>' +
    '<div class="fgrid">' +
    '<label class="field"><span>Имя</span><input type="text" name="name" required maxlength="80" placeholder="Как к вам обращаться" autocomplete="name"></label>' +
    '<label class="field"><span>Telegram, телефон или email</span><input type="text" name="contact" required maxlength="120" placeholder="@username или +7…"></label>' +
    '<label class="field"><span>Цель</span><select name="service"><option value="ВНЖ">ВНЖ — вид на жительство</option>' + opts.replace('<option value="ВНЖ">ВНЖ</option>', '') + '<option value="Консультация">Нужна консультация</option></select></label>' +
    '<label class="field"><span>Страна или бюджет <small>(необязательно)</small></span><input type="text" name="comment" maxlength="300" placeholder="Например: Португалия, до 300 000 €"></label>' +
    '</div>' +
    '<button type="submit" class="ex-btn ex-btn-submit">Получить бесплатную консультацию</button>' +
    '<p class="form-note">Без спама и передачи номера третьим лицам. Нажимая кнопку, вы соглашаетесь на обработку персональных данных.</p>' +
    '</form>';
}

function contactModalHtml(sourcePath) {
  return '<div class="ex-modal" id="ex-contact-modal" hidden>' +
    '<div class="ex-modal-back" data-ex-close></div>' +
    '<div class="ex-modal-box ex-contact-box" role="dialog" aria-modal="true" aria-labelledby="ex-contact-title">' +
      '<div class="ex-modal-head"><h3 id="ex-contact-title">Связаться с компанией</h3><button type="button" class="ex-modal-x" data-ex-close aria-label="Закрыть">×</button></div>' +
      '<div class="ex-contact-co" id="ex-contact-co"></div>' +
      '<a class="ex-btn ex-btn-block ex-contact-ext" id="ex-contact-ext" target="_blank" rel="noopener nofollow"></a>' +
      '<div class="ex-contact-div"><span>или оставьте заявку на консультацию</span></div>' +
      '<form class="ex-cform" id="ex-contact-form">' +
        '<input type="hidden" name="_source" value="' + esc(sourcePath) + '">' +
        '<input type="hidden" name="_program" id="ex-contact-program" value="">' +
        '<div class="hp" aria-hidden="true"><label>Не заполняйте<input type="text" name="_hp" tabindex="-1" autocomplete="off"></label></div>' +
        '<label class="ex-cfield">Имя<input type="text" name="name" required maxlength="80" placeholder="Ваше имя"></label>' +
        '<label class="ex-cfield">Telegram, телефон или email<input type="text" name="contact" required maxlength="120" placeholder="@username или +7…"></label>' +
        '<button type="submit" class="ex-btn ex-btn-block">Отправить заявку</button>' +
        '<p class="ex-cform-msg" aria-live="polite"></p>' +
      '</form>' +
    '</div></div>';
}

function listModalHtml() {
  return '<div class="ex-modal" id="ex-list-modal" hidden>' +
    '<div class="ex-modal-back" data-ex-close></div>' +
    '<div class="ex-modal-box" role="dialog" aria-modal="true" aria-labelledby="ex-list-title">' +
      '<div class="ex-modal-head"><h3 id="ex-list-title"></h3><button type="button" class="ex-modal-x" data-ex-close aria-label="Закрыть">×</button></div>' +
      '<div class="ex-modal-list" id="ex-list-items"></div>' +
    '</div></div>';
}

function mobNavHtml(pathname) {
  const p = hasHomeSections(pathname) ? '' : '/';
  return '<nav class="ex-mobnav" aria-label="Мобильная навигация">' +
    '<a href="/"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg><span>Главная</span></a>' +
    '<a href="' + p + '#companies" class="' + (hasHomeSections(pathname) ? 'is-active ' : '') + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg><span>Рейтинг</span></a>' +
    '<a href="' + p + '#ex-calc"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Бюджет</span></a>' +
    '<a href="' + p + '#ex-lead"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c.5-4 3.5-6.5 8-6.5s7.5 2.5 8 6.5"/></svg><span>Заявка</span></a>' +
    '</nav>';
}

function renderExnode(db, opts) {
  const o = opts || {};
  const cat = o.cat || 'vnzh';
  const pathName = o.path || '/';
  const c = db.content;
  const meta = c.categories[cat] || c.categories.vnzh;
  const isMain = pathName === '/';

  const h1 = isMain
    ? 'Рейтинг компаний по оформлению ВНЖ, ПМЖ и гражданства'
    : (meta.h1Companies || meta.h1 || 'Рейтинг компаний по оформлению ВНЖ');
  const lead = isMain
    ? 'Здесь собраны 19 компаний по иммиграции: цены «от», сроки и разное число отзывов у каждой компании. Выберите, что вам нужно — вид на жительство, ПМЖ, гражданство или виза — и сравните подходящие сервисы.'
    : (meta.coLead || meta.lead || '');

  const present = new Set();
  db.providers.forEach((co) => co.countryNames.forEach((n) => present.add(n)));
  const countries = [...present].sort((a, b) => a.localeCompare(b, 'ru'));

  const catCounts = {};
  TABS.forEach(([k]) => { catCounts[k] = db.providers.filter((p) => p.cats.includes(k)).length; });
  const totalReviews = Object.values(db.reviewsByProvider || {}).reduce((s, arr) => s + (arr ? arr.length : 0), 0);
  const orderedProviders = db.providers.slice().sort((a, b) =>
    Number((b.catScores && b.catScores[cat]) || 0) - Number((a.catScores && a.catScores[cat]) || 0) || a.rank - b.rank
  );
  const top3 = orderedProviders.slice(0, 3);

  const cards = orderedProviders.map((co, idx) => {
    const revs = (db.reviewsByProvider && db.reviewsByProvider[co.slug]) || [];
    const rc = revs.length || co.reviews || 0;
    const rating = Number(co.rating || 0);
    const rCls = rating >= 4 ? 'ex-pos' : 'ex-neu';

    const rankCls = idx === 0 ? ' is-r1' : idx === 1 ? ' is-r2' : idx === 2 ? ' is-r3' : '';
    const searchHay = (co.name + ' ' + co.services.map((s) => s.title).join(' ') + ' ' + co.tags.join(' ') + ' ' + co.countryNames.join(' ') + ' ' + (co.tagline || '')).toLowerCase();

    const scores = co.catScores || {};
    const svcRowHtml = renderSvcRowHtml(co, cat);

    const tags = co.tags || [];
    const tagChips = tags.slice(0, 3).map((t) =>
      '<button type="button" class="rc-tag-chip" data-ex-list="tags" data-slug="' + co.slug + '">' + esc(t) + '</button>'
    ).join('') + (tags.length > 3 ? '<button type="button" class="rc-tag-chip is-more" data-ex-list="tags" data-slug="' + co.slug + '">+' + (tags.length - 3) + '</button>' : '');

    const cs = co.countries || [];
    const flagIcons = cs.slice(0, 4).map((ct) =>
      '<img class="rc-flag" src="' + esc(flagSrc(ct)) + '" alt="' + esc(ct.name) + '" title="' + esc(ct.name) + '" width="22" height="22" loading="lazy">'
    ).join('');
    const ctryBtn = '<button type="button" class="rc-ctry-btn" data-ex-list="countries" data-slug="' + co.slug + '" aria-label="Все страны компании">' +
      (cs.length > 4 ? '<span class="rc-flag-more">+' + (cs.length - 4) + '</span>' : '') +
      '<span class="rc-ctry-num">' + co.countryCount + ' ' + plural(co.countryCount, 'страна', 'страны', 'стран') + '</span></button>';

    const catTags = co.cats.map((k) => '<span class="rc-cat-tag' + (k === cat ? ' is-here' : '') + '" data-cat-tag="' + k + '">' + esc(CAT_TAG_SHORT[k] || k) + '</span>').join('');

    return '<li class="co-card ex-card rc-card' + (idx === 0 ? ' is-top' : '') + '" data-slug="' + co.slug + '" data-cats="' + co.cats.join(',') + '"' +
      ' data-rank="' + co.rank + '" data-rating="' + co.rating + '" data-reviews="' + rc + '"' +
      ' data-price="' + (co.priceUsd > 0 ? co.priceUsd : 100000000) + '" data-term="' + (co.termDays || 9999) + '" data-countries="' + cs.length + '"' +
      ' data-score-vnzh="' + (scores.vnzh || 0) + '" data-score-pmzh="' + (scores.pmzh || 0) + '" data-score-grazhdanstvo="' + (scores.grazhdanstvo || 0) + '" data-score-vizy="' + (scores.vizy || 0) + '"' +
      ' data-svcmap="' + esc(JSON.stringify(co.svcmap || {})) + '" data-svc-total="' + (co.services || []).length + '"' +
      ' data-name="' + esc(searchHay) + '" data-country-names="' + esc(co.countryNames.join('|').toLowerCase()) + '">' +
      '<div class="rc-col-main">' +
        '<div class="rc-id-row">' +
          '<span class="ex-rank rc-rank' + rankCls + '" data-rank-badge>' + (idx + 1) + '</span>' +
          '<img class="rc-logo" src="' + esc(co.logo) + '" alt="' + esc(co.name) + '" width="46" height="46" loading="lazy">' +
          '<div class="rc-titles">' +
            '<a class="rc-name" href="/kompanii/' + co.slug + '/">' + esc(co.name) + '</a>' +
            '<div class="rc-subline">' +
              '<span class="rc-cats-mini">' + catTags + '</span>' +
              '<span class="rc-sep">·</span>' +
              '<button type="button" class="rc-rev-link" data-ex-reviews="' + co.slug + '" aria-expanded="false" aria-controls="rvp-' + co.slug + '">Отзывы (' + rc + ')</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p class="rc-tagline">' + esc(co.tagline || '') + '</p>' +
        '<div class="rc-svc-row">' + svcRowHtml + '</div>' +
        '<div class="rc-tag-row">' + tagChips + '</div>' +
      '</div>' +
      '<div class="rc-col-meta">' +
        '<div class="rc-price-block">' +
          '<div class="rc-mrow"><span>Стоимость сопровождения</span><b>' + esc(co.priceLabel) + '</b></div>' +
          '<div class="rc-mrow"><span>Срок оформления</span><b>' + esc(co.termLabel) + '</b></div>' +
        '</div>' +
        '<div class="rc-countries-row">' + flagIcons + ctryBtn + '</div>' +
      '</div>' +
      '<div class="rc-col-side">' +
        '<button type="button" class="rc-score-btn" data-ex-reviews="' + co.slug + '" aria-expanded="false" aria-controls="rvp-' + co.slug + '" aria-label="Раскрыть отзывы о компании ' + esc(co.name) + ' под карточкой">' +
          '<span class="rc-score-pill ' + rCls + '">' + rating.toFixed(1) + '</span>' +
          '<span class="rc-score-info">' + starsFracHtml(rating) + '<b>Читать ' + rc + ' ' + plural(rc, 'отзыв', 'отзыва', 'отзывов') + '</b></span>' +
        '</button>' +
        '<div class="rc-actions">' +
          '<button type="button" class="ex-btn rc-btn-go" data-ex-contact="' + co.slug + '"' +
            ' data-co-name="' + esc(co.name) + '" data-co-logo="' + esc(co.logo) + '" data-co-url="' + esc(co.siteUrl || '') + '" data-co-label="' + esc(co.contactLabel || 'Перейти на официальный сайт') + '">Связаться</button>' +
          '<a class="rc-btn-more" href="/kompanii/' + co.slug + '/">Подробнее</a>' +
        '</div>' +
      '</div>' +
      '<div class="rc-rev-inline" id="rvp-' + co.slug + '" data-rev-panel="' + co.slug + '" hidden></div>' +
    '</li>';
  }).join('');

  const tabsBar = '<div class="ex-sticky-bar" id="companies">' +
    '<div class="ex-sticky-in">' +
      '<div class="ex-tabs" role="tablist" aria-label="Что вы хотите оформить">' +
      TABS.map(([k, l]) => {
        const on = k === cat;
        return '<button type="button" role="tab" class="ex-tab' + (on ? ' is-active' : '') + '" data-co-cat="' + k + '" data-hint="' + esc(CAT_HINTS[k] || '') + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
          '<span>' + l + '</span><em class="ex-tab-n">' + catCounts[k] + '</em></button>';
      }).join('') +
      '</div>' +
      '<div class="ex-bar-filters">' +
        '<label class="ex-fbox"><span class="ex-fbox-l">Страна работы</span>' +
          '<select data-co-country aria-label="Страна работы" class="ex-select"><option value="">Все страны (' + countries.length + ')</option>' +
            countries.map((n) => '<option value="' + esc(n.toLowerCase()) + '">' + esc(n) + '</option>').join('') + '</select></label>' +
        '<label class="ex-fbox"><span class="ex-fbox-l">Бюджет услуг</span>' +
          '<select data-co-budget aria-label="Бюджет на сопровождение" class="ex-select">' +
            '<option value="">Любой бюджет</option>' +
            '<option value="1000">До $1 000</option>' +
            '<option value="1500">До $1 500</option>' +
            '<option value="2500">До $2 500</option>' +
          '</select></label>' +
        '<label class="ex-fbox"><span class="ex-fbox-l">Сортировка</span>' +
          '<select data-co-sort aria-label="Сортировка" class="ex-select">' +
            '<option value="cat" selected>По соответствию цели</option>' +
            '<option value="rating">Выше оценка клиентов</option>' +
            '<option value="price">Сначала дешевле</option>' +
            '<option value="term">Быстрее оформление</option>' +
            '<option value="countries">Больше стран в практике</option>' +
          '</select></label>' +
      '</div>' +
    '</div>' +
    '<div class="ex-cat-hint" data-ex-cat-hint>' + esc(CAT_HINTS[cat] || '') + '</div>' +
    '<div class="ex-bar-sub">' +
      '<span class="ex-count" data-co-count></span>' +
      '<span class="ex-bar-note">Цены «от» указаны за сопровождение без инвестиционного платежа и госпошлин</span>' +
      '<button type="button" class="ex-reset" data-co-reset hidden>Сбросить всё</button>' +
    '</div>' +
    '<div class="ex-active-filters" data-ex-active-filters hidden></div>' +
    '</div>';

  const heroChips = [
    ['country', 'Турция'], ['country', 'ОАЭ'], ['budget', '1000', 'До $1 000'], ['country', 'Греция'], ['q', 'легализация'],
  ].map(([type, val, label]) => '<button type="button" class="ex-hchip" data-ex-chip="' + type + '" data-val="' + esc(val) + '">' + esc(label || val) + '</button>').join('');

  const heroHtml =
    '<section class="ex-hero2">' +
      '<div class="ex-hero2-main">' +
        '<div class="ex-eyebrow"><span class="ex-dot-live"></span> Обновлено в декабре 2026 · независимый рейтинг</div>' +
        '<h1>' + esc(h1) + '</h1>' +
        '<p class="ex-hero2-lead">' + esc(lead) + '</p>' +
        '<label class="ex-hero-search">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#215eea" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
          '<input type="search" data-co-q placeholder="Найти компанию, услугу или страну — например, Португалия" aria-label="Поиск компании">' +
        '</label>' +
        '<div class="ex-hero-chips"><span>Популярное:</span>' + heroChips + '</div>' +
      '</div>' +
      '<aside class="ex-hero-stat">' +
        '<p class="ex-stat-title">Рейтинг в цифрах</p>' +
        '<div class="ex-stat-grid">' +
          '<div class="ex-stat"><b>' + db.providers.length + '</b><span>компаний в рейтинге</span></div>' +
          '<div class="ex-stat"><b>' + totalReviews + '</b><span>отзывов клиентов</span></div>' +
          '<div class="ex-stat"><b>' + countries.length + '</b><span>страны работы</span></div>' +
        '</div>' +
        '<div class="ex-top3"><p data-ex-leaders-title>Лидеры направления «' + esc(TABS.find((t) => t[0] === cat)[1]) + '»</p>' +
          '<div data-ex-leaders>' +
          top3.map((co, i) => '<a href="/kompanii/' + co.slug + '/" class="ex-top3-row"><span class="ex-t3-rank">' + (i + 1) + '</span><img src="' + esc(co.logo) + '" alt="" width="24" height="24" loading="lazy"><span class="ex-t3-name">' + esc(co.name) + '</span><b>' + co.rating.toFixed(1) + '</b></a>').join('') +
          '</div>' +
        '</div>' +
      '</aside>' +
    '</section>' +
    '<div class="ex-steps-strip" aria-label="Как пользоваться рейтингом">' +
      '<div class="ex-step-box"><b><i>1</i> Выберите цель</b><span>ВНЖ, ПМЖ, гражданство или виза — нажмите нужную вкладку над списком</span></div>' +
      '<div class="ex-step-box"><b><i>2</i> Сузьте поиск</b><span>Укажите страну работы или максимальный бюджет — лишние карточки скроются</span></div>' +
      '<div class="ex-step-box"><b><i>3</i> Сравните и выберите</b><span>Нажмите «Читать отзывы» под карточкой или свяжитесь с компанией</span></div>' +
    '</div>';

  const trustHtml =
    '<div class="ex-trust4">' +
      '<a class="ex-t4" href="/metodika/"><span class="ex-t4-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#215eea" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg></span><span><b>Прозрачная методика</b><small>Правила баллов открыты каждому</small></span></a>' +
      '<a class="ex-t4" href="#reviews-note"><span class="ex-t4-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#215eea" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-8 8H5l-2 2V12a8 8 0 018-8h2a8 8 0 018 8z"/><path d="M8.5 12h7"/></svg></span><span><b>Реальные отзывы клиентов</b><small>ВНЖ, ПМЖ, гражданство, визы и услуги — с фильтром по оценке</small></span></a>' +
      '<a class="ex-t4" href="/kompanii/"><span class="ex-t4-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#215eea" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/></svg></span><span><b>' + countries.length + ' стран работы</b><small>Проверяем полный список юрисдикций</small></span></a>' +
      '<a class="ex-t4" href="#ex-lead"><span class="ex-t4-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#215eea" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l6-6-6-6M12 19h8"/></svg></span><span><b>Официальные контакты</b><small>Кнопка ведёт напрямую к сервису</small></span></a>' +
    '</div>';

  const exploreHomeHtml =
    '<section class="ex-seo-sec ex-home-hubs" id="ekosistema">' +
      '<div class="xk-sec-head-row"><div><span class="ex-sec-tag">Больше, чем рейтинг</span><h2>Всё для переезда: страны, гайды и инструменты</h2></div><a class="xk-link-more" href="/akademiya/">Все материалы →</a></div>' +
      '<div class="xk-hub-grid">' +
      [
        ['/strany/', 'География', '30 стран: ВНЖ, ПМЖ и визы', 'Программы каждой страны с бюджетом, путём до ПМЖ и компаниями направления.'],
        ['/akademiya/', 'Академия', 'Практические гайды', 'ВНЖ без инвестиций, золотые визы, отказы, апостиль, налоги и путь к паспорту.'],
        ['/voprosy/', 'Справочник', '48 вопросов и ответов', 'Ответы в 8 рубриках с поиском: документы, банки, сроки, визы и семья.'],
        ['/cheklist/', 'Инструмент', 'Генератор чек-листа', 'Персональный список документов под ваше основание — с сохранением и печатью.'],
        ['/podbor/', 'Инструмент', 'Мастер подбора программ', 'Мгновенный подбор по цели, бюджету, основанию и срокам на 44 программах.'],
        ['/sravnenie/', 'Инструмент', 'Сравнение бок о бок', 'До 4 компаний в одной таблице: цены, сроки, отзывы, страны и услуги.'],
        ['/perevody/', 'Услуга', 'Переводы и апостиль', 'Апостиль против легализации, порядок перевода и проверенные исполнители.'],
        ['/relocation/', 'Услуга', 'Релокация и адаптация', 'План первых 30 дней после переезда: адрес, налоговый номер, счета и школы.'],
        ['/banki/', 'Услуга', 'Счета в банках за рубежом', 'Комплаенс, источник денег и почему банки закрывают уже открытые счета.'],
      ].map(([href, tag, title, text]) =>
        '<a class="xk-hub-card" href="' + href + '"><span class="xk-hub-tag">' + tag + '</span><b>' + title + '</b><p>' + text + '</p><span class="xk-hub-more">Открыть раздел →</span></a>'
      ).join('') +
      '</div></section>';
  const faq = isMain ? c.home.faq : (meta.faq || c.home.faq);
  const faqHtml = faq.map((f, i) =>
    '<details class="ex-faq-item"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '<span class="ex-faq-plus" aria-hidden="true"></span></summary><div class="ex-faq-a"><p>' + esc(f.a) + '</p></div></details>'
  ).join('');

  const lowerHtml =
    '<div class="ex-lower" id="reviews-note">' +
      '<div class="ex-seo">' +
        '<section class="ex-seo-sec" id="how-choose">' +
          '<span class="ex-sec-tag">Практика выбора</span>' +
          '<h2>Как выбрать компанию для оформления ВНЖ</h2>' +
          '<div class="ex-text-card"><p>Начните со страны и цели переезда. Уточните у компании, с какими основаниями она работает, берётся ли за вашу ситуацию и что входит в сопровождение: консультация, подготовка документов, подача и помощь после подачи.</p>' +
          '<p>Сравнивайте предложения на одинаковых условиях: разделяйте вознаграждение исполнителя, государственные пошлины и инвестиционный платёж. Цены «от» и сроки в карточках рейтинга — стартовые ориентиры, точную смету компания составляет после разбора вашего кейса.</p>' +
          '<div class="ex-note-banner">Совет: нажмите на «Читать отзывы» в любой карточке — там собраны отзывы именно по оформлению ВНЖ с рейтингом и деталями кейсов.</div></div>' +
        '</section>' +
        '<section class="ex-seo-sec" id="pmzh-notes">' +
          '<span class="ex-sec-tag">Долгосрочные статусы</span>' +
          '<h2>Что уточнить при оформлении ПМЖ и гражданства</h2>' +
          '<div class="ex-text-card"><p>Попросите компанию описать этапы работы, отдельно назвать стоимость сопровождения и обязательных платежей и объяснить, какие документы понадобятся каждому заявителю. Перед заключением договора сверяйте актуальные требования по официальным источникам выбранной страны.</p>' +
          '<ul class="ex-check-list">' +
          '<li>Условия возврата предоплаты при отказе ведомства и перечень форс-мажоров в договоре.</li>' +
          '<li>Требования к проживанию, языку и легальному доходу перед подачей на ПМЖ или паспорт.</li>' +
          '<li>Работа с детьми, супругом и несовершеннолетними заявителями, а также сроки действия справок.</li>' +
          '</ul></div>' +
        '</section>' +
        '<section class="ex-seo-sec" id="ex-calc">' +
          '<span class="ex-sec-tag">Планирование расходов</span>' +
          '<h2>Калькулятор бюджета ВНЖ</h2>' +
          '<div class="ex-text-card"><div class="ex-budget" data-ex-budget>' +
            '<p>Укажите известные суммы в одной валюте. Сборы на одного заявителя будут умножены на число заявителей.</p>' +
            '<div class="ex-budget-grid">' +
              '<label>Валюта<select data-b="currency"><option>EUR</option><option>USD</option><option>GBP</option><option>AED</option><option>RUB</option></select></label>' +
              '<label>Количество заявителей<input type="number" data-b="people" min="1" max="100" step="1" value="1" required inputmode="numeric"></label>' +
              '<label>Услуги компании за всех<input type="number" data-b="support" min="0" max="1000000000" step="0.01" inputmode="decimal" placeholder="0"></label>' +
              '<label>Сборы на одного человека<input type="number" data-b="fees" min="0" max="1000000000" step="0.01" inputmode="decimal" placeholder="0"></label>' +
              '<label>Дополнительные расходы за всех<input type="number" data-b="extra" min="0" max="1000000000" step="0.01" inputmode="decimal" placeholder="0"></label>' +
            '</div>' +
            '<button type="button" class="ex-budget-go" data-b-go>Посчитать</button>' +
            '<output class="ex-budget-out" aria-live="polite">Введите расходы из вашей сметы.</output>' +
            '<p class="ex-budget-link"><a href="#companies" data-ex-goto-cat="vnzh">Посмотреть компании по оформлению ВНЖ</a></p>' +
          '</div><p class="ex-more-calc">Нужен расчёт «под ключ» или подбор страны? <a href="/kalkulyatory/">Открыть все калькуляторы →</a></p></div>' +
        '</section>' +
        '<section class="ex-seo-sec" id="faq">' +
          '<span class="ex-sec-tag">Вопросы и ответы</span>' +
          '<h2>Частые вопросы</h2>' +
          '<div class="ex-faq-list">' + faqHtml + '</div>' +
        '</section>' +
      '</div>' +
      '<aside class="ex-toc-col" aria-label="Содержание страницы"><div class="ex-toc">' +
        '<p class="ex-toc-title">Содержание</p>' +
        '<a href="#companies">Рейтинг компаний</a>' +
        '<a href="#how-choose">Как выбрать компанию</a>' +
        '<a href="#pmzh-notes">О ПМЖ и гражданстве</a>' +
        '<a href="#ex-calc">Калькулятор бюджета</a>' +
        '<a href="#faq">Частые вопросы</a>' +
        '<a href="#ex-lead">Оставить заявку</a>' +
      '</div></aside>' +
    '</div>';

  const leadSec =
    '<section class="ex-lead-sec" id="ex-lead">' +
      '<div class="ex-lead-copy">' +
        '<span class="ex-lead-pill">Бесплатная консультация</span>' +
        '<h2>Не уверены, с чего начать оформление?</h2>' +
        '<p class="ex-lead-sub">Расскажите о задаче — подскажем подходящие страны и покажем компании из рейтинга, которые работают с вашим кейсом.</p>' +
        '<ul class="ex-lead-steps">' +
          '<li><b>1</b><span>Вы оставляете заявку и желаемый способ связи</span></li>' +
          '<li><b>2</b><span>Уточняем цель, бюджет и состав семьи</span></li>' +
          '<li><b>3</b><span>Предлагаем варианты с прозрачной сметой</span></li>' +
        '</ul>' +
      '</div>' +
      '<div class="ex-lead-card">' + leadFormHtml(pathName) + '</div>' +
    '</section>';

  const html =
    '<div class="ex-page" data-ex-default-cat="' + cat + '">' +
      '<div class="ex-wrap" data-co-root data-co-default-sort="cat" data-active-cat="' + cat + '">' +
        '<nav class="ex-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span class="ex-cr-sep" aria-hidden="true">/</span><a href="/kompanii/">Рейтинг компаний</a><span class="ex-cr-sep" aria-hidden="true">/</span><span>' + (isMain ? 'ВНЖ, ПМЖ и гражданство' : esc(meta.label)) + '</span></nav>' +
        heroHtml +
        tabsBar +
        '<section class="ex-list-sec" aria-label="Список компаний рейтинга">' +
          '<ul class="ex-cards" data-co-list>' + cards + '</ul>' +
          '<div class="ex-empty" data-co-empty hidden>' +
            '<p class="ex-empty-t">По вашему запросу компаний не найдено</p>' +
            '<p class="ex-empty-s">Попробуйте изменить поисковый запрос, страну или сбросить фильтры.</p>' +
            '<button type="button" class="ex-btn ex-reset-proxy">Сбросить фильтры</button>' +
          '</div>' +
        '</section>' +
        trustHtml +
        exploreHomeHtml +
        lowerHtml +
        leadSec +
      '</div>' +
      listModalHtml() + contactModalHtml(pathName) + mobNavHtml(pathName) +
      '<script>window.__EX_ICONS__=' + JSON.stringify({ services: ASSETS.services, tags: ASSETS.tags }).replace(/</g, '\\u003c') + ';</script>' +
    '</div>';

  const crumbs = [{ name: 'Главная', href: '/' }, { name: meta.label, href: pathName }];
  const companyListLd = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: h1,
    itemListElement: db.providers.map((co, i) => ({
      '@type': 'ListItem', position: i + 1, name: co.name, url: absUrl(db, '/kompanii/' + co.slug + '/'),
    })),
  };

  return layout(db, {
    path: pathName,
    title: isMain ? 'Рейтинг компаний по оформлению ВНЖ, ПМЖ и гражданства — отзывы и цены | ' + c.site.name : meta.title,
    description: isMain ? 'Независимый рейтинг компаний по оформлению ВНЖ, ПМЖ и гражданства: разное число отзывов клиентов у каждой компании, цены «от», сроки, услуги, страны работы и официальные контакты.' : meta.description,
    bodyClass: 'ex-body',
    layoutVariant: 'exnode',
    viewBar: false,
    html,
    data: clientData(db),
    jsonld: [orgLd(db), breadcrumbLd(db, isMain ? [{ name: 'Главная', href: '/' }] : crumbs), companyListLd, faqLd(faq)],
  });
}

function renderExnodeProfile(db, co) {
  const c = db.content;
  const revs = db.reviewsByProvider[co.slug] || [];
  const catLabels = co.cats.map((k) => '<a class="rc-cat-badge" href="/' + k + '/">' + esc(c.categories[k].label) + '</a>').join('');
  const cnt = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  revs.forEach((r) => { cnt[r.rating] = (cnt[r.rating] || 0) + 1; });
  const avg = co.rating.toFixed(1);

  const crumbs = [{ name: 'Главная', href: '/' }, { name: 'Рейтинг компаний', href: '/kompanii/' }, { name: co.name, href: '/kompanii/' + co.slug + '/' }];
  const faq = [
    { q: 'Сколько стоят услуги ' + co.name + '?', a: 'Стартовая цена сопровождения — ' + co.priceLabel.toLowerCase() + '. Итог зависит от основания, числа заявителей и дополнительных услуг; госпошлины и инвестиция оплачиваются отдельно.' },
    { q: 'Какие сроки оформления у компании?', a: 'Ориентир в профиле — «' + co.termLabel + '». Фактический срок зависит от страны, программы и скорости сбора документов со стороны заявителя.' },
    { q: 'С какими странами работает ' + co.name + '?', a: 'По данным профиля — ' + co.countryCount + ' стран. Полный список с мгновенным поиском размещён ниже на этой странице.' },
    { q: 'Как напрямую связаться с ' + co.name + '?', a: 'Нажмите кнопку «' + (co.contactLabel || 'Перейти на сайт') + '» — откроется официальный ресурс компании в новой вкладке. Портал не передаёт ваши контакты компании автоматически.' },
  ];

  const others = db.providers.filter((x) => x.slug !== co.slug).map((x) => ({
    x, s: x.cats.filter((k) => co.cats.includes(k)).length * 10 + x.countryNames.slice(0, 40).filter((n) => co.countryNames.includes(n)).length,
  })).sort((a, b) => b.s - a.s || a.x.rank - b.x.rank).slice(0, 4).map((s) => s.x);

  const html =
    '<div class="ex-page ex-prof">' +
      '<div class="ex-wrap">' +
        '<nav class="ex-crumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span class="ex-cr-sep">/</span><a href="/kompanii/">Рейтинг компаний</a><span class="ex-cr-sep">/</span><span>' + esc(co.name) + '</span></nav>' +
        '<div class="ex-prof-hero">' +
          '<div class="ex-prof-top">' +
            '<span class="ex-prof-rank">#' + co.rank + ' в общем рейтинге</span>' + catLabels +
          '</div>' +
          '<div class="ex-prof-id"><img src="' + esc(co.logo) + '" alt="' + esc(co.name) + '" width="68" height="68">' +
            '<div><h1>' + esc(co.name) + '</h1><div class="rc-tag-row">' + co.tags.map((t) => '<span class="rc-tag-chip is-static">' + esc(t) + '</span>').join('') + '</div></div>' +
          '</div>' +
          '<p class="ex-prof-about">' + esc(co.about) + '</p>' +
          '<div class="ex-prof-facts">' +
            '<div><span>Стоимость сопровождения</span><b>' + esc(co.priceLabel) + '</b></div>' +
            '<div><span>Срок оформления</span><b>' + esc(co.termLabel) + '</b></div>' +
            '<div><span>География</span><b>' + co.countryCount + ' ' + plural(co.countryCount, 'страна', 'страны', 'стран') + '</b></div>' +
            '<div><span>Услуг в профиле</span><b>' + co.services.length + '</b></div>' +
          '</div>' +
        '</div>' +

        '<div class="ex-lower ex-prof-layout">' +
          '<div class="ex-seo">' +
            '<section class="ex-seo-sec" id="services"><h2>Услуги компании (' + co.services.length + ')</h2>' +
              '<div class="ex-text-card"><div class="ex-srv-grid">' + co.services.map((s) => {
                const ic = svcIconSrc(s.title);
                return '<div class="ex-srv-tile">' + (ic ? '<img src="' + esc(ic) + '" alt="" width="22" height="22">' : '') + '<span>' + esc(s.title) + '</span></div>';
              }).join('') + '</div></div></section>' +

            '<section class="ex-seo-sec" id="reviews"><h2>Отзывы клиентов (' + revs.length + ')</h2>' +
              '<div class="ex-text-card" data-rev-root>' +
                '<div class="ex-rev-head-box">' +
                  '<div class="ex-rev-avg-big"><b>' + avg + '</b><div>' + starsFracHtml(avg) + '<small>По ' + revs.length + ' отзывам клиентов</small></div></div>' +
                  '<div class="ex-rev-bars">' +
                    [5, 4, 3, 2, 1].map((st) => '<div class="ex-rev-bar-row"><span>' + st + '★</span><div class="ex-rbar"><i style="width:' + (cnt[st] ? Math.round(cnt[st] / revs.length * 100) : 0) + '%"></i></div><small>' + (cnt[st] || 0) + '</small></div>').join('') +
                  '</div>' +
                '</div>' +
                '<div class="ex-rev-chips" role="group" aria-label="Фильтр отзывов по оценке">' +
                  '<button type="button" class="chip is-active" data-rev-star="all">Все (' + revs.length + ')</button>' +
                  (cnt[5] ? '<button type="button" class="chip" data-rev-star="5">5★ (' + cnt[5] + ')</button>' : '') +
                  (cnt[4] ? '<button type="button" class="chip" data-rev-star="4">4★ (' + cnt[4] + ')</button>' : '') +
                  (cnt[3] ? '<button type="button" class="chip" data-rev-star="3">3★ (' + cnt[3] + ')</button>' : '') +
                  (cnt[2] ? '<button type="button" class="chip" data-rev-star="2">2★ (' + cnt[2] + ')</button>' : '') +
                  (cnt[1] ? '<button type="button" class="chip" data-rev-star="1">1★ (' + cnt[1] + ')</button>' : '') +
                  '<span class="ex-demo-note">Демо-контент прототипа</span>' +
                '</div>' +
                '<div class="reviews-list ex-rev-list">' + revs.map((r) =>
                  '<article class="rev-card ex-rev-card" data-rating="' + r.rating + '">' +
                    '<div class="ex-rev-top"><span class="ex-ava">' + esc(r.author.charAt(0)) + '</span>' +
                    '<div class="ex-rev-author"><b>' + esc(r.author) + '</b><small>' + esc(r.date) + '</small></div>' +
                    '<div class="ex-rev-r"><span class="ex-tag-mini">' + esc(r.tag || 'ВНЖ') + '</span>' + starsHtml(r.rating) + '</div></div>' +
                    '<p>' + esc(r.text) + '</p>' +
                  '</article>'
                ).join('') + '</div>' +
                '<div class="rev-more-wrap ex-rev-more-wrap"><button type="button" class="ex-btn rc-btn-sec-solid" data-rev-more>Показать все ' + revs.length + ' отзывов</button></div>' +
              '</div>' +
            '</section>' +

            (co.strengths && co.strengths.length ? '<section class="ex-seo-sec" id="advantages"><h2>Особенности и подходы</h2><div class="ex-text-card"><ul class="ex-check-list">' + co.strengths.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div></section>' : '') +

            '<section class="ex-seo-sec" id="countries"><h2>Страны работы (' + co.countryCount + ')</h2>' +
              '<div class="ex-text-card">' +
                '<label class="ex-cq"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7b8199" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" id="co-country-q" placeholder="Найти страну: Португалия, Вануату, ОАЭ…" aria-label="Фильтр стран компании"></label>' +
                '<div class="country-grid is-collapsed ex-cgrid" id="co-country-grid">' +
                  co.countries.map((x) => '<span class="country-pill ex-cpill" data-cname="' + esc(x.name.toLowerCase()) + '"><img src="' + esc(flagSrc(x)) + '" alt="" width="18" height="18" loading="lazy" onerror="this.remove()"><i>' + esc(x.name) + '</i></span>').join('') +
                '</div>' +
                '<div class="ex-cgrid-foot"><button type="button" class="rc-btn-sec-solid" id="co-country-more">Показать все ' + co.countryCount + ' стран</button><span id="co-country-count" class="ex-cg-count"></span></div>' +
              '</div></section>' +

            '<section class="ex-seo-sec" id="similar"><h2>Другие компании рейтинга</h2>' +
              '<div class="ex-sim-grid">' + others.map((o) =>
                '<a class="ex-sim-card" href="/kompanii/' + o.slug + '/"><img src="' + esc(o.logo) + '" alt="" width="36" height="36" loading="lazy"><div><b>' + esc(o.name) + '</b><small>№' + o.rank + ' · оценка ' + o.rating.toFixed(1) + '</small></div></a>'
              ).join('') + '</div>' +
            '</section>' +

            '<section class="ex-seo-sec" id="faq"><h2>Частые вопросы</h2><div class="ex-faq-list">' +
              faq.map((f) => '<details class="ex-faq-item"><summary>' + esc(f.q) + '<span class="ex-faq-plus"></span></summary><div class="ex-faq-a"><p>' + esc(f.a) + '</p></div></details>').join('') +
            '</div></section>' +
          '</div>' +

          '<aside class="ex-toc-col">' +
            '<div class="ex-aside-cta">' +
              '<div class="ex-aside-score"><span class="rc-score-pill">' + co.rating.toFixed(1) + '</span><div><b>' + esc(co.ratingLabel || 'Хорошо') + '</b><small>' + revs.length + ' отзывов клиентов</small></div></div>' +
              '<a class="ex-btn ex-btn-block ex-btn-lg" href="' + esc(co.siteUrl || '#') + '" target="_blank" rel="noopener nofollow">' + esc(co.contactLabel || 'Перейти на сайт') + ' ↗</a>' +
              '<a class="rc-btn-sec rc-btn-full" href="#ex-lead">Оставить заявку на консультацию</a>' +
              '<p class="ex-aside-note">Прямая ссылка на официальный контакт сервиса. Портал не является представителем компании.</p>' +
              '<div class="ex-aside-toc"><a href="#services">Услуги</a><a href="#reviews">Отзывы клиентов (' + revs.length + ')</a><a href="#countries">Страны работы</a><a href="#similar">Похожие компании</a><a href="/kompanii/">← Весь рейтинг</a></div>' +
            '</div>' +
          '</aside>' +
        '</div>' +

        '<section class="ex-lead-sec" id="ex-lead">' +
          '<div class="ex-lead-copy"><span class="ex-lead-pill">Подобрать сопровождение</span><h2>Сравнить условия и получить консультацию</h2>' +
          '<p class="ex-lead-sub">Оставьте контакты — поможем разобраться с требованиями выбранной страны и составом расходов.</p></div>' +
          '<div class="ex-lead-card">' + leadFormHtml('/kompanii/' + co.slug + '/') + '</div>' +
        '</section>' +
      '</div>' +
      contactModalHtml('/kompanii/' + co.slug + '/') + mobNavHtml('/kompanii/' + co.slug + '/') +
    '</div>';

  return layout(db, {
    path: '/kompanii/' + co.slug + '/',
    title: co.name + ' — отзывы клиентов (' + revs.length + '), услуги и цены 2026 | ' + c.site.name,
    description: co.name + ': ' + revs.length + ' отзывов клиентов по ВНЖ, ПМЖ, гражданству и услугам, стоимость ' + co.priceLabel + ', срок ' + co.termLabel + ', страны работы ' + co.countryCount + '. Полный профиль и официальный контакт.',
    bodyClass: 'ex-body page-company-profile',
    layoutVariant: 'exnode',
    viewBar: false,
    html,
    jsonld: [orgLd(db), breadcrumbLd(db, crumbs), faqLd(faq)],
  });
}

module.exports = { renderExnode, renderExnodeProfile, exHeader, exFooter, TABS };
