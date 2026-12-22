'use strict';
const { esc, fmtMoney, fmtYears, icon } = require('./ui');

function ccChip(cc) {
  return '<span class="cc cc-flag"><img src="/assets/flags/' + esc(String(cc).toLowerCase()) + '.svg" alt="" width="14" height="14" style="border-radius:50%;vertical-align:-2px;margin-right:4px">' + esc(String(cc).toUpperCase()) + '</span>';
}

function catBadge(content, cat) {
  return '<span class="badge badge-cat cat-' + esc(cat) + '">' + esc(content.categories[cat].label) + '</span>';
}

function scorePill(p) {
  return '<span class="score-pill" title="Оценка по методике портала: ' + p.c.score + ' из 10">' + icon('star') + ' ' + p.c.score.toFixed(1) + '</span>';
}

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = n % 10;
  if (a >= 11 && a <= 14) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

// ---------- Карточка программы ----------
const STAY_SHORT = { none: 'Не требуется', short: 'Короткое', full: 'Проживание' };

function programCard(db, p) {
  const content = db.content;
  const stayLabel = STAY_SHORT[p.stay] || content.stay[p.stay];
  return (
    '<article class="pcard" data-slug="' + p.slug + '" data-cat="' + p.cat + '" data-region="' + esc(p.region) + '"' +
    ' data-budget="' + p.budget + '" data-term="' + p.term + '" data-stay="' + p.stay + '"' +
    ' data-family="' + (p.family ? '1' : '0') + '" data-reqs="' + p.reqs.join(',') + '"' +
    ' data-name="' + esc((p.title + ' ' + p.country + ' ' + p.type + ' ' + p.region).toLowerCase()) + '"' +
    ' data-pop="' + p.pop + '" data-score="' + p.c.score + '">' +
    '<div class="pcard-top">' + catBadge(content, p.cat) + ccChip(p.cc) + '</div>' +
    '<h3 class="pcard-title"><a href="/programma/' + p.slug + '/">' + esc(p.title) + '</a></h3>' +
    '<p class="pcard-sum">' + esc(p.summary) + '</p>' +
    '<dl class="pcard-facts">' +
    '<div><dt>Бюджет от</dt><dd>' + fmtMoney(p.budget) + '</dd></div>' +
    '<div><dt>Срок</dt><dd>' + esc(p.term_label) + '</dd></div>' +
    '<div><dt>Проживание</dt><dd>' + esc(stayLabel) + '</dd></div>' +
    '</dl>' +
    '<div class="pcard-foot">' + scorePill(p) +
    '<label class="cmp-check"><input type="checkbox" class="js-cmp" value="' + p.slug + '" aria-label="Сравнить: ' + esc(p.title) + '"><span>' + icon('scale') + ' Сравнить</span></label>' +
    '<a class="pcard-open" href="/programma/' + p.slug + '/" aria-label="Подробнее: ' + esc(p.title) + '">' + icon('arrow') + '</a>' +
    '</div></article>'
  );
}

// ---------- Строка рейтинга ----------
function ratingRow(db, p) {
  const content = db.content;
  return (
    '<li class="rank-row" data-slug="' + p.slug + '" data-cat="' + p.cat + '">' +
    '<span class="rank-pos">' + p.rank + '</span>' +
    ccChip(p.cc) +
    '<a class="rank-main" href="/programma/' + p.slug + '/">' +
    '<span class="rank-title">' + esc(p.title) + '</span>' +
    '<span class="rank-meta">' + esc(content.categories[p.cat].label) + ' · ' + esc(p.country) + ' · ' + esc(p.term_label) + '</span>' +
    '</a>' +
    '<span class="rank-budget"><small>от</small> ' + fmtMoney(p.budget) + '</span>' +
    '<span class="rank-score" title="Оценка программы по открытой методике">' + p.c.score.toFixed(1) + '<small>/10</small></span>' +
    '</li>'
  );
}

function ratingBlock(db) {
  const content = db.content;
  const chips = ['all', ...Object.keys(content.categories)]
    .map((c, i) => {
      const label = c === 'all' ? 'Все направления' : content.categories[c].label;
      return '<button type="button" class="chip' + (i === 0 ? ' is-active' : '') + '" data-rank-cat="' + c + '">' + esc(label) + '</button>';
    })
    .join('');
  return (
    '<section class="section rank-sec" id="rating" aria-labelledby="rank-h">' +
    '<div class="wrap">' +
    '<div class="sec-head">' +
    '<div><span class="sec-eyebrow">Рейтинг программ</span>' +
    '<h2 class="sec-title" id="rank-h">Топ программ 2026 года</h2>' +
    '<p class="sec-sub">Каждая программа оценена от 0 до 10 по пяти критериям. Нажмите на категорию, чтобы отфильтровать топ, или откройте <a href="/metodika/">методику</a>.</p></div>' +
    '<div class="fchips rank-chips" role="group" aria-label="Категория рейтинга">' + chips + '</div>' +
    '</div>' +
    '<ol class="rank-list" id="rank-list">' + db.ranked.map((p) => ratingRow(db, p)).join('') + '</ol>' +
    '<div class="rank-more"><button type="button" class="btn btn-ghost btn-sm" id="rank-toggle">Показать весь рейтинг — 44 программы</button></div>' +
    '</div></section>'
  );
}

// ---------- Каталог с фильтрами ----------
function filtersPanel(db, fixedCat) {
  const content = db.content;
  const catChips = fixedCat
    ? ''
    : '<div class="fgroup"><div class="flabel">Направление</div><div class="fchips fchips-wrap" id="f-cat" role="group" aria-label="Направление">' +
      '<button type="button" class="chip is-active" data-cat="all">Все</button>' +
      Object.entries(content.categories).map(([k, c]) => '<button type="button" class="chip" data-cat="' + k + '">' + esc(c.label) + '</button>').join('') +
      '</div></div>';

  const reqChips = Object.entries(content.reqs)
    .map(([k, label]) => '<button type="button" class="chip" data-req="' + k + '" aria-pressed="false">' + esc(label) + '</button>')
    .join('');

  return (
    '<aside class="filters" id="filters" aria-label="Фильтры каталога">' +
    '<button type="button" class="filters-toggle" id="f-toggle" aria-expanded="true">' + icon('sliders') + ' <span>Фильтры и поиск</span>' + icon('chevron', 'chev') + '</button>' +
    '<div class="filters-body">' +
    '<div class="filters-head"><b>Фильтры</b><button type="button" class="link-btn" id="f-reset">Сбросить</button></div>' +
    '<label class="fsearch">' + icon('search') + '<input type="search" id="f-q" placeholder="Страна или программа…" autocomplete="off" aria-label="Поиск по каталогу"></label>' +
    catChips +
    '<div class="fgroup"><label class="flabel" for="f-region">Регион</label><select id="f-region" class="fselect"><option value="">Любой регион</option>' +
    content.regions.map((r) => '<option value="' + esc(r) + '">' + esc(r) + '</option>').join('') + '</select></div>' +
    '<div class="fgroup"><label class="flabel" for="f-budget">Бюджет входа</label><select id="f-budget" class="fselect">' +
    '<option value="">Любой бюджет</option>' +
    '<option value="0-5000">до $5 000</option>' +
    '<option value="5000-20000">$5 000 – $20 000</option>' +
    '<option value="20000-100000">$20 000 – $100 000</option>' +
    '<option value="100000-300000">$100 000 – $300 000</option>' +
    '<option value="300000-">от $300 000</option></select></div>' +
    '<div class="fgroup"><label class="flabel" for="f-term">Срок оформления</label><select id="f-term" class="fselect">' +
    '<option value="">Любой срок</option>' +
    '<option value="0-31">до 1 месяца</option>' +
    '<option value="31-90">1–3 месяца</option>' +
    '<option value="90-180">3–6 месяцев</option>' +
    '<option value="180-365">6–12 месяцев</option>' +
    '<option value="365-">больше года</option></select></div>' +
    '<div class="fgroup"><div class="flabel">Проживание</div><div class="fchips fchips-wrap" id="f-stay" role="group" aria-label="Проживание">' +
    '<button type="button" class="chip is-active" data-stay="">Любое</button>' +
    '<button type="button" class="chip" data-stay="none">Без проживания</button>' +
    '<button type="button" class="chip" data-stay="short">Короткое</button>' +
    '<button type="button" class="chip" data-stay="full">Проживание</button></div></div>' +
    '<div class="fgroup"><label class="switch"><input type="checkbox" id="f-family"><span class="switch-ui"></span><span>Можно с семьёй</span></label></div>' +
    '<div class="fgroup"><div class="flabel">Требования</div><div class="fchips fchips-wrap" id="f-reqs" role="group" aria-label="Требования">' + reqChips + '</div></div>' +
    '</div></aside>'
  );
}

function catalogBlock(db, opts) {
  const o = opts || {};
  const fixedCat = o.fixedCat || null;
  const content = db.content;
  const list = fixedCat
    ? db.byCategory[fixedCat]
    : [...db.programs].sort((a, b) => b.c.score - a.c.score || b.pop - a.pop);
  const title = o.title || 'Каталог направлений';
  const eyebrow = o.eyebrow || '02 · Каталог';
  const sub = o.sub || 'Фильтруйте по направлению, региону, бюджету, сроку и требованиям. Отмечайте до 4 программ, чтобы сравнить их в таблице.';

  return (
    '<section class="section catalog-sec" id="catalog" aria-labelledby="catalog-h">' +
    '<div class="wrap">' +
    '<div class="sec-head"><div>' +
    '<span class="sec-eyebrow">' + esc(eyebrow) + '</span>' +
    '<h2 class="sec-title" id="catalog-h">' + esc(title) + '</h2>' +
    '<p class="sec-sub">' + esc(sub) + '</p></div></div>' +
    '<div class="catalog"' + (fixedCat ? ' data-fixed-cat="' + fixedCat + '"' : '') + '>' +
    filtersPanel(db, fixedCat) +
    '<div class="cat-main">' +
    '<div class="result-bar">' +
    '<span class="result-count" id="f-count">Показано ' + list.length + ' из ' + list.length + '</span>' +
    '<label class="sort">Сортировка <select id="f-sort" class="fselect">' +
    '<option value="score">По рейтингу</option>' +
    '<option value="pop">По популярности</option>' +
    '<option value="budget">Сначала доступные</option>' +
    '<option value="term">Сначала быстрые</option></select></label>' +
    '</div>' +
    '<div class="grid-cards" id="cards">' + list.map((p) => programCard(db, p)).join('') + '</div>' +
    '<div class="empty" id="empty" hidden>' + icon('search') + '<b>Ничего не найдено</b><p>Попробуйте изменить фильтры или сбросить их.</p><button type="button" class="btn btn-primary btn-sm" id="f-reset-empty">Сбросить фильтры</button></div>' +
    '</div></div>' +
    '<div class="cmp-bar" id="cmp-bar" hidden>' +
    '<div class="cmp-info"><b>Сравнение:</b> <span id="cmp-count">0</span> из 4</div>' +
    '<button type="button" class="btn btn-primary btn-sm" id="cmp-open">Сравнить</button>' +
    '<button type="button" class="icon-btn" id="cmp-clear" aria-label="Очистить сравнение">' + icon('x') + '</button>' +
    '</div>' +
    '</div></section>'
  );
}

function compareDialog(db) {
  return (
    '<dialog class="modal" id="cmp-modal" aria-labelledby="cmp-title">' +
    '<div class="modal-card">' +
    '<div class="modal-head"><h3 id="cmp-title">Сравнение программ</h3><button type="button" class="icon-btn" id="cmp-close" aria-label="Закрыть">' + icon('x') + '</button></div>' +
    '<div class="table-wrap" id="cmp-table-wrap"></div>' +
    '<div class="modal-foot"><a class="btn btn-primary btn-sm" href="/#ex-lead" id="cmp-to-lead">Оставить заявку на подбор</a></div>' +
    '</div></dialog>'
  );
}

// ---------- FAQ ----------
function faqList(items, id) {
  return (
    '<div class="faq"' + (id ? ' id="' + id + '"' : '') + '>' +
    items.map((f, i) =>
      '<details' + (i === 0 ? ' open' : '') + '><summary><span>' + esc(f.q) + '</span>' + icon('chevron') + '</summary>' +
      '<div class="faq-a"><p>' + esc(f.a) + '</p></div></details>'
    ).join('') +
    '</div>'
  );
}

// ---------- Калькуляторы ----------
function calcBlock() {
  return (
    '<section class="section calc-sec" id="calc" aria-labelledby="calc-h">' +
    '<div class="wrap">' +
    '<div class="sec-head"><div>' +
    '<span class="sec-eyebrow">03 · Калькуляторы</span>' +
    '<h2 class="sec-title" id="calc-h">Посчитайте за 10 секунд</h2>' +
    '<p class="sec-sub">Стоимость программы с учётом семьи, смета услуг и сборов выбранной компании в любой валюте, персональный подбор и таймлайн до паспорта.</p></div></div>' +
    '<div class="calc" id="calc-app">' +
    '<div class="calc-tabs" role="tablist" aria-label="Калькуляторы">' +
    '<button type="button" class="calc-tab is-active" role="tab" aria-selected="true" data-pane="budget">' + icon('wallet') + ' Стоимость программы</button>' +
    '<button type="button" class="calc-tab" role="tab" aria-selected="false" data-pane="company-budget" id="budget-calc">' + icon('calc') + ' Бюджет услуг и сборов</button>' +
    '<button type="button" class="calc-tab" role="tab" aria-selected="false" data-pane="quiz" id="quiz">' + icon('spark') + ' Подбор программы</button>' +
    '<button type="button" class="calc-tab" role="tab" aria-selected="false" data-pane="path" id="path-tab">' + icon('trend') + ' Путь к паспорту</button>' +
    '</div>' +

    '<div class="calc-pane is-active" role="tabpanel" data-pane="budget">' +
    '<div class="calc-grid">' +
    '<div class="calc-form">' +
    '<label class="field"><span>Программа</span><select id="cb-program"></select></label>' +
    '<div class="calc-opts">' +
    '<label class="check"><input type="checkbox" id="cb-spouse"><span>Супруг(а)</span></label>' +
    '<label class="field field-inline"><span>Дети</span><select id="cb-children"><option>0</option><option>1</option><option>2</option><option>3</option></select></label>' +
    '</div>' +
    '<p class="calc-hint">' + icon('lock') + ' Расчёт ориентировочный: финальная смета зависит от выбранной программы и подтверждается на консультации.</p>' +
    '</div>' +
    '<div class="calc-out" id="cb-out" aria-live="polite"></div>' +
    '</div></div>' +

    '<div class="calc-pane" role="tabpanel" data-pane="quiz" id="quiz-pane">' +
    '<div class="quiz-grid">' +
    '<div class="quiz-body">' +
    '<div class="q-block" data-q="goal"><div class="q-title"><i>1</i> Какая у вас цель?</div><div class="q-opts" data-single>' +
    '<button type="button" class="q-opt" data-v="vnzh">ВНЖ</button>' +
    '<button type="button" class="q-opt" data-v="pmzh">ПМЖ</button>' +
    '<button type="button" class="q-opt" data-v="grazhdanstvo">Гражданство</button>' +
    '<button type="button" class="q-opt" data-v="vizy">Виза</button></div></div>' +
    '<div class="q-block" data-q="budget"><div class="q-title"><i>2</i> Какой бюджет на программу?</div><div class="q-opts" data-single>' +
    '<button type="button" class="q-opt" data-v="5000">до $5 000</button>' +
    '<button type="button" class="q-opt" data-v="20000">$5–20 тыс.</button>' +
    '<button type="button" class="q-opt" data-v="100000">$20–100 тыс.</button>' +
    '<button type="button" class="q-opt" data-v="300000">$100–300 тыс.</button>' +
    '<button type="button" class="q-opt" data-v="700000">$300 тыс.+</button></div></div>' +
    '<div class="q-block" data-q="stay"><div class="q-title"><i>3</i> Готовы ли вы жить в стране?</div><div class="q-opts" data-single>' +
    '<button type="button" class="q-opt" data-v="none">Нет, не готов(а)</button>' +
    '<button type="button" class="q-opt" data-v="short">До 3 месяцев в году</button>' +
    '<button type="button" class="q-opt" data-v="full">Да, готов(а) переехать</button></div></div>' +
    '<div class="q-block" data-q="family"><div class="q-title"><i>4</i> Переезжаете с семьёй?</div><div class="q-opts" data-single>' +
    '<button type="button" class="q-opt" data-v="yes">Да, с семьёй</button>' +
    '<button type="button" class="q-opt" data-v="no">Нет, один(а)</button></div></div>' +
    '<div class="q-block" data-q="urgency"><div class="q-title"><i>5</i> Как срочно нужен статус?</div><div class="q-opts" data-single>' +
    '<button type="button" class="q-opt" data-v="fast">Очень — до месяца</button>' +
    '<button type="button" class="q-opt" data-v="medium">1–3 месяца</button>' +
    '<button type="button" class="q-opt" data-v="any">Не важно</button></div></div>' +
    '<div class="q-block" data-q="needs"><div class="q-title"><i>6</i> Что вам ближе? <small>(можно несколько)</small></div><div class="q-opts q-opts-wrap" data-multi>' +
    '<button type="button" class="q-opt" data-v="invest">Инвестиции</button>' +
    '<button type="button" class="q-opt" data-v="property">Недвижимость</button>' +
    '<button type="button" class="q-opt" data-v="income">Доход</button>' +
    '<button type="button" class="q-opt" data-v="business">Свой бизнес</button>' +
    '<button type="button" class="q-opt" data-v="job">Работа</button>' +
    '<button type="button" class="q-opt" data-v="remote">Удалёнка</button>' +
    '<button type="button" class="q-opt" data-v="deposit">Депозит</button>' +
    '<button type="button" class="q-opt" data-v="study">Учёба</button></div></div>' +
    '<button type="button" class="btn btn-primary" id="quiz-go">' + icon('spark') + ' Подобрать программу</button>' +
    '</div>' +
    '<div class="quiz-out" id="quiz-out" aria-live="polite">' +
    '<div class="quiz-placeholder">' + icon('spark') + '<b>Персональная подборка</b><p>Ответьте на вопросы, и мы покажем программы из рейтинга, которые подходят именно вам.</p></div>' +
    '</div>' +
    '</div></div>' +

    '<div class="calc-pane" role="tabpanel" data-pane="company-budget">' +
    '<div class="calc-grid">' +
    '<div class="calc-form">' +
    '<div class="field"><span>Валюта расчёта</span><select id="bc-cur"><option value="USD" selected>USD — доллар США ($)</option><option value="EUR">EUR — евро (€)</option><option value="GBP">GBP — фунт (£)</option><option value="AED">AED — дирхам (AED)</option><option value="RUB">RUB — рубль (₽)</option></select></div>' +
    '<div class="fgrid" style="margin-top:12px;margin-bottom:0">' +
    '<label class="field"><span>Количество заявителей</span><input type="number" id="bc-people" min="1" max="20" step="1" value="1"></label>' +
    '<label class="field"><span>Услуги компании за всех</span><input type="number" id="bc-company" min="0" step="50" value="2500"></label>' +
    '<label class="field"><span>Сборы на одного человека</span><input type="number" id="bc-gov" min="0" step="50" value="800"></label>' +
    '<label class="field"><span>Доп. расходы за всех</span><input type="number" id="bc-extra" min="0" step="50" value="1000"></label>' +
    '</div>' +
    '<div class="calc-opts">' +
    '<button type="button" class="btn btn-primary" id="bc-go">' + icon('calc') + ' Посчитать</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" id="bc-preset-vnzh">Пример: ВНЖ</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" id="bc-preset-cit">Пример: гражданство</button>' +
    '</div>' +
    '<p class="calc-hint">' + icon('info') + ' Введите стоимость услуг из карточек компаний выше — калькулятор сложит смету в выбранной валюте. При смене валюты суммы пересчитываются по ориентировочному курсу.</p>' +
    '</div>' +
    '<div class="calc-out" id="bc-out" aria-live="polite"></div>' +
    '</div></div>' +

    '<div class="calc-pane" role="tabpanel" data-pane="path">' +
    '<div class="calc-grid">' +
    '<div class="calc-form">' +
    '<label class="field"><span>Программа</span><select id="tp-program"></select></label>' +
    '<p class="calc-hint">' + icon('info') + ' Таймлайн показывает, через сколько лет после старта вы получите ПМЖ и гражданство при выполнении условий страны.</p>' +
    '</div>' +
    '<div class="calc-out" id="tp-out" aria-live="polite"></div>' +
    '</div></div>' +

    '</div></div></section>'
  );
}

// ---------- Форма заявки ----------
function leadForm(content, opts) {
  const o = opts || {};
  const cats = Object.values(content.categories).map((c) => '<option value="' + c.label + '">' + esc(c.label) + '</option>').join('');
  return (
    '<form class="lead-form js-lead-form" novalidate>' +
    '<input type="hidden" name="_source" value="' + esc(o.source || '/') + '">' +
    '<input type="hidden" name="_program" value="' + esc(o.program || '') + '">' +
    '<div class="hp" aria-hidden="true"><label>Не заполняйте это поле<input type="text" name="_hp" tabindex="-1" autocomplete="off"></label></div>' +
    '<div class="fgrid">' +
    '<label class="field"><span>Как к вам обращаться?</span><input type="text" name="name" required maxlength="80" placeholder="Имя" autocomplete="name"></label>' +
    '<label class="field"><span>Telegram, телефон или email</span><input type="text" name="contact" required maxlength="120" placeholder="@username или +7…"></label>' +
    '<label class="field"><span>Что интересует?</span><select name="service"><option value="Консультация">Ещё не определился(ась) — нужна консультация</option>' + cats + '<option value="Несколько услуг">Несколько услуг</option></select></label>' +
    '<label class="field"><span>Комментарий <small>(необязательно)</small></span><input type="text" name="comment" maxlength="300" placeholder="Страна, бюджет, состав семьи"></label>' +
    '</div>' +
    '<button type="submit" class="btn btn-primary btn-lg">' + icon('arrow') + ' Получить бесплатную консультацию</button>' +
    '<p class="form-note">Нажимая кнопку, вы соглашаетесь на обработку персональных данных. Специалист по подбору свяжется с вами, чтобы обсудить задачу.</p>' +
    '</form>'
  );
}

function leadSection(content, opts) {
  return (
    '<section class="section lead-sec" id="lead" aria-labelledby="lead-h">' +
    '<div class="wrap">' +
    '<div class="lead">' +
    '<div class="lead-copy">' +
    '<span class="sec-eyebrow light">Заявка на подбор</span>' +
    '<h2 id="lead-h">Расскажите о задаче —<br>поможем сориентироваться</h2>' +
    '<ul class="lead-points">' +
    '<li>' + icon('check') + ' Подберём подходящие программы под бюджет, сроки и семью</li>' +
    '<li>' + icon('check') + ' Подскажем, какие компании работают с нужной страной</li>' +
    '<li>' + icon('check') + ' Объясним состав сметы и порядок проверки договора</li>' +
    '</ul>' +
    '</div>' +
    '<div class="lead-card">' + leadForm(content, opts) + '</div>' +
    '</div></div></section>'
  );
}

// ---------- Мелкие блоки ----------
function breadcrumbs(items) {
  const parts = items.map((it, i) => {
    if (i === items.length - 1) return '<span aria-current="page">' + esc(it.name) + '</span>';
    return '<a href="' + it.href + '">' + esc(it.name) + '</a>' + '<span class="sep" aria-hidden="true">/</span>';
  });
  return '<nav class="crumbs" aria-label="Хлебные крошки">' + parts.join('') + '</nav>';
}

function barsHtml(p) {
  const rows = [
    ['Доступность', p.c.access],
    ['Скорость', p.c.speed],
    ['Свобода', p.c.freedom],
    ['Семья', p.c.family],
    ['Перспектива', p.c.future],
  ];
  return '<div class="bars">' + rows.map(([label, v]) =>
    '<div class="bar-row"><span class="bar-l">' + label + '</span><span class="bar"><i style="width:' + (v * 10) + '%"></i></span><b>' + v.toFixed(1) + '</b></div>'
  ).join('') + '</div>';
}

function checklist(items) {
  return '<ul class="checklist">' + items.map((t) => '<li>' + icon('check') + '<span>' + esc(t) + '</span></li>').join('') + '</ul>';
}

// ---------- Рейтинг компаний ----------
function companyRatingBlock(db, opts) {
  const o = Object.assign({}, opts || {});
  if (!o.variant) o.variant = db.layoutVariant || "table";
  return require("./rating-views").renderRatingBlock(db, o);
}

module.exports = {
  ccChip, catBadge, scorePill, programCard, ratingRow, ratingBlock, filtersPanel,
  catalogBlock, compareDialog, faqList, calcBlock, leadForm, leadSection, breadcrumbs,
  barsHtml, checklist, plural, companyRatingBlock,
};
