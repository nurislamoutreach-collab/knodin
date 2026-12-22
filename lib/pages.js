'use strict';
const { esc, fmtMoney, icon, layout } = require('./ui');
const C = require('./components');

function absUrl(db, path) {
  return db.content.site.url.replace(/\/+$/, '') + path;
}

function clientData(db) {
  const c = db.content;
  return {
    categories: Object.fromEntries(Object.entries(c.categories).map(([k, v]) => [k, { label: v.label }])),
    reqs: c.reqs,
    stay: c.stay,
    programs: db.programs.map((p) => ({
      slug: p.slug, cat: p.cat, country: p.country, cc: p.cc, region: p.region,
      title: p.title, type: p.type, summary: p.summary,
      invest: p.invest, invest_label: p.invest_label || '', fees: p.fees, service: p.service,
      spouse: p.spouse, child: p.child, term: p.term, term_label: p.term_label,
      stay: p.stay, stay_note: p.stay_note || '', family: p.family, income: p.income,
      reqs: p.reqs, pmzh: p.pmzh, cit: p.cit, cit_note: p.cit_note || '',
      benefits: p.benefits, score: p.c.score, budget: p.budget, rank: p.rank, rankCat: p.rankCat,
      c: p.c,
    })),
  };
}

function breadcrumbLd(db, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: absUrl(db, it.href),
    })),
  };
}

function faqLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function orgLd(db) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: db.content.site.name,
    url: absUrl(db, '/'),
    description: db.content.site.tagline,
  };
}

function programsTable(db, list, opts) {
  const o = opts || {};
  const rows = list.map((p, i) =>
    '<tr>' +
    '<td class="t-rank">' + (i + 1) + '</td>' +
    '<td class="t-name"><a href="/programma/' + p.slug + '/">' + esc(p.title) + '</a><small>' + esc(p.country) + ' · ' + esc(p.type) + '</small></td>' +
    '<td>' + fmtMoney(p.budget) + '</td>' +
    '<td>' + esc(p.term_label) + '</td>' +
    '<td>' + esc(db.content.stay[p.stay]) + '</td>' +
    '<td class="t-score"><b>' + p.c.score.toFixed(1) + '</b></td>' +
    '</tr>'
  ).join('');
  return (
    '<div class="table-wrap"><table class="tbl">' +
    '<thead><tr><th>№</th><th>Программа</th><th>Бюджет от</th><th>Срок</th><th>Проживание</th><th>' + esc(o.scoreLabel || 'Оценка') + '</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table></div>'
  );
}

// ---------- ГЛАВНАЯ ----------
function renderHome(db, variant) {
  if (variant === 'exnode') return require('./exnode-page').renderExnode(db, { cat: 'vnzh', path: '/' });
  const c = db.content;
  const home = c.home;
  const minByCat = {};
  db.programs.forEach((p) => {
    if (!minByCat[p.cat] || p.budget < minByCat[p.cat]) minByCat[p.cat] = p.budget;
  });

  const layoutVariant = variant || db.layoutVariant || 'table';
  const hero = require('./rating-views').heroView(db, layoutVariant, minByCat);

  const guideSec =
    '<section class="section soft" id="guide" aria-labelledby="guide-h"><div class="wrap">' +
    '<div class="sec-head"><div><span class="sec-eyebrow">Как пользоваться рейтингом</span>' +
    '<h2 class="sec-title" id="guide-h">Как выбрать исполнителя и программу</h2>' +
    '<p class="sec-sub">Практические ориентиры до звонка менеджерам — чтобы сравнивать предложения на одних условиях.</p></div></div>' +
    '<div class="guide-grid">' + home.guide.map((g, i) =>
      '<article class="guide-card"><span class="guide-n">0' + (i + 1) + '</span><h3>' + esc(g.h) + '</h3><p>' + esc(g.text) + '</p></article>'
    ).join('') + '</div>' +
    '<div class="choose-grid guide-choose">' + home.choose.map((x, i) =>
      '<div class="choose-card"><span class="choose-n">0' + (i + 1) + '</span><h3>' + esc(x.title) + '</h3><p>' + esc(x.text) + '</p></div>'
    ).join('') + '</div>' +
    '</div></section>';

  const popularSlugs = ['vanuatu', 'portugaliya-d7', 'ispaniya-dnv', 'oae-zolotaya-viza', 'turciya-grazhdanstvo', 'usa-eb5', 'shengen', 'serbiya-vnzh'];
  const popular = popularSlugs.map((s) => db.bySlug.get(s)).filter(Boolean);
  const popularSec =
    '<section class="section soft" id="popular" aria-labelledby="pop-h"><div class="wrap">' +
    '<div class="sec-head"><div><span class="sec-eyebrow">Ориентиры бюджета</span>' +
    '<h2 class="sec-title" id="pop-h">Популярные программы: бюджет и сроки</h2>' +
    '<p class="sec-sub">Ориентировочный бюджет входа «под ключ» — инвестиция или депозит, официальные сборы и типичное сопровождение.</p></div></div>' +
    programsTable(db, popular, { scoreLabel: 'Оценка' }) +
    '<p class="tbl-note">Цифры — ориентир на декабрь 2026 года, не оферта. Смету конкретной компании уточняйте напрямую по ссылке в её профиле.</p>' +
    '</div></section>';

  const stepsSec =
    '<section class="section" id="steps" aria-labelledby="steps-h"><div class="wrap">' +
    '<div class="sec-head"><div><span class="sec-eyebrow">Процесс</span>' +
    '<h2 class="sec-title" id="steps-h">Как проходит оформление через компанию</h2>' +
    '<p class="sec-sub">Пять типовых этапов сопровождения — от первого разговора до получения карты или паспорта.</p></div></div>' +
    '<ol class="steps">' + home.steps.map((s) =>
      '<li class="step"><span class="step-n">' + s.n + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></li>'
    ).join('') + '</ol>' +
    '</div></section>';

  const about = c.about;
  const compareSec =
    '<section class="section soft" id="why" aria-labelledby="why-h"><div class="wrap">' +
    '<div class="why-grid">' +
    '<div class="why-copy"><span class="sec-eyebrow">Самостоятельно или через сервис</span>' +
    '<h2 class="sec-title" id="why-h">Что даёт сопровождение компании</h2>' +
    '<p class="sec-sub">' + esc(about.lead) + '</p>' +
    '<div class="about-stats">' + about.stats.map((s) => '<div class="astat"><b>' + esc(s.n) + '</b><span>' + esc(s.l) + '</span></div>').join('') + '</div>' +
    '</div>' +
    '<div class="why-table"><div class="table-wrap"><table class="tbl tbl-compare">' +
    '<thead><tr><th></th><th>Самостоятельно</th><th>Через компанию</th></tr></thead><tbody>' +
    home.compare.map((r) => '<tr><td><b>' + esc(r.k) + '</b></td><td>' + esc(r.a) + '</td><td class="t-good">' + esc(r.b) + '</td></tr>').join('') +
    '</tbody></table></div></div>' +
    '</div></div></section>';

  const faqSec =
    '<section class="section" id="faq" aria-labelledby="faq-h"><div class="wrap wrap-narrow">' +
    '<div class="sec-head center"><div><span class="sec-eyebrow">FAQ</span>' +
    '<h2 class="sec-title" id="faq-h">Частые вопросы</h2></div></div>' +
    C.faqList(home.faq) +
    '</div></section>';

  const html =
    hero +
    C.companyRatingBlock(db, { id: 'companies', showAllLink: false, variant: layoutVariant }) +
    guideSec +
    C.ratingBlock(db) +
    C.catalogBlock(db, { eyebrow: 'Каталог программ', title: 'Каталог иммиграционных программ' }) +
    C.calcBlock() +
    popularSec + stepsSec + compareSec + faqSec +
    C.leadSection(c, { source: '/' }) + C.compareDialog(db);

  const top10 = db.ranked.slice(0, 10).map((p, i) => ({
    '@type': 'ListItem', position: i + 1, name: p.title, url: absUrl(db, '/programma/' + p.slug + '/'),
  }));
  const companyListLd = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Рейтинг компаний по ВНЖ, ПМЖ, гражданству и визам',
    itemListElement: db.providers.map((co, i) => ({
      '@type': 'ListItem', position: i + 1, name: co.name, url: absUrl(db, '/kompanii/' + co.slug + '/'),
    })),
  };

  return layout(db, {
    path: '/',
    title: home.title,
    description: home.description,
    bodyClass: 'page-home',
    layoutVariant,
    viewBar: true,
    html,
    data: clientData(db),
    jsonld: [
      orgLd(db),
      {
        '@context': 'https://schema.org', '@type': 'WebSite', name: db.content.site.name,
        url: absUrl(db, '/'), inLanguage: 'ru',
      },
      companyListLd,
      faqLd(home.faq),
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Рейтинг программ ВНЖ, ПМЖ, гражданства и виз 2026', itemListElement: top10 },
    ],
  });
}

// ---------- КАТЕГОРИЙНЫЙ ЛЕНДИНГ ----------
function renderCategory(db, cat, variant) {
  if (variant === 'exnode') return require('./exnode-page').renderExnode(db, { cat, path: '/' + cat + '/' });
  const c = db.content;
  const meta = c.categories[cat];
  const list = db.byCategory[cat];
  const coList = db.providersByCategory[cat];
  const crumbs = [
    { name: 'Главная', href: '/' },
    { name: meta.label, href: '/' + cat + '/' },
  ];

  const head =
    '<div class="wrap">' + C.breadcrumbs(crumbs) +
    '<header class="page-head">' +
    '<span class="eyebrow">' + icon('shield') + ' Направление · ' + coList.length + ' компаний и ' + list.length + ' программ</span>' +
    '<h1>' + esc(meta.h1Companies || meta.h1) + '</h1>' +
    '<p class="lead">' + esc(meta.coLead || meta.lead) + '</p>' +
    '</header></div>';

  const seoBlock = meta.seoBlock
    ? '<section class="section soft" id="how-to-choose" aria-labelledby="seo-h"><div class="wrap">' +
      '<div class="sec-head"><div><span class="sec-eyebrow">Практическое руководство</span>' +
      '<h2 class="sec-title" id="seo-h">' + esc(meta.seoBlock.h) + '</h2></div></div>' +
      '<div class="guide-grid guide-points">' + meta.seoBlock.points.map((t, i) =>
        '<div class="guide-card"><span class="guide-n">0' + (i + 1) + '</span><p>' + esc(t) + '</p></div>'
      ).join('') + '</div>' +
      '<div class="prose"><h3 class="prog-intro-h">' + esc(meta.h1) + '</h3>' + meta.intro.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div>' +
      '</div></section>'
    : '';

  const tableSec =
    '<section class="section soft" id="table" aria-labelledby="tbl-h"><div class="wrap">' +
    '<div class="sec-head"><div><span class="sec-eyebrow">Рейтинг программ направления</span>' +
    '<h2 class="sec-title" id="tbl-h">' + esc(meta.label) + ': программы и оценки</h2>' +
    '<p class="sec-sub">Отсортировано по открытой оценке методики портала. Бюджет указан «под ключ» — инвестиция или депозит, сборы и типичное сопровождение.</p></div></div>' +
    programsTable(db, list, { scoreLabel: 'Оценка' }) +
    '<p class="tbl-note">Данные на декабрь 2026. На странице каждой программы есть список компаний, которые с ней работают.</p>' +
    '</div></section>';

  const faqSec =
    '<section class="section" id="faq" aria-labelledby="faq-h"><div class="wrap wrap-narrow">' +
    '<div class="sec-head center"><div><span class="sec-eyebrow">FAQ</span>' +
    '<h2 class="sec-title" id="faq-h">' + esc(meta.label) + ': частые вопросы</h2></div></div>' +
    C.faqList(meta.faq) +
    '</div></section>';

  const html =
    head +
    C.companyRatingBlock(db, {
      id: 'companies',
      cat,
      variant,
      eyebrow: 'Рейтинг компаний · ' + meta.label,
      title: 'Компании: ' + meta.label,
      sub: 'Найдите сервис по стране работы, цене сопровождения и оценке. В карточке указаны все ключевые параметры, в профиле — полный перечень услуг и стран.',
    }) +
    seoBlock +
    C.catalogBlock(db, {
      fixedCat: cat,
      eyebrow: 'Каталог программ · ' + meta.label,
      title: 'Все программы: ' + meta.label.toLowerCase(),
      sub: 'Фильтры по региону, бюджету, сроку и требованиям. Отметьте до 4 программ, чтобы сравнить их в таблице.',
    }) +
    tableSec + faqSec +
    C.leadSection(c, { source: '/' + cat + '/' }) +
    C.compareDialog(db);

  return layout(db, {
    path: '/' + cat + '/',
    title: meta.title,
    description: meta.description,
    bodyClass: 'page-cat',
    layoutVariant: variant || db.layoutVariant || 'table',
    viewBar: true,
    html,
    data: clientData(db),
    jsonld: [
      orgLd(db),
      breadcrumbLd(db, crumbs),
      faqLd(meta.faq),
      {
        '@context': 'https://schema.org', '@type': 'ItemList',
        name: (meta.h1Companies || meta.h1) + ' — рейтинг компаний',
        itemListElement: coList.map((co, i) => ({ '@type': 'ListItem', position: i + 1, name: co.name, url: absUrl(db, '/kompanii/' + co.slug + '/') })),
      },
    ],
  });
}

module.exports = { renderHome, renderCategory, programsTable, clientData, breadcrumbLd, faqLd, orgLd, absUrl };
