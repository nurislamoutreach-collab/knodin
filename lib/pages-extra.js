'use strict';
const { esc, fmtMoney, fmtYears, icon, layout } = require('./ui');
const C = require('./components');
const { programsTable, clientData, breadcrumbLd, faqLd, orgLd, absUrl } = require('./pages');

function switchForm(cat) {
  return cat === 'vnzh' ? 'Программа ВНЖ' : cat === 'pmzh' ? 'Программа ПМЖ' : cat === 'grazhdanstvo' ? 'Программа гражданства' : 'Программа визы';
}

function programFaq(db, p) {
  const c = db.content;
  const total3 = p.invest + p.fees + p.service + p.spouse + p.child;
  const coCount = (db.programProviders.get(p.slug) || []).length;
  const stayAnswer = p.stay === 'none'
    ? 'Нет. Программа «' + p.title + '» не требует постоянного проживания в стране: статус сохраняется без переезда.'
    : p.stay === 'short'
      ? 'Да, но в лёгком режиме: ' + (p.stay_note || 'до 183 дней в году') + '.'
      : 'Да: статус предполагает проживание в стране. Для сохранения статуса и перехода к ПМЖ нужно проводить в стране большую часть года.';
  let futureAnswer;
  if (p.cit === 0) futureAnswer = 'Да, программа сразу даёт гражданство: ' + (p.cit_note || 'паспорт оформляется вместе с одобрением заявки') + '.';
  else if (p.cit > 0) futureAnswer = 'Да. Ориентировочно гражданство доступно через ' + fmtYears(p.cit) + (p.pmzh > 0 ? ', ПМЖ — через ' + fmtYears(p.pmzh) : '') + '. ' + (p.cit_note || '');
  else if (p.pmzh > 0) futureAnswer = 'Путь к ПМЖ есть — ориентировочно через ' + fmtYears(p.pmzh) + '. ' + (p.cit_note || 'Гражданство по этой программе не предусмотрено.');
  else futureAnswer = 'Напрямую — нет. ' + (p.cit_note || 'Эта программа не ведёт к постоянному статусу, но открывает легальное пребывание и следующий шаг.');
  return [
    { q: 'Сколько стоит программа «' + p.title + '»?', a: 'Базовый бюджет входа «под ключ» — от ' + fmtMoney(p.budget) + ': инвестиция или взнос ' + fmtMoney(p.invest) + ', официальные сборы ' + fmtMoney(p.fees) + ', типичное сопровождение ' + fmtMoney(p.service) + '. Для семьи из двух взрослых и одного ребёнка ориентир — от ' + fmtMoney(total3) + '. Стоимость услуг конкретной компании уточняйте в её карточке.' },
    { q: 'Сколько времени занимает оформление?', a: 'Ориентировочный срок — ' + p.term_label + '. Он зависит от загрузки ведомств и качества подготовленного пакета документов.' },
    { q: 'Нужно ли жить в стране?', a: stayAnswer },
    { q: 'Ведёт ли программа к ПМЖ и гражданству?', a: futureAnswer },
    { q: 'Какие компании работают с этой программой?', a: coCount + ' компаний рейтинга заявляют работу в направлении «' + c.categories[p.cat].label + '» и по стране «' + p.country + '». Список с ценами и ссылками на официальные контакты собран на этой странице в блоке «Компании по направлению программы».' },
  ];
}

function staticTimeline(p) {
  const nodes = [];
  nodes.push('<div class="tl-node is-start"><span class="tl-year">Старт</span><b>' + esc(p.title) + '</b><small>подача заявки и получение статуса</small></div>');
  if (p.pmzh > 0 && p.pmzh !== 0) {
    nodes.push('<div class="tl-node"><span class="tl-year">+' + p.pmzh + ' ' + (p.pmzh === 1 ? 'год' : p.pmzh < 5 ? 'года' : 'лет') + '</span><b>ПМЖ</b><small>постоянное место жительства</small></div>');
  }
  if (p.cit === 0) {
    nodes.push('<div class="tl-node is-final"><span class="tl-year">Сразу</span><b>Гражданство</b><small>паспорт в рамках программы</small></div>');
  } else if (p.cit > 0) {
    nodes.push('<div class="tl-node is-final"><span class="tl-year">+' + p.cit + ' ' + (p.cit === 1 ? 'год' : p.cit < 5 ? 'года' : 'лет') + '</span><b>Гражданство</b><small>после выполнения условий проживания</small></div>');
  } else {
    nodes.push('<div class="tl-node is-muted"><span class="tl-year">—</span><b>Без гражданства</b><small>' + esc(p.cit_note || 'программа не ведёт к паспорту') + '</small></div>');
  }
  return '<div class="tl-static">' + nodes.join('') + '</div>';
}

function factsGrid(db, p) {
  const c = db.content;
  const cells = [];
  cells.push(['Бюджет входа', fmtMoney(p.budget), p.invest > 0 ? p.invest_label : 'без крупных инвестиций', 'wallet']);
  cells.push(['Официальные сборы', fmtMoney(p.fees), 'госпошлины и оформление', 'file']);
  cells.push(['Срок оформления', p.term_label, 'от старта до статуса', 'clock']);
  cells.push(['Проживание', c.stay[p.stay], p.stay_note || (p.stay === 'none' ? 'переезд не обязателен' : p.stay === 'full' ? 'нужно жить в стране' : 'небольшая доля года'), 'pin']);
  cells.push(['Семья', p.family ? 'Можно с семьёй' : 'Только заявитель', p.family ? 'супруг(а) и дети в одной заявке' : 'индивидуальная программа', 'users']);
  cells.push(['Доход', p.income > 0 ? fmtMoney(p.income) + ' / мес.' : 'Не требуется', p.income > 0 ? 'подтверждение дохода обязательно' : 'финансовый порог не установлен', 'trend']);
  return '<div class="facts-grid">' + cells.map(([k, v, s, ic]) =>
    '<div class="fact"><span class="fact-ic">' + icon(ic) + '</span><div><span class="fact-k">' + k + '</span><b class="fact-v">' + esc(v) + '</b><small class="fact-s">' + esc(s) + '</small></div></div>'
  ).join('') + '</div>';
}

function miniCalc(p) {
  return (
    '<div class="pcalc" data-pcalc="' + p.slug + '">' +
    '<div class="pcalc-controls">' +
    '<label class="check"><input type="checkbox" id="pc-spouse"><span>Супруг(а)</span></label>' +
    '<label class="field field-inline"><span>Дети</span><select id="pc-children"><option>0</option><option>1</option><option>2</option><option>3</option></select></label>' +
    '</div>' +
    '<div class="pcalc-out" id="pc-out" aria-live="polite"></div>' +
    '</div>'
  );
}

function logoBox(co, cls) {
  return '<span class="co-logo ' + (cls || '') + '"><span class="co-logo-fallback" aria-hidden="true">' + esc(co.name.trim().charAt(0).toUpperCase()) + '</span>' +
    '<img src="' + co.logo + '" alt="' + esc(co.name) + '" loading="lazy" onerror="this.style.display=\'none\'"></span>';
}

function compactCompanyRow(co) {
  const rating = co.rating > 0
    ? '<span class="co-mini-score">' + icon('star') + ' ' + co.rating.toFixed(1) + '</span><small>' + esc(co.ratingLabel) + '</small>'
    : '<span class="co-mini-norate">Нет оценки</span>';
  return '<div class="co-mini">' +
    '<a class="co-mini-logo" href="/kompanii/' + co.slug + '/">' + logoBox(co) + '</a>' +
    '<div class="co-mini-main"><a class="co-mini-name" href="/kompanii/' + co.slug + '/">' + esc(co.name) + '</a>' +
    '<span class="co-mini-facts">' + esc(co.priceLabel) + ' услуги · ' + esc(co.termLabel) + ' · ' + co.countryCount + ' стран</span></div>' +
    '<div class="co-mini-rate">' + rating + '</div>' +
    '<div class="co-mini-btns">' +
    '<a class="btn btn-ghost btn-sm" href="/kompanii/' + co.slug + '/">Профиль</a>' +
    '<a class="btn btn-primary btn-sm" href="' + esc(co.siteUrl) + '" target="_blank" rel="noopener nofollow">Связаться</a>' +
    '</div></div>';
}

// ---------- СТРАНИЦА ПРОГРАММЫ ----------
function renderProgram(db, p, variant) {
  const c = db.content;
  const catMeta = c.categories[p.cat];
  const crumbs = [
    { name: 'Главная', href: '/' },
    { name: catMeta.label, href: '/' + p.cat + '/' },
    { name: p.title, href: '/programma/' + p.slug + '/' },
  ];
  const reqChips = p.reqs.map((r) => '<span class="chip chip-static">' + esc(c.reqs[r] || r) + '</span>').join('');
  const similar = db.byCategory[p.cat].filter((x) => x.slug !== p.slug).slice(0, 4);
  const faq = programFaq(db, p);
  const providers = db.programProviders.get(p.slug) || [];

  const head =
    '<div class="wrap">' + C.breadcrumbs(crumbs) +
    '<header class="prog-head">' +
    '<div class="prog-head-main">' +
    '<div class="pcard-top">' + C.catBadge(c, p.cat) + C.ccChip(p.cc) +
    '<span class="pill">' + esc(p.region) + '</span><span class="pill">' + esc(p.type) + '</span></div>' +
    '<h1>' + esc(p.title) + '</h1>' +
    '<p class="lead">' + esc(p.summary) + '</p>' +
    '<div class="prog-cta">' +
    '<a class="btn btn-primary btn-lg" href="#providers">' + icon('users') + ' Компании (' + providers.length + ')</a>' +
    '<a class="btn btn-ghost" href="#calc">Рассчитать стоимость</a>' +
    '</div></div>' +
    '<aside class="score-card" aria-label="Оценка программы">' +
    '<div class="score-num">' + p.c.score.toFixed(1) + '<small>/10</small></div>' +
    '<div class="score-cap">Оценка программы</div>' +
    '<div class="score-rank">#' + p.rankCat + ' в направлении «' + esc(catMeta.label) + '»<br>#' + p.rank + ' в общем рейтинге программ</div>' +
    C.barsHtml(p) +
    '<a class="score-link" href="/metodika/">Как считается оценка ' + icon('arrow-up-right') + '</a>' +
    '</aside>' +
    '</header>' +
    '</div>';

  const main =
    '<div class="wrap">' +
    '<div class="prog-layout">' +
    '<div class="prog-content">' +

    '<section class="block" id="providers"><h2>Компании по направлению программы</h2>' +
    '<p class="block-sub">Сервисы из рейтинга, которые работают с направлением «' + esc(catMeta.label) + '» и страной «' + esc(p.country) + '». Список справочный — условия и цены уточняйте у компании напрямую.</p>' +
    (providers.length ? '<div class="co-mini-list">' + providers.map(compactCompanyRow).join('') + '</div>' : '<p class="note">По открытым профилям компаний точных совпадений не нашлось — откройте общий рейтинг и уточните страну напрямую.</p>') +
    '</section>' +

    '<section class="block" id="facts"><h2>Ключевые параметры</h2>' + factsGrid(db, p) + '</section>' +

    '<section class="block" id="benefits"><h2>Что даёт программа</h2>' + C.checklist(p.benefits) + '</section>' +

    '<section class="block" id="reqs"><h2>Требования</h2>' +
    '<div class="fchips fchips-wrap">' + reqChips + '</div>' +
    (p.income > 0 ? '<p class="note">Потребуется подтвердить доход от ' + fmtMoney(p.income) + ' в месяц (выписки, договоры, справки).</p>' : '') +
    (p.invest > 0 ? '<p class="note">Инвестиция или взнос: ' + esc(p.invest_label || fmtMoney(p.invest)) + '.</p>' : '') +
    '</section>' +

    '<section class="block" id="calc"><h2>Калькулятор стоимости</h2>' +
    '<p class="block-sub">Отметьте состав семьи — посчитаем ориентировочный бюджет «под ключ».</p>' +
    miniCalc(p) +
    '</section>' +

    '<section class="block" id="path"><h2>Путь к паспорту</h2>' + staticTimeline(p) +
    (p.cit_note ? '<p class="note">' + esc(p.cit_note) + '.</p>' : '') +
    '<p class="block-sub">Подробный таймлайн по всем программам — в <a href="/kalkulyatory/#path-tab">калькуляторе «Путь к паспорту»</a>.</p>' +
    '</section>' +

    '<section class="block" id="process"><h2>Как проходит оформление через сервис</h2>' +
    '<ol class="steps steps-compact">' + c.home.steps.map((s) => '<li class="step"><span class="step-n">' + s.n + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></li>').join('') + '</ol>' +
    '</section>' +

    '<section class="block" id="faq"><h2>Вопросы и ответы</h2>' + C.faqList(faq) + '</section>' +

    '</div>' +
    '<aside class="prog-aside">' +
    '<div class="aside-card">' +
    '<span class="sec-eyebrow">Независимый подбор</span>' +
    '<h3>Нужна программа под вашу ситуацию?</h3>' +
    '<p>Ответьте на 6 вопросов подборщика или оставьте запрос — сравните программы и исполнителей до обращения.</p>' +
    '<a class="btn btn-primary" href="/kalkulyatory/#quiz">Пройти подбор</a>' +
    '<ul class="aside-list">' +
    '<li>' + icon('check') + ' 44 программы с открытой методикой</li>' +
    '<li>' + icon('check') + ' 19 независимых компаний</li>' +
    '<li>' + icon('check') + ' Прямые ссылки на контакты сервисов</li>' +
    '</ul></div>' +
    '<div class="aside-links">' +
    '<h4>Навигация по странице</h4>' +
    '<a href="#providers">Компании</a><a href="#facts">Ключевые параметры</a><a href="#benefits">Что даёт программа</a><a href="#reqs">Требования</a><a href="#calc">Калькулятор стоимости</a><a href="#path">Путь к паспорту</a><a href="#faq">Вопросы и ответы</a>' +
    '</div>' +
    '</aside>' +
    '</div>' +

    (similar.length
      ? '<section class="block block-similar" id="similar"><h2>Другие программы: ' + esc(catMeta.label) + '</h2><div class="grid-cards grid-4">' +
        similar.map((x) => C.programCard(db, x)).join('') + '</div>' +
        '<p class="tbl-note"><a href="/' + p.cat + '/">Все компании и программы направления «' + esc(catMeta.label) + '» →</a></p></section>'
      : '') +
    '</div>';

  const cmpBar = '<div class="cmp-bar" id="cmp-bar" hidden>' +
    '<div class="cmp-info"><b>Сравнение:</b> <span id="cmp-count">0</span> из 4</div>' +
    '<button type="button" class="btn btn-primary btn-sm" id="cmp-open">Сравнить</button>' +
    '<button type="button" class="icon-btn" id="cmp-clear" aria-label="Очистить сравнение">×</button>' +
    '</div>';
  const html = head + main + cmpBar + C.compareDialog(db);

  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: p.title,
    serviceType: switchForm(p.cat),
    description: p.summary,
    areaServed: p.country,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: p.budget,
      description: 'Ориентировочный бюджет входа «под ключ»: инвестиция или депозит, сборы и типичное сопровождение',
      url: absUrl(db, '/programma/' + p.slug + '/'),
    },
  };

  return layout(db, {
    path: '/programma/' + p.slug + '/',
    title: p.title + ' — условия, стоимость и компании в 2026 | ' + c.site.name,
    description: p.title + ': ' + p.summary + ' Бюджет от ' + fmtMoney(p.budget) + ', срок — ' + p.term_label + '. Оценка программы ' + p.c.score.toFixed(1) + '/10 и список компаний для оформления.',
    bodyClass: 'page-program',
    layoutVariant: variant || 'table',
    html,
    data: clientData(db),
    jsonld: [orgLd(db), breadcrumbLd(db, crumbs), faqLd(faq), serviceLd],
  });
}

// ---------- КАТАЛОГ КОМПАНИЙ ----------
function renderCompaniesPage(db, variant) {
  if (variant === 'exnode') return require('./exnode-page').renderExnode(db, { cat: 'vnzh', path: '/kompanii/' });
  const c = db.content;
  const list = db.providers;
  const crumbs = [{ name: 'Главная', href: '/' }, { name: 'Компании', href: '/kompanii/' }];
  const faq = [
    { q: 'Сколько компаний в общем рейтинге?', a: list.length + ' компаний, которые помогают с ВНЖ, ПМЖ, гражданством, визами, юридическим и сопутствующим сопровождением. Для каждой собран полный профиль: все услуги, теги, страны работы, цена и срок «от».' },
    { q: 'Как искать компанию под конкретную страну?', a: 'Начните вводить страну в строку поиска (например, «Вануату», «Турция» или «ОАЭ») или выберите её в выпадающем списке стран. Фильтр проверяет полный список юрисдикций каждого сервиса — до 177 стран.' },
    { q: 'Почему цена указана «от»?', a: 'Стоимость сопровождения зависит от основания для статуса, количества заявителей и сложности проверки происхождения средств. Цифра «от» — стартовая цена услуги по данным компании; дополнительно оплачиваются госпошлины и инвестиция, если она требуется.' },
    { q: 'Площадка продвигает какую-то одну компанию?', a: 'Нет. Все сервисы, включая MaFirma, размещены как самостоятельные участники. Кнопка «Связаться» ведёт на официальный контакт или сайт самой компании, а не на посредника.' },
  ];

  const seoPoints = [
    ['Сверяйте состав услуги', '«Под ключ» у одного сервиса означает только подачу документов, у другого — переводы, апостиль, открытие счёта, аренду адреса и продление. Просите письменную смету.'],
    ['Разделяйте сборы и вознаграждение', 'Государственные пошлины, депозит и инвестиция платятся в пользу государства или фонда. Вознаграждение компании должно быть выделено отдельной строкой договора.'],
    ['Проверяйте опыт с вашим кейсом', 'Гражданство заявителя, санкционные ограничения, несовершеннолетние дети и источник дохода напрямую влияют на то, возьмётся ли компания за вашу заявку.'],
    ['Уточняйте условия при отказе', 'Заранее зафиксируйте в договоре, какая часть предоплаты возвращается при отказе ведомства и какие расходы считаются понесёнными.'],
  ];

  const html =
    '<div class="wrap">' + C.breadcrumbs(crumbs) +
    '<header class="page-head">' +
    '<span class="eyebrow">' + icon('users') + ' Полный каталог · ' + list.length + ' компаний</span>' +
    '<h1>Исполнители по ВНЖ, ПМЖ, гражданству и визам — каталог</h1>' +
    '<p class="lead">Все 19 сервисов рейтинга с сопоставимыми условиями: стоимость сопровождения, срок оформления, страны работы и оценки клиентов.</p>' +
    '</header></div>' +
    C.companyRatingBlock(db, {
      id: 'companies',
      variant,
      eyebrow: 'Рейтинг сервисов',
      title: 'Все компании списка',
      sub: 'Порядок по умолчанию — редакционная позиция. Сортировка по оценке ставит сервисы с рейтингом выше тех, у кого оценки пока нет.',
    }) +
    '<section class="section soft" aria-labelledby="tips-h"><div class="wrap">' +
    '<div class="sec-head"><div><span class="sec-eyebrow">Перед договором</span>' +
    '<h2 class="sec-title" id="tips-h">Как сравнивать предложения компаний</h2></div></div>' +
    '<div class="guide-grid">' + seoPoints.map(([h, t], i) =>
      '<article class="guide-card"><span class="guide-n">0' + (i + 1) + '</span><h3>' + esc(h) + '</h3><p>' + esc(t) + '</p></article>'
    ).join('') + '</div>' +
    '</div></section>' +
    '<section class="section"><div class="wrap wrap-narrow"><div class="sec-head center"><div><span class="sec-eyebrow">FAQ</span><h2 class="sec-title">Частые вопросы о компаниях</h2></div></div>' +
    C.faqList(faq) + '</div></section>';

  return layout(db, {
    path: '/kompanii/',
    title: 'Компании по оформлению ВНЖ, ПМЖ и гражданства — все ' + list.length + ' сервисов | ' + c.site.name,
    description: 'Полный список компаний для оформления ВНЖ, ПМЖ, гражданства и виз: цены от, сроки, услуги, страны работы, оценки и официальные контакты.',
    bodyClass: 'page-companies',
    layoutVariant: variant || db.layoutVariant || 'table',
    viewBar: true,
    html,
    jsonld: [
      orgLd(db),
      breadcrumbLd(db, crumbs),
      faqLd(faq),
      {
        '@context': 'https://schema.org', '@type': 'ItemList', name: 'Каталог исполнителей по ВНЖ, ПМЖ и гражданству',
        itemListElement: list.map((co, i) => ({ '@type': 'ListItem', position: i + 1, name: co.name, url: absUrl(db, '/kompanii/' + co.slug + '/') })),
      },
    ],
  });
}

// ---------- ПРОФИЛЬ КОМПАНИИ ----------
function renderCompanyProfile(db, co, variant) {
  if (variant === 'exnode') return require('./exnode-page').renderExnodeProfile(db, co);
  const c = db.content;
  const revs = db.reviewsByProvider[co.slug] || [];
  const catNames = co.cats.map((k) => c.categories[k].label);
  const crumbs = [
    { name: 'Главная', href: '/' },
    { name: 'Компании', href: '/kompanii/' },
    { name: co.name, href: '/kompanii/' + co.slug + '/' },
  ];
  const faq = [
    { q: 'Сколько стоят услуги ' + co.name + '?', a: 'Стартовая цена сопровождения — ' + co.priceLabel.toLowerCase().indexOf('по запросу') === 0 ? co.priceLabel + '. Точная стоимость рассчитывается по запросу после разбора ситуации.' : co.priceLabel + '. Итог зависит от основания, числа заявителей и дополнительных услуг; госпошлины и инвестиция, как правило, оплачиваются отдельно.' },
    { q: 'Какие сроки оформления у компании?', a: 'В профиле указан ориентир «' + co.termLabel + '». Фактический срок зависит от страны, программы и скорости сбора документов со стороны заявителя.' },
    { q: 'С какими странами работает ' + co.name + '?', a: 'По данным профиля — ' + co.countryCount + ' стран. Полный список с фильтром по названию размещён на этой странице в разделе «Страны работы».' },
    { q: 'Как напрямую связаться с ' + co.name + '?', a: 'Нажмите кнопку «' + (co.contactLabel || 'Перейти на сайт') + '» в карточке контактов — откроется официальный ресурс компании в новой вкладке. Портал не передаёт ваши контакты компании автоматически.' },
  ];

  const head =
    '<div class="wrap">' + C.breadcrumbs(crumbs) +
    '<section class="co-profile-top">' +
    '<div class="co-profile-hero">' +
    '<div class="co-profile-badges">' +
    '<span class="pill pill-rank">#' + co.rank + ' в рейтинге</span>' +
    co.cats.map((k) => '<a class="badge badge-cat cat-' + k + '" href="/' + k + '/">' + esc(c.categories[k].label) + '</a>').join('') +
    '</div>' +
    '<div class="co-profile-title-row">' + logoBox(co, 'co-logo-lg') +
    '<div><h1>' + esc(co.name) + '</h1><div class="co-tags co-tags-lg">' + co.tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div></div></div>' +
    '<p class="co-about">' + esc(co.about) + '</p>' +
    '<div class="co-facts co-facts-4">' +
    '<div><dt>Стоимость сопровождения</dt><dd>' + esc(co.priceLabel) + '</dd></div>' +
    '<div><dt>Срок оформления</dt><dd>' + esc(co.termLabel) + '</dd></div>' +
    '<div><dt>География услуг</dt><dd>' + co.countryCount + ' ' + C.plural(co.countryCount, 'страна', 'страны', 'стран') + '</dd></div>' +
    '<div><dt>Направления</dt><dd>' + esc(catNames.join(', ')) + '</dd></div>' +
    '</div>' +
    '</div>' +
    '<aside class="co-contact-card">' +
    (co.rating > 0
      ? '<a class="co-contact-rate" href="#reviews"><b>' + co.rating.toFixed(1) + '</b><span>' + icon('star') + ' ' + esc(co.ratingLabel) + '<small>' + revs.length + ' ' + C.plural(revs.length, 'отзыв клиента', 'отзыва клиентов', 'отзывов клиентов') + '</small></span></a>'
      : '<a class="co-contact-rate is-none" href="#reviews"><b>—</b><span>Нет общей оценки<small><u>' + revs.length + ' отзывов клиентов</u></small></span></a>') +
    '<a class="btn btn-primary btn-lg co-contact-btn" href="' + esc(co.siteUrl) + '" target="_blank" rel="noopener nofollow">' + esc(co.contactLabel || 'Перейти на сайт') + ' ' + icon('arrow-up-right') + '</a>' +
    '<a class="btn btn-ghost btn-sm co-contact-btn" href="#similar">Смотреть другие компании</a>' +
    '<p class="co-contact-note">' + icon('shield') + ' Прямая ссылка на официальный контакт сервиса. Портал не является представителем или агентом компании.</p>' +
    '</aside>' +
    '</section></div>';

  const dirCards = Object.entries(c.categories).map(([k, m]) => {
    const on = co.cats.includes(k);
    return on
      ? '<a class="dir-card is-on" href="/' + k + '/"><b>' + esc(m.label) + '</b><small>Услуга заявлена · смотреть компании →</small></a>'
      : '<div class="dir-card is-off"><b>' + esc(m.label) + '</b><small>В профиле не заявлено</small></div>';
  }).join('');

  const body =
    '<div class="wrap">' +
    '<div class="prog-layout">' +
    '<div class="prog-content">' +

    '<section class="block" id="services"><h2>Услуги компании (' + co.services.length + ')</h2>' +
    '<p class="block-sub">Полный перечень услуг, заявленных в профиле сервиса.</p>' +
    '<div class="srv-grid">' + co.services.map((s, i) =>
      '<div class="srv-item"><span class="srv-n">' + String(i + 1).padStart(2, '0') + '</span><span>' + esc(s.title) + '</span></div>'
    ).join('') + '</div></section>' +

    reviewsSection(db, co) +

    (co.strengths && co.strengths.length
      ? '<section class="block" id="advantages"><h2>Особенности и подходы</h2>' + C.checklist(co.strengths) + '</section>'
      : '') +

    '<section class="block" id="directions"><h2>Направления статусов</h2>' +
    '<div class="dir-grid">' + dirCards + '</div></section>' +

    '<section class="block" id="countries"><h2>Страны работы (' + co.countryCount + ')</h2>' +
    '<p class="block-sub">Нажмите на страну в фильтре или введите название — список отфильтруется мгновенно.</p>' +
    '<label class="fsearch co-country-filter">' + icon('search') + '<input type="search" id="co-country-q" placeholder="Найти страну: Португалия, Вануату, ОАЭ…" aria-label="Фильтр стран компании" autocomplete="off"></label>' +
    '<div class="country-grid is-collapsed" id="co-country-grid">' +
    co.countries.map((x) => '<span class="country-pill" data-cname="' + esc(x.name.toLowerCase()) + '"><i aria-hidden="true">' + x.flag + '</i>' + esc(x.name) + '</span>').join('') +
    '</div>' +
    '<div class="country-actions"><button type="button" class="btn btn-ghost btn-sm" id="co-country-more">Показать все ' + co.countryCount + ' стран</button><span class="tbl-note" id="co-country-count" style="margin:0"></span></div>' +
    '</section>' +

    '<section class="block" id="programs"><h2>Программы по направлениям и странам компании</h2>' +
    '<p class="block-sub">Подборка из нашего каталога по направлениям услуг и географии сервиса' + (co.programCount > co.programs.length ? ' — первые ' + co.programs.length + ' из ' + co.programCount : '') + '. Оформление конкретной программы уточняйте у компании.</p>' +
    (co.programs.length
      ? '<div class="grid-cards">' + co.programs.slice(0, 3).map((p) => C.programCard(db, p)).join('') + '</div>'
      : '<p class="note">По публичному профилю точных совпадений с каталогом программ нет — уточните доступные страны напрямую у сервиса.</p>') +
    '</section>' +

    '<section class="block" id="similar"><h2>Другие компании в этих направлениях</h2>' +
    '<div class="co-mini-list">' + similarProviders(db, co).map(compactCompanyRow).join('') + '</div>' +
    '<p class="tbl-note"><a href="/kompanii/">Вернуться к полному рейтингу компаний →</a></p>' +
    '</section>' +

    '<section class="block" id="faq"><h2>Частые вопросы о ' + esc(co.name) + '</h2>' + C.faqList(faq) + '</section>' +

    '</div>' +
    '<aside class="prog-aside">' +
    '<div class="aside-card">' +
    '<span class="sec-eyebrow">Быстрые факты</span>' +
    '<h3>' + esc(co.name) + '</h3>' +
    '<ul class="aside-list">' +
    '<li>' + icon('check') + ' Услуг в профиле: ' + co.services.length + '</li>' +
    '<li>' + icon('check') + ' Стран работы: ' + co.countryCount + '</li>' +
    '<li>' + icon('check') + ' Цена сопровождения: ' + esc(co.priceLabel) + '</li>' +
    '<li>' + icon('check') + ' Срок: ' + esc(co.termLabel) + '</li>' +
    '</ul></div>' +
    '<div class="aside-links"><h4>Разделы профиля</h4>' +
    '<a href="#services">Услуги (' + co.services.length + ')</a><a href="#reviews">Отзывы клиентов (' + revs.length + ')</a><a href="#advantages">Особенности</a><a href="#countries">Страны работы</a><a href="#programs">Программы</a><a href="#similar">Альтернативы</a>' +
    '</div>' +
    '</aside></div></div>';

  const html = head + body;

  const orgProfile = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': absUrl(db, '/kompanii/' + co.slug + '/') + '#organization',
    name: co.name,
    url: co.siteUrl,
    logo: absUrl(db, co.logo),
    sameAs: [co.siteUrl],
    description: co.about,
  };
  if (co.rating > 0 && co.reviews > 0) {
    orgProfile.aggregateRating = {
      '@type': 'AggregateRating', ratingValue: co.rating, bestRating: 5, ratingCount: co.reviews,
    };
  }

  return layout(db, {
    path: '/kompanii/' + co.slug + '/',
    title: co.name + ' — отзывы, услуги, цены и страны работы 2026 | ' + c.site.name,
    description: co.name + ': услуги по направлениям ' + catNames.join(', ') + '. Цена ' + co.priceLabel + ', срок ' + co.termLabel + ', стран работы ' + co.countryCount + '. Полный профиль и официальный контакт.',
    bodyClass: 'page-company-profile',
    layoutVariant: variant || 'table',
    html,
    jsonld: [orgLd(db), breadcrumbLd(db, crumbs), faqLd(faq), orgProfile],
  });
}

function starsRow(n) {
  let s = '';
  for (let i = 1; i <= 5; i++) s += '<span class="st' + (i <= n ? ' on' : '') + '">' + icon('star') + '</span>';
  return '<span class="stars" aria-label="' + n + ' из 5">' + s + '</span>';
}

function reviewsSection(db, co) {
  const revs = db.reviewsByProvider[co.slug] || [];
  if (!revs.length) return '';
  const cnt = { 5: 0, 4: 0, 3: 0 };
  revs.forEach((r) => { cnt[r.rating] = (cnt[r.rating] || 0) + 1; });
  const avg = (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1);
  return (
    '<section class="block" id="reviews" data-rev-root>' +
    '<div class="rev-title-row"><h2>Отзывы клиентов — ' + revs.length + '</h2><span class="demo-pill" title="Демонстрационные тексты для прототипа интерфейса">Демо-контент прототипа</span></div>' +
    '<div class="rev-summary">' +
    '<div class="rev-avg"><b>' + avg + '</b><div>' + starsRow(5) + '<small>Средняя по показанным ' + revs.length + ' отзывам</small></div></div>' +
    '<div class="fchips rev-filters" role="group" aria-label="Фильтр отзывов по оценке">' +
    '<button type="button" class="chip is-active" data-rev-star="all">Все ' + revs.length + '</button>' +
    (cnt[5] ? '<button type="button" class="chip" data-rev-star="5">5★ ' + cnt[5] + '</button>' : '') +
    (cnt[4] ? '<button type="button" class="chip" data-rev-star="4">4★ ' + cnt[4] + '</button>' : '') +
    (cnt[3] ? '<button type="button" class="chip" data-rev-star="3">3★ ' + cnt[3] + '</button>' : '') +
    '</div></div>' +
    '<div class="reviews-list is-collapsed">' + revs.map((r, i) =>
      '<article class="rev-card" data-rating="' + r.rating + '">' +
      '<div class="rev-head"><div class="rev-author"><span class="rev-ava">' + esc(r.author.charAt(0).toUpperCase()) + '</span><div><b>' + esc(r.author) + '</b><small>' + esc(r.date) + '</small></div></div>' +
      '<div class="rev-meta">' + starsRow(r.rating) + '<span class="rev-tag">' + esc(r.tag || 'ВНЖ') + '</span></div></div>' +
      '<p>' + esc(r.text) + '</p></article>'
    ).join('') + '</div>' +
    '<div class="rev-more-wrap"><button type="button" class="btn btn-ghost" data-rev-more>Показать ещё отзывы</button></div>' +
    '</section>'
  );
}

function similarProviders(db, co) {
  return db.providers
    .filter((x) => x.slug !== co.slug)
    .map((x) => {
      const sharedCats = x.cats.filter((k) => co.cats.includes(k)).length;
      const sharedCountries = x.countryNames.slice(0, 60).filter((n) => co.countryNames.includes(n)).length;
      return { x, score: sharedCats * 10 + sharedCountries };
    })
    .sort((a, b) => b.score - a.score || a.x.rank - b.x.rank)
    .slice(0, 4)
    .map((s) => s.x);
}

// ---------- КАЛЬКУЛЯТОРЫ ----------
function renderCalculators(db, variant) {
  const c = db.content;
  const crumbs = [{ name: 'Главная', href: '/' }, { name: 'Калькуляторы', href: '/kalkulyatory/' }];
  const faq = [
    { q: 'Как посчитать стоимость программы с семьёй?', a: 'Во вкладке «Стоимость программы» выберите программу, отметьте супруга и детей — калькулятор сложит инвестицию или взнос, официальные сборы, типичное сопровождение и доплаты за членов семьи.' },
    { q: 'Как работает калькулятор «Бюджет услуг и сборов»?', a: 'Введите стоимость услуг выбранной компании, количество заявителей, сборы на одного человека и дополнительные расходы — вы получите общую смету и стоимость на одного заявителя в выбранной валюте (USD, EUR, GBP, AED или RUB).' },
    { q: 'Как работает подбор программы?', a: 'Ответьте на 6 вопросов о цели, бюджете, готовности к переезду, семье и срочности. Алгоритм оценивает каждую из 44 программ и показывает топ-5 с процентом совпадения.' },
    { q: 'Что показывает «Путь к паспорту»?', a: 'Таймлайн до ПМЖ и гражданства по выбранной программе: через сколько лет после старта вы получите постоянный статус и паспорт при выполнении условий страны.' },
  ];
  const html =
    '<div class="wrap">' + C.breadcrumbs(crumbs) +
    '<header class="page-head">' +
    '<span class="eyebrow">' + icon('calc') + ' Инструменты портала</span>' +
    '<h1>Калькуляторы ВНЖ, ПМЖ, гражданства и виз</h1>' +
    '<p class="lead">Четыре бесплатных инструмента: смета по конкретной программе, расчёт бюджета с услугами выбранной компании, подбор программы под вашу ситуацию и таймлайн до паспорта.</p>' +
    '</header></div>' +
    C.calcBlock().replace(' id="calc-app"', '') +
    '<section class="section"><div class="wrap wrap-narrow"><div class="sec-head center"><div><span class="sec-eyebrow">FAQ</span><h2 class="sec-title">Частые вопросы о калькуляторах</h2></div></div>' + C.faqList(faq) + '</div></section>' +
    C.leadSection(c, { source: '/kalkulyatory/' });

  return layout(db, {
    path: '/kalkulyatory/',
    title: 'Калькуляторы ВНЖ, ПМЖ и гражданства — стоимость, бюджет и подбор | ' + c.site.name,
    description: 'Калькулятор стоимости ВНЖ с семьёй, калькулятор бюджета услуг и сборов в 5 валютах, подбор программы по 6 параметрам и таймлайн до гражданства.',
    bodyClass: 'page-calc',
    layoutVariant: variant || 'table',
    html,
    data: clientData(db),
    jsonld: [orgLd(db), breadcrumbLd(db, crumbs), faqLd(faq)],
  });
}

// ---------- МЕТОДИКА ----------
function renderMethodology(db, variant) {
  const c = db.content;
  const m = c.methodology;
  const crumbs = [{ name: 'Главная', href: '/' }, { name: 'Методика рейтинга', href: '/metodika/' }];

  const crit = m.criteria.map((cr) =>
    '<div class="crit-card"><div class="crit-head"><b>' + esc(cr.name) + '</b><span class="crit-w">' + cr.weight + '%</span></div>' +
    '<p>' + esc(cr.text) + '</p><div class="crit-bar"><i style="width:' + cr.weight * 4 + '%"></i></div></div>'
  ).join('');

  const rows = db.ranked.map((p, i) =>
    '<tr><td class="t-rank">' + (i + 1) + '</td>' +
    '<td class="t-name"><a href="/programma/' + p.slug + '/">' + esc(p.title) + '</a><small>' + esc(c.categories[p.cat].label) + ' · ' + esc(p.country) + '</small></td>' +
    '<td>' + p.c.access.toFixed(1) + '</td><td>' + p.c.speed.toFixed(1) + '</td><td>' + p.c.freedom.toFixed(1) + '</td><td>' + p.c.family.toFixed(1) + '</td><td>' + p.c.future.toFixed(1) + '</td>' +
    '<td class="t-score"><b>' + p.c.score.toFixed(1) + '</b></td></tr>'
  ).join('');

  const coRows = db.providers.map((co) =>
    '<tr><td class="t-rank">' + co.rank + '</td>' +
    '<td class="t-name"><a href="/kompanii/' + co.slug + '/">' + esc(co.name) + '</a></td>' +
    '<td>' + (co.rating > 0 ? co.rating.toFixed(1) + ' · ' + esc(co.ratingLabel) : 'Нет оценки') + '</td>' +
    '<td>' + esc(co.priceLabel) + '</td><td>' + esc(co.termLabel) + '</td><td>' + co.countryCount + '</td></tr>'
  ).join('');

  const html =
    '<div class="wrap">' + C.breadcrumbs(crumbs) +
    '<header class="page-head">' +
    '<span class="eyebrow">' + icon('shield') + ' Открытая методика</span>' +
    '<h1>' + esc(m.h1) + '</h1>' +
    '<p class="lead">' + esc(m.lead) + '</p>' +
    '</header>' +
    '<section class="block" id="companies-method">' +
    '<div class="prose"><p>' + esc(m.companyText) + '</p></div>' +
    '<div class="table-wrap"><table class="tbl"><thead><tr><th>№</th><th>Компания</th><th>Оценка клиентов</th><th>Цена от</th><th>Срок от</th><th>Стран</th></tr></thead><tbody>' + coRows + '</tbody></table></div>' +
    '</section>' +
    '<section class="section" id="programs-method"><div class="sec-head"><div><span class="sec-eyebrow">Рейтинг программ</span><h2 class="sec-title">Как оцениваются программы</h2></div></div>' +
    '<div class="crit-grid">' + crit + '</div>' +
    '<div class="formula-box"><span class="sec-eyebrow light">Формула</span>' +
    '<p class="formula">0,25 × Доступность + 0,20 × Скорость + 0,20 × Свобода + 0,10 × Семья + 0,25 × Перспектива</p>' +
    '<p class="formula-note">' + esc(m.formulaNote) + '</p></div>' +
    '<div class="sec-head"><div><span class="sec-eyebrow">Полная таблица</span>' +
    '<h2 class="sec-title">Рейтинг всех ' + db.ranked.length + ' программ</h2>' +
    '<p class="sec-sub">Оценки по каждому критерию и итоговый балл — от 0 до 10.</p></div></div>' +
    '<div class="table-wrap"><table class="tbl tbl-method"><thead><tr><th>№</th><th>Программа</th><th>Доступ.</th><th>Скор.</th><th>Свобода</th><th>Семья</th><th>Персп.</th><th>Итог</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</section></div>' +
    C.leadSection(c, { source: '/metodika/' });

  return layout(db, {
    path: '/metodika/',
    title: m.title,
    description: m.description,
    bodyClass: 'page-method',
    layoutVariant: variant || 'table',
    html,
    jsonld: [orgLd(db), breadcrumbLd(db, crumbs)],
  });
}

// ---------- 404 ----------
function renderNotFound(db) {
  const html =
    '<div class="wrap"><div class="notfound">' +
    '<span class="notfound-code">404</span>' +
    '<h1>Страница не найдена</h1>' +
    '<p>Возможно, адрес изменился. Начните с рейтинга компаний или каталога программ.</p>' +
    '<div class="prog-cta"><a class="btn btn-primary" href="/kompanii/">Рейтинг компаний</a><a class="btn btn-ghost" href="/">На главную</a></div>' +
    '</div></div>';
  return layout(db, {
    path: '/404',
    layoutVariant: 'exnode',
    title: 'Страница не найдена | ' + db.content.site.name,
    description: 'Страница не найдена. Перейдите к рейтингу компаний и программ ВНЖ, ПМЖ, гражданства и виз.',
    robots: 'noindex, follow',
    bodyClass: 'page-404',
    html,
  });
}

module.exports = { renderProgram, renderCompaniesPage, renderCompanyProfile, renderCalculators, renderMethodology, renderNotFound };
