'use strict';
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

function clamp(x, min = 1, max = 10) {
  return Math.min(max, Math.max(min, x));
}
function round1(x) {
  return Math.round(x * 10) / 10;
}

// Открытая методика расчёта балла программ (см. data/content.json -> methodology)
function computeCriteria(p) {
  const budget = p.invest + p.fees + p.service;

  const access = clamp(10 - 3.2 * Math.log10(Math.max(budget, 500) / 2000));
  const speed = clamp(10 - 3.4 * Math.log10(Math.max(p.term, 7) / 14));
  const freedom = p.stay === 'none' ? 10 : p.stay === 'short' ? 6.5 : 3;
  const family = p.family ? 10 : 5;

  let future;
  if (p.cit === 0) future = 10;
  else if (typeof p.cit === 'number' && p.cit > 0) future = clamp(10 - p.cit * 0.6, 2, 10);
  else if (p.pmzh !== null && p.pmzh !== undefined) future = 4;
  else future = 2;

  const score =
    0.25 * access + 0.2 * speed + 0.2 * freedom + 0.1 * family + 0.25 * future;

  return {
    access: round1(access),
    speed: round1(speed),
    freedom: round1(freedom),
    family: round1(family),
    future: round1(future),
    score: round1(score),
  };
}

function loadAll() {
  const content = readJson('content.json');
  const raw = [
    ...readJson('programs-vnzh.json'),
    ...readJson('programs-pmzh.json'),
    ...readJson('programs-grazhdanstvo.json'),
    ...readJson('programs-visa.json'),
  ];

  const programs = raw.map((p) => {
    const c = computeCriteria(p);
    return { ...p, budget: p.invest + p.fees + p.service, c };
  });

  // Рейтинг: общий (по баллу), затем ранг внутри категории
  const ranked = [...programs].sort((a, b) => b.c.score - a.c.score || b.pop - a.pop);
  const rankAll = new Map();
  const rankCat = new Map();
  const catCounters = {};
  ranked.forEach((p, i) => {
    rankAll.set(p.slug, i + 1);
    catCounters[p.cat] = (catCounters[p.cat] || 0) + 1;
    rankCat.set(p.slug, catCounters[p.cat]);
  });

  const bySlug = new Map();
  programs.forEach((p) => {
    const item = { ...p, rank: rankAll.get(p.slug), rankCat: rankCat.get(p.slug) };
    bySlug.set(p.slug, item);
  });

  const list = [...bySlug.values()];
  const byCategory = {};
  for (const cat of Object.keys(content.categories)) {
    byCategory[cat] = list.filter((p) => p.cat === cat).sort((a, b) => b.c.score - a.c.score);
  }

  const providers = readJson('providers.json').slice().sort((a, b) => a.rank - b.rank);
  const reviewsByProvider = readJson('reviews.json');
  const byProviderSlug = new Map(providers.map((c) => [c.slug, c]));
  const providersByCategory = {};
  for (const cat of Object.keys(content.categories)) {
    providersByCategory[cat] = providers.filter((c) => c.cats.includes(cat));
  }

  const schengenNames = ['Португалия', 'Испания', 'Греция', 'Мальта', 'Германия', 'Швейцария'];
  function providerWorksIn(c, country) {
    if (c.countryNames.includes(country)) return true;
    if (country === 'Шенгенская зона') return schengenNames.some((n) => c.countryNames.includes(n));
    return false;
  }

  for (const c of providers) {
    const matched = list
      .filter((p) => c.cats.includes(p.cat) && providerWorksIn(c, p.country))
      .sort((a, b) => b.c.score - a.c.score);
    c.programCount = matched.length;
    c.programs = matched.slice(0, 6);
  }

  const programProviders = new Map();
  for (const p of list) {
    programProviders.set(p.slug, providers
      .filter((c) => c.cats.includes(p.cat) && providerWorksIn(c, p.country))
      .sort((a, b) => (b.rating > 0) - (a.rating > 0) || b.rating - a.rating || b.reviews - a.reviews || a.rank - b.rank));
  }

  const countryCounts = new Map();
  providers.forEach((c) => c.countryNames.forEach((n) => countryCounts.set(n, (countryCounts.get(n) || 0) + 1)));
  const providerCountries = [...countryCounts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'))
    .map(([name, count]) => ({ name, count }));

  return {
    content,
    programs: list,
    ranked: [...list].sort((a, b) => b.c.score - a.c.score || b.pop - a.pop),
    bySlug,
    byCategory,
    providers,
    byProviderSlug,
    providersByCategory,
    providerCountries,
    programProviders,
    reviewsByProvider,
  };
}

module.exports = { loadAll, computeCriteria };
