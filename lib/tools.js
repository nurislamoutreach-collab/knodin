'use strict';

const { layout } = require('./ui');
const { orgLd, breadcrumbLd } = require('./pages');
const { crumbsHtml, CAT_SHORT, countrySlugOf } = require('./explore');

function renderChecklistPage(db) {
  const pathName = '/cheklist/';
  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Чек-лист документов', href: pathName }]) +
    '<div class="xk-hero"><span class="ex-sec-tag">Инструмент заявителя</span><h1>Генератор чек-листа документов для ВНЖ, ПМЖ, гражданства и виз</h1>' +
    '<p class="xk-lead">Отметьте параметры вашей ситуации — сервис соберёт персональный список документов с пометками по легализации и срокам годности. Отметки сохраняются в вашем браузере.</p></div>' +

    '<div class="xk-cl-controls ex-text-card">' +
      '<div class="xk-field"><label for="cl-goal">Цель оформления</label><select id="cl-goal"><option value="vnzh">Вид на жительство (ВНЖ)</option><option value="pmzh">Постоянный статус (ПМЖ)</option><option value="grazhdanstvo">Гражданство / второй паспорт</option><option value="visa">Краткосрочная / визовая подача</option></select></div>' +
      '<div class="xk-field"><label for="cl-base">Основание</label><select id="cl-base">' +
        '<option value="income">Пассивный доход / финансовая независимость</option><option value="remote">Удалённая работа (Digital Nomad)</option>' +
        '<option value="job">Работа по найму у местного работодателя</option><option value="business">Собственный бизнес / открытие компании</option>' +
        '<option value="property">Покупка недвижимости</option><option value="invest">Инвестиции / фонды / депозит</option>' +
        '<option value="pension">Пенсия / доход пенсионера</option><option value="study">Учёба в вузе или школе</option>' +
      '</select></div>' +
      '<div class="xk-field"><label for="cl-fam">Состав заявителей</label><select id="cl-fam"><option value="solo">Только я</option><option value="spouse">Я и супруг(а)</option><option value="family">Я, супруг(а) и дети</option></select></div>' +
      '<div class="xk-field"><label for="cl-legal">Легализация официальных справок</label><select id="cl-legal"><option value="apostille">Страна — участница Гаагской конвенции (апостиль)</option><option value="consular">Страна вне конвенции (консульская легализация)</option></select></div>' +
    '</div>' +

    '<div class="xk-cl-toolbar"><div><b data-cl-title>Ваш чек-лист</b><div class="xk-cl-prog"><i data-cl-bar></i></div><small data-cl-count>Готово: 0 из 0</small></div>' +
      '<div class="xk-cta-row"><button type="button" class="ex-btn" data-cl-copy>Скопировать текст</button><button type="button" class="ex-btn ex-btn-ghost" data-cl-print>Распечатать</button><button type="button" class="ex-btn ex-btn-ghost" data-cl-reset>Сбросить отметки</button></div></div>' +
    '<div data-cl-out></div>' +
    '<div class="ex-note-banner">Список носит информационный характер и собирает типовые требования программ. Перед сдачей оригиналов сверяйте актуальный перечень на официальном сайте миграционного ведомства выбранной страны и сроки годности конкретных справок.</div>' +
    '<section class="ex-seo-sec"><h2>Куда двигаться после сбора документов</h2><div class="xk-cta-grid">' +
      '<a class="xk-cta-card" href="/perevody/"><b>Перевод и апостиль</b><span>Правила порядка заверения и выбор исполнителей.</span></a>' +
      '<a class="xk-cta-card" href="/podbor/"><b>Мастер подбора программ</b><span>Сравните реальные программы каталога по бюджету.</span></a>' +
      '<a class="xk-cta-card" href="/kompanii/"><b>Компании по ВНЖ</b><span>Выберите сопровождающую компанию по рейтингу.</span></a>' +
    '</div></section>' +
    '</div></div>' +
    '<script src="/assets/xk.js?v=3"></script>';

  return layout(db, {
    path: pathName, title: 'Чек-лист документов для ВНЖ, ПМЖ, гражданства и виз — генератор | Knodin',
    description: 'Интерактивный генератор персонального чек-листа документов по цели, основанию, составу семьи и типу легализации. Сохранение отметок, копирование и печать.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Чек-лист документов', href: pathName }])],
  });
}

function renderPodborPage(db) {
  const pathName = '/podbor/';
  const progs = db.programs.map((p) => ({
    slug: p.slug, cat: p.cat, country: p.country, cc: String(p.cc || '').toLowerCase(),
    cslug: countrySlugOf(p.country), title: p.title, summary: p.summary, budget: p.budget,
    invest_label: p.invest_label, term: p.term, term_label: p.term_label, reqs: p.reqs || [],
    stay: p.stay, family: !!p.family, pmzh: p.pmzh, cit: p.cit, score: p.c.score,
  }));
  const cos = db.providers.map((co) => ({
    slug: co.slug, name: co.name, logo: co.logo, rating: co.rating, priceLabel: co.priceLabel,
    termLabel: co.termLabel, cats: co.cats, countries: co.countryNames,
    revs: (db.reviewsByProvider[co.slug] || []).length,
  }));

  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Мастер подбора', href: pathName }]) +
    '<div class="xk-hero"><span class="ex-sec-tag">Интерактивный подбор</span><h1>Мастер подбора программы и компании под вашу цель</h1>' +
    '<p class="xk-lead">Выберите статус, бюджет пакета, основание и готовность жить в стране. Результаты считаются мгновенно на реальных программах каталога и баллах Knodin — сразу видны и компании под направление.</p></div>' +

    '<div class="xk-pb-controls ex-text-card">' +
      '<div class="xk-field"><label for="pb-goal">Какой статус нужен</label><select id="pb-goal"><option value="vnzh">ВНЖ — вид на жительство</option><option value="pmzh">ПМЖ — постоянное место жительства</option><option value="grazhdanstvo">Гражданство / второй паспорт</option><option value="vizy">Виза / краткосрочный въезд</option></select></div>' +
      '<div class="xk-field"><label for="pb-budget">Максимальный бюджет пакета</label><select id="pb-budget"><option value="7000">до $7 000</option><option value="15000">до $15 000</option><option value="30000">до $30 000</option><option value="100000">до $100 000</option><option value="300000">до $300 000</option><option value="600000" selected>до $600 000</option><option value="2000000">бюджет не ограничен</option></select></div>' +
      '<div class="xk-field"><label for="pb-req">Ваше основание</label><select id="pb-req"><option value="any">Любое подходящее основание</option><option value="remote">Удалённая работа</option><option value="income">Пассивный доход</option><option value="pension">Пенсия</option><option value="business">Свой бизнес</option><option value="job">Работа по найму</option><option value="property">Недвижимость</option><option value="invest">Инвестиции</option><option value="study">Учёба</option></select></div>' +
      '<div class="xk-field"><label for="pb-stay">Готовность жить в стране</label><select id="pb-stay"><option value="any">Не важно</option><option value="none">Только минимальные визиты</option><option value="short">Могу жить часть года</option><option value="full">Готов жить большую часть года</option></select></div>' +
      '<div class="xk-field"><label for="pb-term">Желаемый срок до решения</label><select id="pb-term"><option value="0">Без ограничений</option><option value="30">До 30 дней</option><option value="60">До 2 месяцев</option><option value="90">До 3 месяцев</option><option value="180">До 6 месяцев</option></select></div>' +
    '</div>' +
    '<div data-pb-out></div>' +
    '<script>window.__PB_PROGS=' + JSON.stringify(progs).replace(/</g, '\\u003c') + ';window.__PB_COS=' + JSON.stringify(cos).replace(/</g, '\\u003c') + ';</script>' +
    '<script src="/assets/xk.js?v=3"></script>';

  return layout(db, {
    path: pathName, title: 'Мастер подбора программы ВНЖ, ПМЖ, гражданства и визы | Knodin',
    description: 'Подберите иммиграционную программу по цели, бюджету, основанию, сроку и готовности к проживанию на реальных данных каталога Knodin.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Мастер подбора', href: pathName }])],
  });
}

function renderComparePage(db) {
  const pathName = '/sravnenie/';
  const cos = db.providers.map((co) => ({
    slug: co.slug, name: co.name, logo: co.logo, rank: co.rank, rating: co.rating,
    revs: (db.reviewsByProvider[co.slug] || []).length, priceLabel: co.priceLabel,
    termLabel: co.termLabel, countries: co.countryCount, servicesCount: co.services.length,
    services: co.services.map((s) => s.title).slice(0, 8), cats: co.cats, tagline: co.tagline,
  }));

  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Сравнение компаний', href: pathName }]) +
    '<div class="xk-hero"><span class="ex-sec-tag">Очное сравнение</span><h1>Сравнение компаний бок о бок</h1>' +
    '<p class="xk-lead">Отметьте от 1 до 4 компаний из рейтинга — таблица покажет цены «от», сроки, реальное количество отзывов, направления и услуги рядом. Сравнивайте на равных.</p></div>' +
    '<div class="xk-cmp-picks ex-text-card" data-cmp-picks></div>' +
    '<div data-cmp-out></div>' +
    '<script>window.__CMP_COS=' + JSON.stringify(cos).replace(/</g, '\\u003c') + ';</script>' +
    '<script src="/assets/xk.js?v=3"></script>';

  return layout(db, {
    path: pathName, title: 'Сравнение компаний по оформлению ВНЖ, ПМЖ и гражданства | Knodin',
    description: 'Сравните до 4 компаний каталога в одной таблице: цены «от», сроки, отзывы, число стран и список услуг рядом.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Сравнение компаний', href: pathName }])],
  });
}

module.exports = { renderChecklistPage, renderPodborPage, renderComparePage };
