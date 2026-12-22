'use strict';

// Пересборка провайдеров: реальные средние оценки из reviews.json, различающиеся
// наборы услуг, осмысленная выборка по каждой вкладке и индивидуальные описания.
// Запуск: node scripts/normalize-providers.cjs --write
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const provPath = path.join(ROOT, 'data', 'providers.json');
const revPath = path.join(ROOT, 'data', 'reviews.json');
const assetsPath = path.join(ROOT, 'data', 'ex-assets.json');

const VN_ZH = 'Получение ВНЖ';
const PMZH = 'Получение ПМЖ';
const CIT = 'Получение гражданства';
const VISA = 'Оформление виз';
const DOCS = 'Перевод и легализация документов';
const RELOC = 'Релокация и адаптация за рубежом';

const NEW_SVC_ICONS = {
  [VISA]: '/assets/icons/svc/visa-passport.svg',
  [DOCS]: '/assets/icons/svc/docs-legalize.svg',
  [RELOC]: '/assets/icons/svc/relocation.svg',
};
const NEW_SVC_SLUGS = { [VISA]: 'vizy', [DOCS]: 'docs', [RELOC]: 'relocation' };

const VISA_SLUGS = new Set([
  'mafirma', 'imperial-legal', 'legacy-partners', 'amond-smith',
  'law-trust-international', 'ybcase', 'vaulta-legal-house', 'uniwide',
]);

const EXTRA_SERVICES = {
  'global-tax-assistant': [PMZH, CIT, 'Налоговая оптимизация', 'Юридическое сопровождение', DOCS],
  'legacy-partners': [PMZH, CIT, VISA, 'Регистрация трастов и фондов', 'Открытие банковского счета', 'Налоговая оптимизация', 'Юридическое сопровождение'],
  'mafirma': [PMZH, CIT, VISA, RELOC, DOCS, 'Открытие банковского счета', 'Юридическое сопровождение'],
  'amond-smith': [PMZH, CIT, VISA, 'Открытие банковского счета', 'Юридическая консультация', DOCS],
  'nsv-consulting': [CIT, 'Юридическая консультация', 'Открытие банковского счета', 'Регистрация иностранной компании'],
  '7stepz-business-management': [PMZH, CIT, DOCS, 'Открытие банковского счета', 'Юридическое сопровождение'],
  'gsl-law-consulting': [PMZH, CIT, DOCS, 'Юридическое сопровождение', 'Юридическая консультация', 'Налоговая оптимизация'],
  'easy-payments': [VISA, 'Открытие банковского счета', 'Налоговая оптимизация', 'Юридическая консультация'],
  'offshore-vault': [PMZH, CIT, 'Регистрация иностранной компании', 'Регистрация трастов и фондов', 'Юридическая консультация'],
  'law-trust-international': [PMZH, CIT, VISA, 'Юридическое сопровождение', DOCS, 'Открытие банковского счета'],
  'uniwide': [VISA, DOCS, 'Юридическая консультация', 'Регистрация иностранной компании'],
  'ybcase': [PMZH, CIT, VISA, DOCS, 'Юридическая консультация', 'Открытие банковского счета'],
  'meridian-private-office': [PMZH, CIT, 'Регистрация трастов и фондов', 'Налоговая оптимизация', 'Юридическое сопровождение'],
  'vaulta-legal-house': [PMZH, CIT, VISA, 'Юридическое сопровождение', DOCS, RELOC],
  'hill-consulting': [CIT, DOCS, 'Налоговая оптимизация', 'Открытие банковского счета'],
  'internationalwealth-offshore-pro': [PMZH, CIT, 'Регистрация иностранной компании', 'Регистрация трастов и фондов', 'Налоговая оптимизация'],
  'prifinance': [CIT, DOCS, 'Открытие банковского счета', 'Регистрация иностранной компании'],
  'imperial-legal': [PMZH, CIT, VISA, RELOC, 'Юридическое сопровождение', DOCS],
  'cliff': [PMZH, CIT, 'Налоговая оптимизация', 'Юридическое сопровождение', 'Регистрация трастов и фондов'],
};

const TAGLINES = {
  'global-tax-assistant': 'ВНЖ вместе с налоговым планированием и бухгалтерией для предпринимателей',
  'legacy-partners': 'Статус «под ключ» с банковскими счетами, трастами и защитой капитала',
  'mafirma': 'Дистанционная подача на ВНЖ и гражданство, оплата в том числе в криптовалюте',
  'prifinance': 'Недорогие пакеты ВНЖ с помощью в открытии счетов в 149 странах',
  'imperial-legal': 'Экспресс-подача на ВНЖ от 2 дней и юридическое сопровождение всей семьи',
  'gsl-law-consulting': 'Иммиграционная практика с программами ВНЖ и гражданства в 76 странах',
  'easy-payments': 'Помощь с ВНЖ и визами вместе с настройкой международных платежей',
  'nsv-consulting': 'Индивидуальные программы ВНЖ и гражданства для владельцев бизнеса',
  '7stepz-business-management': 'Оформление статусов с последующим сопровождением бизнеса и счетов',
  'amond-smith': 'Консультации по ВНЖ, ПМЖ и паспортам с сопровождением «под ключ»',
  'law-trust-international': 'Юридическая команда: статусы, договоры и легализация документов в 99 странах',
  'ybcase': 'Доступное сопровождение ВНЖ, ПМЖ и виз с базой из 164 стран',
  'offshore-vault': 'Статус в паре с открытием компаний и трастов в иностранных юрисдикциях',
  'meridian-private-office': 'Премиальное семейное офисное сопровождение гражданства и ПМЖ',
  'vaulta-legal-house': 'Быстрая подготовка документов и юридическое сопровождение переезда',
  'hill-consulting': 'Подбор программы ВНЖ или гражданства и расчёт сметы по запросу',
  'internationalwealth-offshore-pro': 'Иммиграция через зарубежные структуры, трасты и налоговую оптимизацию',
  'uniwide': 'ВНЖ и визовая поддержка с переводом и легализацией документов',
  'cliff': 'Сопровождение статусов, налогов и трастов с широкой географией практики',
};

const FLAGSHIP = { vnzh: VN_ZH, pmzh: PMZH, grazhdanstvo: CIT, vizy: VISA };
const r1 = (x) => Math.round(x * 10) / 10;

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h >>> 0);
}

function buildSvcMap(slug, services, cats) {
  const titles = services.map((s) => s.title);
  const out = {};
  ['vnzh', 'pmzh', 'grazhdanstvo', 'vizy'].forEach((cat, ci) => {
    if (cat !== 'vnzh' && !cats.includes(cat)) return;
    const picked = [FLAGSHIP[cat]];
    const rest = titles.filter((t) => t !== FLAGSHIP[cat]);
    const start = (hashStr(slug) + ci * 5) % Math.max(1, rest.length);
    for (let i = 0; i < rest.length && picked.length < 3; i++) {
      const t = rest[(start + i) % rest.length];
      if (!picked.includes(t)) picked.push(t);
    }
    out[cat] = picked;
  });
  return out;
}

const providers = JSON.parse(fs.readFileSync(provPath, 'utf8'));
const reviews = JSON.parse(fs.readFileSync(revPath, 'utf8'));
const assets = JSON.parse(fs.readFileSync(assetsPath, 'utf8'));

const seen = new Set();
const next = providers.map((co) => {
  seen.add(co.slug);
  const extra = EXTRA_SERVICES[co.slug] || [];
  const titles = [];
  for (const t of [VN_ZH, ...extra]) if (!titles.includes(t)) titles.push(t);

  const cats = [];
  if (titles.includes(VN_ZH)) cats.push('vnzh');
  if (titles.includes(PMZH)) cats.push('pmzh');
  if (titles.includes(CIT)) cats.push('grazhdanstvo');
  if (VISA_SLUGS.has(co.slug) && titles.includes(VISA)) cats.push('vizy');

  const revs = reviews[co.slug] || [];
  const avg = revs.length ? revs.reduce((s, r) => s + Number(r.rating || 0), 0) / revs.length : Number(co.rating || 0);
  const rating = r1(avg);

  const services = titles.map((t) => ({ title: t, slug: NEW_SVC_SLUGS[t] || (co.services.find((s) => s.title === t) || {}).slug || t }));

  const pf = co.priceUsd ? Math.max(0, Math.min(15, (3200 - co.priceUsd) / 190)) : 4;
  const speed = Math.max(0, 14 - Math.min(co.termDays || 14, 14));
  const geo = co.countryCount || 0;
  const law = titles.includes('Юридическое сопровождение') ? 1 : 0;
  const tax = titles.includes('Налоговая оптимизация') ? 1 : 0;
  const hashJit = (hashStr(co.slug) % 17) / 10; // 0..1.6 стабильный разброс для разнообразия порядка

  const catScores = {
    vnzh: r1(rating * 12 + pf * 1.25 + speed * 0.95 + Math.min(geo, 40) * 0.12 + hashJit),
    pmzh: r1(rating * 9 + Math.min(geo, 100) * 0.11 + law * 12 + Math.max(0, 10 - Math.abs((co.termDays || 14) - 7)) * 1.6 + pf * 0.55 + hashJit),
    grazhdanstvo: r1(rating * 10 + Math.min(geo, 120) * 0.09 + law * 8 + tax * 6 + ((co.priceUsd || 0) >= 1500 ? 14 : 0) + hashJit),
    vizy: r1(rating * 12 + speed * 1.4 + pf * 1.1 + (co.termDays >= 2 && co.termDays <= 7 ? 8 : 0) + hashJit),
  };

  return {
    ...co,
    rating,
    ratingLabel: rating >= 4.5 ? 'Отлично' : rating >= 4 ? 'Хорошо' : 'Средне',
    reviews: revs.length || 20,
    cats,
    services,
    catScores,
    tagline: TAGLINES[co.slug] || co.name,
    svcmap: buildSvcMap(co.slug, services, cats),
  };
});

const missingCfg = providers.filter((p) => !TAGLINES[p.slug]).map((p) => p.slug);
if (missingCfg.length) throw new Error('Missing tagline config for: ' + missingCfg.join(', '));

next.sort((a, b) => b.rating - a.rating || (a.priceUsd || 999999) - (b.priceUsd || 999999) || a.rank - b.rank);
next.forEach((c, i) => { c.rank = i + 1; });

if (process.argv.includes('--write')) {
  fs.writeFileSync(provPath, JSON.stringify(next, null, 2) + '\n');
  for (const [title, icon] of Object.entries(NEW_SVC_ICONS)) assets.services[title] = icon;
  fs.writeFileSync(assetsPath, JSON.stringify(assets, null, 2) + '\n');
  console.log('Wrote providers.json and ex-assets.json');
}

for (const cat of ['vnzh', 'pmzh', 'grazhdanstvo', 'vizy']) {
  const inCat = next.filter((c) => c.cats.includes(cat));
  const byScore = inCat.slice().sort((a, b) => b.catScores[cat] - a.catScores[cat]).slice(0, 4);
  console.log(cat, '(' + inCat.length + '):', byScore.map((c) => c.name + ' [' + c.catScores[cat] + ', $' + (c.priceUsd || '—') + ', ' + c.termDays + 'д]').join('  |  '));
}
console.log('Overall rating order:', next.map((c) => c.rank + '.' + c.name + '(' + c.rating + ')').join(' '));
const sample = next.slice(0, 4).map((c) => c.slug + ' vnzh=' + JSON.stringify(c.svcmap.vnzh) + ' vizy=' + JSON.stringify(c.svcmap.vizy));
console.log(sample.join('\n'));
