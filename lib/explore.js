'use strict';

const { layout, esc } = require('./ui');
const { breadcrumbLd, faqLd, orgLd } = require('./pages');
const { GUIDES, FAQ, FAQ_CATS } = require('./explore-data');

const COUNTRY_SLUGS = {
  'ОАЭ': 'oae', 'Португалия': 'portugaliya', 'Испания': 'ispaniya', 'Греция': 'gretsiya',
  'Кипр': 'kipr', 'Турция': 'turtsiya', 'Черногория': 'chernogoriya', 'Грузия': 'gruziya',
  'Сербия': 'serbiya', 'Малайзия': 'malayziya', 'Таиланд': 'tailand', 'Индонезия': 'indoneziya',
  'США': 'ssha', 'Канада': 'kanada', 'Австралия': 'avstraliya', 'Великобритания': 'velikobritaniya',
  'Швейцария': 'shveytsariya', 'Парагвай': 'paragvay', 'Панама': 'panama', 'Мексика': 'meksika',
  'Уругвай': 'urugvay', 'Вануату': 'vanuatu', 'Доминика': 'dominika', 'Сент-Китс и Невис': 'sent-kits',
  'Антигуа и Барбуда': 'antigua', 'Гренада': 'grenada', 'Сент-Люсия': 'sent-lyusiya',
  'Мальта': 'malta', 'Аргентина': 'argentina', 'Германия': 'germaniya',
};

const COUNTRY_NOTES = {
  'ОАЭ': 'Популярная модель — золотая виза на 10 лет и статус для собственника бизнеса. Обязательного проживания для сохранения ряда инвестиционных статусов нет, но при смене налогового резидентства дни и наличие жилья важны.',
  'Португалия': 'Сочетание программ по пассивному доходу (D7), цифровых кочевников и инвестиционного золотого ВНЖ через фонды. Многие программы закладывают горизонт 5 лет до ПМЖ и 5–7 лет до паспорта с учётом действующего закона.',
  'Испания': 'Варианты для удалёнщиков (Digital Nomad), финансово независимых заявителей и инвесторов. Для выхода на паспорт важна длительная непрерывность проживания внутри страны.',
  'Греция': 'Известна программой ВНЖ за недвижимость с минимальными требованиями к числу дней пребывания: карта удобна для отдыха, но путь к гражданству требует фактической жизни в стране и языка.',
  'Кипр': 'Развивает сценарии постоянного ВНЖ через инвестиции в недвижимость и бизнес, а также рабочие и семейные категории. Кипр вне полного Шенгена — проверяйте режим поездок отдельно.',
  'Турция': 'Массовые программы связаны с покупкой недвижимости (короткий ВНЖ собственника с нюансами по районам) и гражданством через инвестиции с фиксированным сроком удержания актива.',
  'Черногория': 'Балканская практика через открытие компании (doo) и работу в ней или владение недвижимостью. ПМЖ накапливается постепенно и требует продлений.',
  'Грузия': 'Доступный порог для предпринимателей (индивидуальный предприниматель с малым налоговым режимом и ВНЖ), инвесторов в недвижимость и пассивный доход. Безвизовые договоры не отменяют правила ВНЖ.',
  'Сербия': 'Понятный маршрут для предпринимателей и владельцев недвижимости: единое разрешение на проживание и работу (единое посредование) с возможностью семейного переезда.',
  'Малайзия': 'Известна программами для долгосрочного проживания (MM2H) и профессиональных проходов для владельцев бизнеса и высококвалифицированных специалистов.',
  'Таиланд': 'Модели долгосрочного пребывания (включая программы LTR и национальные визы) подходят удалёнщикам, высокодоходным специалистам и пенсионерам с разным уровнем бюджета.',
  'Индонезия': 'Особенно популярны визы для цифровых кочевников (Bali remote worker / E33G) и второго дома с подтверждённым доходом — важно разделять отдых и трудовую деятельность на местном рынке.',
  'США': 'Профессиональные и бизнес-категории (L-1, E-2 при наличии договора о торговле — проверяйте применимость к вашему гражданству, EB-5 для инвесторов). Смена иммиграционного статуса идёт строго по национальным правилам USCIS.',
  'Канада': 'Иммиграция через отбор баллов (Express Entry), провинциальные программы (PNP) и учёбу/работу с последующим накоплением баллов на ПМЖ. Апостиль принимается с 2024 года.',
  'Австралия': 'Бальная система, спонсорство работодателем и визы для бизнеса и талантов. Переезд требует тщательной проверки профессии в списках и подтверждения квалификации.',
  'Великобритания': 'Виза высококвалифицированного специалиста (Skilled Worker) со спонсорством, Global Talent и инновационные треки. Система накопления прав на бессрочный статус (ILR) строго проверяет отсутствия.',
  'Швейцария': 'Строгие квоты и лаккские правила (квотирование третьих стран), но высокий потенциал для крупных работодателей и финансово независимых заявителей с договорным налогообложением в отдельных кантонах.',
  'Парагвай': 'Латиноамериканская модель с относительно мягким цензом резидентства: временная резиденция через документы и доход с переходом к постоянной при соблюдении визитов и местного закона.',
  'Панама': 'Несколько каналов: Friendly Nations (связь с экономической активностью или профессией), пенсионная программа Pensionado и инвестиционные опции через недвижимость.',
  'Мексика': 'Временная резиденция (Residente Temporal) через доход/накопления или трудовой контракт оформляется через мексиканское консульство за рубежом с последующей выдачей карты внутри страны.',
  'Уругвай': 'Прозрачный порядок легализации для латиноамериканцев и иностранцев с подтверждённым доходом; важно наличие легализованной справки о несудимости и справки о вакцинации/медосмотра.',
  'Вануату': 'Программа гражданства через взнос (DSP) оформляется относительно быстро по международным меркам после обязательной проверки благонадёжности. Паспорт не даёт права на Шенген — проверяйте актуальный визовый режим ЕС.',
  'Доминика': 'Классическая карибская программа гражданства за инвестиции через безвозвратный взнос или недвижимость с обязательным due diligence на всех взрослых членов семьи.',
  'Сент-Китс и Невис': 'Одна из старейших программ гражданства за инвестиции: сменялись взнос в фонд, одобренная недвижимость и квалифицированные предложения. Регулярно пересматриваются безвизовые договорённости.',
  'Антигуа и Барбуда': 'Карибское гражданство за инвестиции с понятным правилом пребывания после выдачи паспорта (минимальные дни в течение первых 5 лет) и возможностью включения широкого круга иждивенцев.',
  'Гренада': 'Особенность паспорта Гренады — договор E-2 с США, позволяющий гражданам Гренады претендовать на инвесторскую визу E-2 при соблюдении условий США. Плюс безвизовый Шенген при сохранении договора.',
  'Сент-Люсия': 'Гражданство за взнос в фонд, недвижимость или облигации с обязательной проверкой источников средств и ежегодным пересмотром взносов и административных сборов.',
  'Мальта': 'Европейская юрисдикция с программой постоянного ВНЖ через недвижимость/аренду и взносы (MPRP). Паспортные схемы в ЕС проходят под особым надзором Евросуда — актуальные правила проверяйте строго официально.',
  'Аргентина': 'Одна из наиболее либеральных конституционных моделей натурализации по сроку проживания, а также мягкая временная резиденция для пассивных доходов и удалённых работников.',
  'Германия': 'Премиальный инженерный и IT-рынок: Blue Card (голубая карта ЕС), визы для специалистов и Opportunity Card (карта возможностей) с баллами. Статус требует легального трудового или языкового пути.',
};

function plural(n, one, few, many) {
  const n10 = n % 10, n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
  return many;
}
const fmtMoney = (n) => '$' + Math.round(Number(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const STAY_LABEL = { none: 'без строгого проживания', short: 'краткие визиты', full: 'нужно проживание' };
const CAT_SHORT = { vnzh: 'ВНЖ', pmzh: 'ПМЖ', grazhdanstvo: 'Гражданство', vizy: 'Виза' };
const REV_LABELS = [
  { cat: 'vnzh', label: 'ВНЖ', href: '/vnzh/' },
  { cat: 'pmzh', label: 'ПМЖ', href: '/pmzh/' },
  { cat: 'grazhdanstvo', label: 'Гражданство', href: '/grazhdanstvo/' },
  { cat: 'vizy', label: 'Визы', href: '/vizy/' },
];

function countrySlugOf(country) {
  return COUNTRY_SLUGS[country] || null;
}

function getCountryItems(db) {
  const map = new Map();
  db.programs.forEach((p) => {
    const slug = countrySlugOf(p.country);
    if (!slug) return;
    if (!map.has(slug)) map.set(slug, { slug, name: p.country, cc: String(p.cc || '').toLowerCase(), progs: [], cats: new Set() });
    const item = map.get(slug);
    item.progs.push(p);
    item.cats.add(p.cat);
  });
  const out = [...map.values()].map((c) => {
    const budgets = c.progs.map((p) => p.budget).filter(Boolean);
    const pmzhYears = [...new Set(c.progs.map((p) => p.pmzh).filter((v) => v !== null && v !== undefined && v > 0))].sort((a, b) => a - b);
    const citYears = [...new Set(c.progs.map((p) => p.cit).filter((v) => typeof v === 'number' && v > 0))].sort((a, b) => a - b);
    const companies = db.providers.filter((co) => co.countryNames.includes(c.name));
    return { ...c, minBudget: budgets.length ? Math.min(...budgets) : 0, pmzhYears, citYears, companies };
  });
  return out.sort((a, b) => b.progs.length - a.progs.length || a.minBudget - b.minBudget);
}

function crumbsHtml(items) {
  return '<nav class="ex-crumbs" aria-label="Хлебные крошки">' + items.map((it, i) => {
    const last = i === items.length - 1;
    return (i ? '<span class="ex-cr-sep" aria-hidden="true">/</span>' : '') +
      (last ? '<span>' + esc(it.name) + '</span>' : '<a href="' + esc(it.href) + '">' + esc(it.name) + '</a>');
  }).join('') + '</nav>';
}

function companyMiniCard(co, revCount) {
  const n = typeof revCount === 'number' ? revCount : (co.reviews || 0);
  return '<a class="xk-mini-co" href="/kompanii/' + co.slug + '/">' +
    '<img src="' + esc(co.logo) + '" alt="" width="42" height="42" loading="lazy">' +
    '<div class="xk-mini-co-b"><b>' + esc(co.name) + '</b><span>Рейтинг ' + Number(co.rating).toFixed(1) + ' · ' + n + ' ' + plural(n, 'отзыв', 'отзыва', 'отзывов') + '</span><small>' + esc(co.priceLabel) + ' · ' + esc(co.termLabel) + '</small></div>' +
    '</a>';
}

function progCardHtml(p) {
  return '<article class="xk-prog-card">' +
    '<div class="xk-prog-top"><span class="chip">' + esc(CAT_SHORT[p.cat] || p.cat) + '</span><span class="xk-prog-score">Балл Knodin: <b>' + p.c.score.toFixed(1) + '</b></span></div>' +
    '<h3><a href="/programma/' + p.slug + '/">' + esc(p.title) + '</a></h3>' +
    '<p class="xk-prog-sum">' + esc(p.summary) + '</p>' +
    '<div class="xk-prog-meta"><div><span>Вложения</span><b>' + esc(p.invest_label || fmtMoney(p.invest)) + '</b></div>' +
    '<div><span>Бюджет пакета</span><b>' + fmtMoney(p.budget) + '</b></div>' +
    '<div><span>Срок</span><b>' + esc(p.term_label) + '</b></div></div>' +
    '<div class="xk-prog-tags"><span>' + esc(STAY_LABEL[p.stay] || p.stay) + '</span>' + (p.family ? '<span>можно с семьёй</span>' : '') +
    (p.pmzh ? '<span>путь к ПМЖ: ' + p.pmzh + ' г.</span>' : '') + '</div>' +
    '<a class="xk-card-more" href="/programma/' + p.slug + '/">Смотреть условия программы →</a></article>';
}

function faqBlockHtml(faq) {
  return '<div class="xk-faq">' + faq.map((f, i) =>
    '<details class="ex-faq-item"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '<span class="ex-faq-plus" aria-hidden="true"></span></summary><div class="ex-faq-a"><p>' + esc(f.a) + '</p></div></details>'
  ).join('') + '</div>';
}

function renderCountriesIndex(db) {
  const items = getCountryItems(db);
  const catsPresent = [...new Set(items.flatMap((c) => [...c.cats]))];
  const cards = items.map((c) => {
    return '<article class="xk-country-card" data-st-cat="' + [...c.cats].join(' ') + '" data-st-name="' + esc(c.name.toLowerCase()) + '">' +
      '<a class="xk-country-h" href="/strany/' + c.slug + '/">' +
      '<img src="/assets/flags/' + esc(c.cc) + '.svg" alt="" width="40" height="40" loading="lazy">' +
      '<div><h2>' + esc(c.name) + '</h2><span>' + c.progs.length + ' ' + plural(c.progs.length, 'программа', 'программы', 'программ') + ' · ' + c.companies.length + ' ' + plural(c.companies.length, 'компания', 'компании', 'компаний') + '</span></div></a>' +
      '<div class="xk-country-pills">' + REV_LABELS.filter((r) => c.cats.has(r.cat)).map((r) => '<span class="chip">' + r.label + '</span>').join('') + '</div>' +
      '<div class="xk-country-f"><span>Бюджет пакета от <b>' + fmtMoney(c.minBudget) + '</b></span><a href="/strany/' + c.slug + '/">Программы →</a></div></article>';
  }).join('');

  const faq = [
    { q: 'Сколько стран представлено на странице?', a: 'Здесь собраны ' + items.length + ' направлений, по которым в каталоге есть программы с рассчитанным баллом Knodin, и компании каталога, заявляющие работу с этими странами.' },
    { q: 'Почему бюджет программы отличается от вложений?', a: 'Бюджет пакета включает инвестицию или покупку актива, государственные и сопроводительные сборы плюс сервисные расходы базового пакета. Это ориентир, а не индивидуальная смета.' },
  ];
  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Страны', href: '/strany/' }]) +
    '<div class="xk-hero"><span class="ex-sec-tag">География переезда</span><h1>Страны: ВНЖ, ПМЖ, гражданство и визы</h1>' +
    '<p class="xk-lead">Выберите страну и посмотрите программы по статусам, пороги бюджета, сроки до ПМЖ и компании каталога, работающие с направлением.</p></div>' +
    '<div class="xk-filter-bar"><div class="chip-wrap ex-rev-chips">' +
      '<button type="button" class="chip is-active" data-st-filter="all">Все страны (' + items.length + ')</button>' +
      catsPresent.map((k) => '<button type="button" class="chip" data-st-filter="' + k + '">' + (CAT_SHORT[k] || k) + '</button>').join('') +
    '</div><input type="search" class="xk-search" data-st-search placeholder="Найти страну: например, Португалия или ОАЭ…" aria-label="Поиск страны"></div>' +
    '<div class="xk-country-grid" data-st-grid>' + cards + '</div>' +
    '<p class="xk-empty" data-st-empty hidden>По запросу ничего не найдено — сбросьте фильтр.</p>' +
    '<section class="ex-seo-sec"><h2>Частые вопросы по выбору страны</h2>' + faqBlockHtml(faq) + '</section>' +
    '</div></div>' +
    '<script src="/assets/xk.js?v=3"></script>';

  return layout(db, {
    path: '/strany/', title: 'Страны для ВНЖ, ПМЖ, гражданства и виз — обзор программ и бюджетов | Knodin',
    description: 'Каталог ' + items.length + ' стран: программы ВНЖ, ПМЖ, гражданства и виз, бюджеты, сроки и компании-исполнители по каждому направлению.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Страны', href: '/strany/' }]), faqLd(faq)],
  });
}

function renderCountryPage(db, slug) {
  const c = getCountryItems(db).find((x) => x.slug === slug);
  if (!c) return null;
  const pathName = '/strany/' + c.slug + '/';
  const byCat = ['vnzh', 'pmzh', 'grazhdanstvo', 'vizy'].map((cat) => ({ cat, list: c.progs.filter((p) => p.cat === cat) })).filter((g) => g.list.length);
  const baseNote = COUNTRY_NOTES[c.name] || 'В каталоге собраны действующие программы статуса и ориентиры бюджета для заявителей.';

  const timeline = [
    { t: '1. Основание и подача', s: 'Выбор программы под вашу цель, доход и бюджет (' + c.progs.length + ' вариантов ниже)' },
    { t: '2. Карта ВНЖ и биометрия', s: 'Легализация справок, подача, сдача биометрии в ' + c.name },
    { t: '3. Продление и стаж', s: c.pmzhYears.length ? 'Указанные программы ведут к ПМЖ через ' + c.pmzhYears.join('–') + ' ' + plural(c.pmzhYears[0], 'год', 'года', 'лет') + ' при соблюдении пребывания' : 'Поддержание ВНЖ через регулярное продление до достижения ценза' },
    { t: '4. Гражданство / паспорт', s: c.citYears.length ? 'Горизонт до паспорта по программам — от ' + c.citYears[0] + ' лет (зависит от закона и ценза)' : 'По ряду инвестиционных или временных статусов прямой путь к паспорту ограничен — проверяйте заранее' },
  ].map((s) => '<div class="xk-step"><b>' + esc(s.t) + '</b><span>' + esc(s.s) + '</span></div>').join('');

  const faq = [
    { q: 'Сколько стоит оформление статуса в ' + c.name + '?', a: 'Стартовый бюджет базового пакета программ в нашем каталоге начинается от ' + fmtMoney(c.minBudget) + '. Точная сумма зависит от состава семьи, госпошлин и выбранного пакета услуг.' },
    { q: 'Можно ли переехать всей семьёй?', a: 'По части программ ' + c.name + ' разрешено включение супруга и детей (смотрите пометку «можно с семьёй» в карточках). Для каждого иждивенца нужны отдельные легализованные документы и увеличенный финансовый порог.' },
    { q: 'Какие компании помогают с оформлением в ' + c.name + '?', a: c.companies.length ? 'В каталоге услуги для этой страны заявляют ' + c.companies.length + ' компаний. Ниже выведены профили с их рейтингом, отзывами и стартовыми ценами.' : 'Уточняйте готовность конкретной компании работать с этой юрисдикцией напрямую — географии в профилях обновляются.' },
  ];

  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Страны', href: '/strany/' }, { name: c.name, href: pathName }]) +
    '<div class="xk-hero"><div class="xk-flag-title"><img src="/assets/flags/' + esc(c.cc) + '.svg" alt="" width="54" height="54"><div><span class="ex-sec-tag">Путеводитель по статусам</span><h1>' + esc(c.name) + ': ВНЖ, ПМЖ и гражданство</h1></div></div>' +
    '<p class="xk-lead">' + esc(baseNote) + '</p>' +
    '<div class="ex-prof-facts xk-facts4"><div><span>Программ в каталоге</span><b>' + c.progs.length + '</b></div><div><span>Мин. бюджет пакета</span><b>' + fmtMoney(c.minBudget) + '</b></div>' +
    '<div><span>До ПМЖ (по программам)</span><b>' + (c.pmzhYears.length ? c.pmzhYears.join('–') + ' г.' : 'смотреть условия') + '</b></div>' +
    '<div><span>Компаний по стране</span><b>' + c.companies.length + '</b></div></div></div>' +

    byCat.map((g) => '<section class="ex-seo-sec"><h2>Программы ' + (CAT_SHORT[g.cat] || '').toLowerCase() + ' — ' + esc(c.name) + ' (' + g.list.length + ')</h2><div class="xk-prog-grid">' + g.list.map(progCardHtml).join('') + '</div></section>').join('') +

    '<section class="ex-seo-sec"><h2>Типичный путь к статусу в ' + esc(c.name) + '</h2><div class="xk-steps">' + timeline + '</div></section>' +

    '<section class="ex-seo-sec"><div class="xk-sec-head-row"><h2>Компании, заявляющие работу с направлением «' + esc(c.name) + '»</h2><a class="xk-link-more" href="/kompanii/">Все компании →</a></div>' +
    (c.companies.length ? '<div class="xk-mini-co-grid">' + c.companies.slice(0, 8).map((co) => companyMiniCard(co, (db.reviewsByProvider[co.slug] || []).length)).join('') + '</div>' : '<div class="ex-text-card"><p>Укажите направление в форме заявки — подберём профили под запрос.</p></div>') + '</section>' +

    '<section class="ex-seo-sec"><h2>Базовые документы для подачи</h2><div class="ex-text-card"><ul class="ex-check-list">' +
    '<li>Загранпаспорта заявителя и членов семьи со сроком действия с запасом (обычно от 12 месяцев) и страницы предыдущих виз.</li>' +
    '<li>Документы на семейные отношения: свидетельства о браке и рождении с легализацией и заверенным переводом.</li>' +
    '<li>Справки о несудимости (свежие, 3–6 месяцев), медицинская страховка и медсправки по форме ведомства.</li>' +
    '<li>Подтверждение основания и источника денег: выписки, договоры, налоговые декларации, контракты.</li>' +
    '</ul><div class="xk-cta-row"><a class="ex-btn" href="/cheklist/">Собрать персональный чек-лист</a><a class="ex-btn ex-btn-ghost" href="/podbor/">Подобрать программу</a></div></div></section>' +

    '<section class="ex-seo-sec"><h2>Вопросы и ответы: ' + esc(c.name) + '</h2>' + faqBlockHtml(faq) + '</section>' +
    '</div></div>';

  return layout(db, {
    path: pathName, title: 'ВНЖ, ПМЖ и гражданство ' + c.name + ': программы, бюджеты и компании | Knodin',
    description: c.name + ': ' + c.progs.length + ' программ ВНЖ, ПМЖ, гражданства и виз с бюджетом от ' + fmtMoney(c.minBudget) + ', путь к статусу, документы и компании.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Страны', href: '/strany/' }, { name: c.name, href: pathName }]), faqLd(faq)],
  });
}

function renderAcademyIndex(db) {
  const cats = [...new Set(GUIDES.map((g) => g.cat))];
  const cards = GUIDES.map((g) =>
    '<article class="xk-art-card" data-ac-cat="' + esc(g.cat) + '"><div class="xk-art-top"><span class="chip">' + esc(g.cat) + '</span><small>' + g.minutes + ' мин чтения</small></div>' +
    '<h2><a href="/akademiya/' + g.slug + '/">' + esc(g.title) + '</a></h2><p>' + esc(g.lead) + '</p>' +
    '<a class="xk-card-more" href="/akademiya/' + g.slug + '/">Читать гайд →</a></article>'
  ).join('');

  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Академия', href: '/akademiya/' }]) +
    '<div class="xk-hero"><span class="ex-sec-tag">База знаний Knodin</span><h1>Академия: гайды по ВНЖ, ПМЖ, гражданству и визам</h1>' +
    '<p class="xk-lead">Практические разборы без воды: как устроены статусы, легализация документов, инвестиции, налоги и риски отказа. Подготовлено редакцией каталога к декабрю 2026 года.</p></div>' +
    '<div class="xk-filter-bar"><div class="chip-wrap ex-rev-chips">' +
      '<button type="button" class="chip is-active" data-ac-filter="all">Все гайды (' + GUIDES.length + ')</button>' +
      cats.map((c) => '<button type="button" class="chip" data-ac-filter="' + esc(c) + '">' + esc(c) + '</button>').join('') +
    '</div></div>' +
    '<div class="xk-art-grid">' + cards + '</div>' +
    '<section class="ex-seo-sec"><h2>Инструменты подготовки</h2><div class="xk-cta-grid">' +
      '<a class="xk-cta-card" href="/cheklist/"><b>Генератор чек-листа документов</b><span>Соберите список под своё основание и состав семьи, отметьте готовые и распечатайте.</span></a>' +
      '<a class="xk-cta-card" href="/voprosy/"><b>Вопросы и ответы (48)</b><span>Готовые развёрнутые ответы по 8 рубрикам — от апостиля до банковского комплаенса.</span></a>' +
      '<a class="xk-cta-card" href="/podbor/"><b>Мастер подбора программ</b><span>Фильтр по бюджету, цели и основанию на живых данных 44 программ каталога.</span></a>' +
    '</div></section>' +
    '</div></div>' +
    '<script src="/assets/xk.js?v=3"></script>';

  return layout(db, {
    path: '/akademiya/', title: 'Академия Knodin: практические гайды по ВНЖ, ПМЖ, гражданству и визам',
    description: 'Обучающие материалы о переезде: отличия ВНЖ, ПМЖ и гражданства, ВНЖ без инвестиций, золотые визы, апостиль, налоги, банки и причины отказов.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Академия', href: '/akademiya/' }])],
  });
}

function renderArticlePage(db, slug) {
  const idx = GUIDES.findIndex((g) => g.slug === slug);
  if (idx === -1) return null;
  const g = GUIDES[idx];
  const pathName = '/akademiya/' + g.slug + '/';
  const toc = g.sections.map((s, i) => '<li><a href="#s' + (i + 1) + '">' + esc(s.h) + '</a></li>').join('');
  const bodySecs = g.sections.map((s, i) =>
    '<section class="ex-seo-sec xk-article-sec" id="s' + (i + 1) + '"><h2>' + esc(s.h) + '</h2><div class="ex-text-card">' +
    (s.p || []).map((p) => '<p>' + esc(p) + '</p>').join('') +
    (s.list ? '<ul class="ex-check-list">' + s.list.map((li) => '<li>' + esc(li) + '</li>').join('') + '</ul>' : '') +
    '</div></section>'
  ).join('');
  const related = [GUIDES[(idx + 1) % GUIDES.length], GUIDES[(idx + 3) % GUIDES.length], GUIDES[(idx + 5) % GUIDES.length]];

  const html = '<div class="ex-page ex-prof"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Академия', href: '/akademiya/' }, { name: g.title, href: pathName }]) +
    '<div class="ex-prof-hero xk-art-hero"><div class="ex-prof-top"><span class="ex-prof-rank">' + esc(g.cat) + '</span><span class="chip">Чтение: ' + g.minutes + ' мин</span></div>' +
    '<h1>' + esc(g.title) + '</h1><p class="ex-prof-about">' + esc(g.lead) + '</p></div>' +
    '<div class="ex-lower ex-prof-layout">' +
      '<div class="ex-seo">' + bodySecs +
        '<section class="ex-seo-sec"><h2>Куда перейти дальше</h2><div class="xk-cta-grid">' +
          '<a class="xk-cta-card" href="/cheklist/"><b>Чек-лист документов</b><span>Соберите список под свою ситуацию и отметьте готовые.</span></a>' +
          '<a class="xk-cta-card" href="/strany/"><b>Страны и программы</b><span>Сравните реальные программы с бюджетами и сроками.</span></a>' +
          '<a class="xk-cta-card" href="/kompanii/"><b>Рейтинг компаний</b><span>Сравните исполнителей по ценам, срокам и отзывам.</span></a>' +
        '</div></section>' +
      '</div>' +
      '<aside class="ex-prof-aside"><div class="ex-text-card xk-toc"><b>Содержание</b><ol>' + toc + '</ol>' +
        '<a class="ex-btn xk-btn-full" href="/podbor/">Подобрать программу</a>' +
        '<p class="xk-toc-note">Материал носит информационный характер. Требования конкретного ведомства сверяйте перед подачей.</p></div></aside>' +
    '</div>' +
    '<section class="ex-seo-sec"><h2>Другие материалы Академии</h2><div class="xk-art-grid">' + related.map((r) =>
      '<article class="xk-art-card"><div class="xk-art-top"><span class="chip">' + esc(r.cat) + '</span><small>' + r.minutes + ' мин</small></div><h2><a href="/akademiya/' + r.slug + '/">' + esc(r.title) + '</a></h2><a class="xk-card-more" href="/akademiya/' + r.slug + '/">Читать →</a></article>'
    ).join('') + '</div></section>' +
    '</div></div>';

  return layout(db, {
    path: pathName, title: g.title + ' | Академия Knodin',
    description: g.lead.slice(0, 155), bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Академия', href: '/akademiya/' }, { name: g.title, href: pathName }])],
  });
}

function renderQuestionsPage(db) {
  const blocks = FAQ_CATS.map((c) => {
    const items = FAQ.filter((f) => f.cat === c.key);
    return '<div class="xk-qgroup" data-q-cat="' + c.key + '"><h2 class="xk-qgroup-h">' + esc(c.title) + ' <small>(' + items.length + ')</small></h2><div class="xk-faq">' +
      items.map((f, i) => '<details class="ex-faq-item xk-qitem" data-q-text="' + esc((f.q + ' ' + f.a).toLowerCase()) + '"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '<span class="ex-faq-plus" aria-hidden="true"></span></summary><div class="ex-faq-a"><p>' + esc(f.a) + '</p></div></details>').join('') +
      '</div></div>';
  }).join('');

  const html = '<div class="ex-page"><div class="ex-wrap">' +
    crumbsHtml([{ name: 'Главная', href: '/' }, { name: 'Вопросы и ответы', href: '/voprosy/' }]) +
    '<div class="xk-hero"><span class="ex-sec-tag">Справочник заявителя</span><h1>Вопросы и ответы о ВНЖ, ПМЖ, гражданстве и визах</h1>' +
    '<p class="xk-lead">' + FAQ.length + ' ответов на практические вопросы, с которыми сталкиваются до подачи, при подготовке денег и в первый год после переезда.</p></div>' +
    '<div class="xk-filter-bar xk-faq-sticky"><div class="chip-wrap ex-rev-chips">' +
      '<button type="button" class="chip is-active" data-q-filter="all">Все (' + FAQ.length + ')</button>' +
      FAQ_CATS.map((c) => '<button type="button" class="chip" data-q-filter="' + c.key + '">' + esc(c.title) + '</button>').join('') +
    '</div><input type="search" class="xk-search" data-q-search placeholder="Поиск по вопросам: апостиль, язык, счёт, 90/180…" aria-label="Поиск вопроса"></div>' +
    '<div data-q-wrap>' + blocks + '</div>' +
    '<p class="xk-empty" data-q-empty hidden>Совпадений не найдено. Попробуйте более короткий запрос или откройте рубрику «Все».</p>' +
    '<section class="ex-seo-sec"><h2>Не нашли свой вопрос?</h2><div class="ex-text-card"><p>Подготовьте персональный список документов в генераторе чек-листа или оставьте заявку на разбор ситуации исполнителю из рейтинга.</p>' +
    '<div class="xk-cta-row"><a class="ex-btn" href="/cheklist/">Генератор чек-листа</a><a class="ex-btn ex-btn-ghost" href="/#ex-lead">Оставить заявку</a></div></div></section>' +
    '</div></div>' +
    '<script src="/assets/xk.js?v=3"></script>';

  return layout(db, {
    path: '/voprosy/', title: 'Вопросы и ответы о ВНЖ, ПМЖ, гражданстве и визах — ' + FAQ.length + ' ответов | Knodin',
    description: 'Развёрнутые ответы на вопросы о документах, апостиле, сроках, отказах, визах Шенгена 90/180, банковских счетах, налогах и переезде с семьёй.',
    bodyClass: 'ex-body', layoutVariant: 'exnode', viewBar: false, html,
    jsonld: [orgLd(db), breadcrumbLd(db, [{ name: 'Главная', href: '/' }, { name: 'Вопросы и ответы', href: '/voprosy/' }]), faqLd(FAQ.slice(0, 12).map((f) => ({ q: f.q, a: f.a })))],
  });
}

function exploreUrls(db) {
  return [
    '/strany/', ...getCountryItems(db).map((c) => '/strany/' + c.slug + '/'),
    '/akademiya/', ...GUIDES.map((g) => '/akademiya/' + g.slug + '/'),
    '/voprosy/', '/perevody/', '/relocation/', '/banki/', '/biznes/', '/cheklist/', '/podbor/', '/sravnenie/',
  ];
}

module.exports = {
  COUNTRY_SLUGS, getCountryItems, countrySlugOf, exploreUrls,
  renderCountriesIndex, renderCountryPage, renderAcademyIndex, renderArticlePage, renderQuestionsPage,
  crumbsHtml, companyMiniCard, progCardHtml, faqBlockHtml, plural, fmtMoney, CAT_SHORT,
  GUIDES,
};
