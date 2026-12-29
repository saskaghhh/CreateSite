/* CreateSite — браузерный бизнес-симулятор. Без сервера и внешних библиотек. */
(() => {
  'use strict';

  const GOAL = 1000000;
  const BASE_TRAFFIC = 4;
  const BASE_CONV = 0.09;
  const SAVE_KEY = 'createsite_save_v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const nf = new Intl.NumberFormat('ru-RU');
  const money = (n) => `${nf.format(Math.round(Number(n) || 0))} ₽`;
  const num = (n) => nf.format(Math.round(Number(n) || 0));
  const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return many; if (b > 1 && b < 5) return few; if (b === 1) return one; return many; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pctLabel = (p) => `${p.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const trafficLabel = (n) => `${n >= 100 ? nf.format(Math.round(n)) : n.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} чел./с`;

  const SLUG_MAP = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
  function slugify(name) {
    const s = String(name || '').toLowerCase().split('').map((ch) => SLUG_MAP[ch] != null ? SLUG_MAP[ch] : (/[a-z0-9]/.test(ch) ? ch : '-')).join('').replace(/-+/g, '-').replace(/^-|-$/g, '');
    return s || 'my-shop';
  }

  const NICHES = {
    tech: { name: 'Технологии', tag: 'Гаджеты и аксессуары', hero: 'Гаджеты, которые делают каждый день проще.', bonus: '+15% к выручке с твоих товаров', ownRevenueMult: 1.15, supplierCostMult: 1, convMult: 1, trafficMult: 1 },
    home: { name: 'Дом и уют', tag: 'Товары для дома', hero: 'Уютные вещи, которые хочется забрать домой.', bonus: '−10% на закупку у поставщиков', ownRevenueMult: 1, supplierCostMult: 0.9, convMult: 1, trafficMult: 1 },
    style: { name: 'Стиль', tag: 'Одежда и аксессуары', hero: 'Аксессуары, которые дополняют образ.', bonus: '+10% к конверсии', ownRevenueMult: 1, supplierCostMult: 1, convMult: 1.10, trafficMult: 1 },
  };

  const ICONS = {
    box: '<svg viewBox="0 0 24 24"><path d="m4 8 8-4 8 4v8l-8 4-8-4V8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m4 8 8 4 8-4M12 12v8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    stickers: '<svg viewBox="0 0 24 24"><path d="m12 3 2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18.5" cy="5.5" r="1.5" fill="currentColor"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><rect x="6.5" y="3" width="11" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10.5" cy="7" r="1.4" fill="currentColor"/><path d="M10 17.5h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mug: '<svg viewBox="0 0 24 24"><path d="M5 7h11v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 9h2.2a2.8 2.8 0 0 1 0 5.6H16M8 3.5v2M12 3.5v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    bottle: '<svg viewBox="0 0 24 24"><path d="M9 3h6v3l2 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3V3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 12h10M11 3h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lamp: '<svg viewBox="0 0 24 24"><path d="M8.5 14a5.5 5.5 0 1 1 7 0v3h-7v-3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 20h5M12 3V1.5M4.8 5.2l1.4 1.4M19.2 5.2l-1.4 1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    backpack: '<svg viewBox="0 0 24 24"><path d="M6 10a6 6 0 0 1 12 0v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-9Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 10V7a3 3 0 0 1 6 0v3M9 16h6v3H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    design: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 9h16M9 9v11" stroke="currentColor" stroke-width="1.8"/></svg>',
    support: '<svg viewBox="0 0 24 24"><path d="M5 13a7 7 0 0 1 14 0v4a2 2 0 0 1-2 2h-2v-6h4M5 13v4a2 2 0 0 0 2 2h2v-6H5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wholesale: '<svg viewBox="0 0 24 24"><path d="m4 9 8-5 8 5-8 5-8-5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m4 9v7l8 4 8-4V9M12 14v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    logistics: '<svg viewBox="0 0 24 24"><path d="M3 7h11v10H3V7Zm11 3h4l3 3v4h-7v-7Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="18" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="18" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    social: '<svg viewBox="0 0 24 24"><path d="M4 11v2a2 2 0 0 0 2 2h2l5 4V5L8 9H6a2 2 0 0 0-2 2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    context: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5M8.5 11h5M11 8.5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    bloggers: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 20c.6-4 3.2-6 7-6s6.4 2 7 6M18 4.5v4M16 6.5h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    boards: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 20l2-4M16 20l-2-4M7 10h4M7 12.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  };

  const SUPPLIER_PRODUCTS = [
    { id: 'stickers', name: 'Стикерпак «Космос»', sub: 'Хит импульсных покупок', desc: 'Яркие наклейки для ноутбуков, блокнотов и подарков. Быстро раскупаются и не требуют больших вложений.', cost: 70, price: 220, weight: 5, demand: 'Высокий', icon: 'stickers' },
    { id: 'case', name: 'Чехол для смартфона', sub: 'Практичный аксессуар', desc: 'Матовый силиконовый чехол с защитой камеры. Стабильный спрос и хорошая наценка.', cost: 260, price: 720, weight: 3, demand: 'Средний', icon: 'phone' },
    { id: 'mug', name: 'Термокружка 450 мл', sub: 'Для офиса и прогулок', desc: 'Держит тепло до шести часов. Покупают в подарок и для себя — выше чек, но и закупка дороже.', cost: 680, price: 1700, weight: 2, demand: 'Средний', icon: 'mug' },
  ];
  const OWN_PRODUCTS = [
    { id: 'bottle', name: 'Умная бутылка AquaPulse', sub: 'Твой первый бренд', desc: 'Бутылка с датчиком температуры и стильным корпусом. Высокая маржа и заметно более высокий спрос.', devCost: 4000, unitCost: 420, price: 1550, weight: 7, demand: 'Высокий', icon: 'bottle' },
    { id: 'lamp', name: 'Ночник MoonGlow', sub: 'Дизайнерский свет', desc: 'Лампа с мягким светом и плавной регулировкой яркости. Любимый товар для подарков.', devCost: 18000, unitCost: 1800, price: 6600, weight: 5, demand: 'Высокий', icon: 'lamp' },
    { id: 'backpack', name: 'Рюкзак CityPack', sub: 'Флагманский продукт', desc: 'Городской рюкзак с защищённым отделением для ноутбука. Самая высокая цена и самая большая прибыль.', devCost: 80000, unitCost: 7200, price: 25000, weight: 3, demand: 'Средний', icon: 'backpack' },
  ];
  const UPGRADES = [
    { id: 'design', name: 'Дизайн сайта', desc: 'Понятная витрина и красивые карточки товаров удерживают посетителей и повышают конверсию.', baseCost: 1500, growth: 1.65, max: 10, icon: 'design', effect: (l) => `+${15 * l}% к конверсии` },
    { id: 'support', name: 'Служба поддержки', desc: 'Быстрые ответы покупателям повышают доверие и репутацию магазина.', baseCost: 2400, growth: 1.7, max: 10, icon: 'support', effect: (l) => `+${10 * l}% к трафику и +${4 * l}% к конверсии` },
    { id: 'wholesale', name: 'Оптовые закупки', desc: 'Прямые контракты с поставщиками снижают закупочную цену каждой партии.', baseCost: 3200, growth: 1.75, max: 7, icon: 'wholesale', effect: (l) => `−${6 * l}% к закупке у поставщиков` },
    { id: 'logistics', name: 'Своя логистика', desc: 'Курьерская доставка и склад «под рукой» увеличивают поток заказов.', baseCost: 2800, growth: 1.7, max: 10, icon: 'logistics', effect: (l) => `+${10 * l}% к конверсии и +${5 * l}% к трафику` },
  ];
  const ADS = [
    { id: 'social', name: 'Соцсети', desc: 'Таргетированные посты и короткие ролики приводят первых покупателей.', baseCost: 900, growth: 1.55, max: 12, traffic: 3, icon: 'social' },
    { id: 'context', name: 'Контекстная реклама', desc: 'Объявления в поиске ловят клиентов в момент покупки.', baseCost: 4200, growth: 1.6, max: 12, traffic: 10, icon: 'context' },
    { id: 'bloggers', name: 'Обзоры у блогеров', desc: 'Популярные авторы рекомендуют твой магазин своей аудитории.', baseCost: 15000, growth: 1.65, max: 12, traffic: 32, icon: 'bloggers' },
    { id: 'boards', name: 'Наружная реклама', desc: 'Билборды и баннеры в городе приводят большой поток посетителей.', baseCost: 55000, growth: 1.7, max: 10, traffic: 100, icon: 'boards' },
  ];

  const upgradeCost = (def, level) => Math.round(def.baseCost * Math.pow(def.growth, level));
  const adCost = (def, level) => Math.round(def.baseCost * Math.pow(def.growth, level));

  let state = null;
  let rt = null;
  let selectedNiche = 'tech';

  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pad2 = (n) => String(n).padStart(2, '0');
  function makeConsoleCode(day, used) {
    let text;
    do {
      let tail = '';
      for (let i = 0; i < 4; i++) tail += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      text = `CS${pad2(day)}-${tail}`;
    } while (used.has(text));
    return text;
  }
  function makeConsoleDay(day) {
    const flags = [true, true, false];
    for (let i = flags.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [flags[i], flags[j]] = [flags[j], flags[i]]; }
    const used = new Set();
    const codes = flags.map((valid, i) => {
      const text = makeConsoleCode(day, used); used.add(text);
      return { id: 'c' + (i + 1), text, valid };
    });
    return { codes, pickedId: null, reward: 0 };
  }
  function addConsoleLog(text) {
    if (!state) return;
    if (!Array.isArray(state.consoleLog)) state.consoleLog = [];
    state.consoleLog.unshift(String(text).slice(0, 220));
    if (state.consoleLog.length > 12) state.consoleLog.length = 12;
  }

  function defaultLevels() { return { design: 0, support: 0, wholesale: 0, logistics: 0 }; }
  function defaultAds() { return { social: 0, context: 0, bloggers: 0, boards: 0 }; }
  function defaultSupplier() { return { stickers: 5, case: 0, mug: 0 }; }
  function defaultOwn() { return { bottle: { developed: false, stock: 0 }, lamp: { developed: false, stock: 0 }, backpack: { developed: false, stock: 0 } }; }

  function createNewState(siteName, niche) {
    const cleanName = String(siteName || '').trim().slice(0, 24) || 'Мой магазин';
    return {
      version: 1, siteName: cleanName, niche: NICHES[niche] ? niche : 'tech',
      cash: 5000, totalRevenue: 0, totalUnits: 0,
      levels: defaultLevels(), ads: defaultAds(), supplier: defaultSupplier(), own: defaultOwn(),
      day: 1, dayTime: 0, console: makeConsoleDay(1),
      consoleLog: ['[День 01] Канал открыт. Получено 3 варианта кода: 2 верных, 1 неверный.'],
      consoleStats: { picked: 0, valid: 0, invalid: 0 },
      events: [{ text: `Сайт «${cleanName}» запущен. Стартовая партия стикеров уже на складе!`, kind: 'goal', at: Date.now() }],
      victoryShown: false, startedAt: Date.now(),
    };
  }
  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!raw || raw.version !== 1 || typeof raw.siteName !== 'string' || !NICHES[raw.niche]) return null;
      const base = createNewState(raw.siteName, raw.niche);
      const clean = { ...base, startedAt: Number(raw.startedAt) || Date.now(), victoryShown: !!raw.victoryShown };
      clean.siteName = raw.siteName.trim().slice(0, 24) || 'Мой магазин';
      clean.cash = clamp(Number(raw.cash) || 0, 0, 1e12);
      clean.totalRevenue = clamp(Number(raw.totalRevenue) || 0, 0, 1e12);
      clean.totalUnits = clamp(Math.floor(Number(raw.totalUnits) || 0), 0, 1e12);
      for (const k of Object.keys(defaultLevels())) clean.levels[k] = clamp(Math.floor(Number(raw.levels && raw.levels[k]) || 0), 0, 10);
      clean.levels.wholesale = clamp(clean.levels.wholesale, 0, 7);
      for (const a of ADS) clean.ads[a.id] = clamp(Math.floor(Number(raw.ads && raw.ads[a.id]) || 0), 0, a.max);
      for (const p of SUPPLIER_PRODUCTS) clean.supplier[p.id] = clamp(Math.floor(Number(raw.supplier && raw.supplier[p.id]) || 0), 0, 1e9);
      for (const p of OWN_PRODUCTS) {
        const src = raw.own && raw.own[p.id] || {};
        clean.own[p.id] = { developed: !!src.developed, stock: clamp(Math.floor(Number(src.stock) || 0), 0, 1e9) };
      }
      if (Array.isArray(raw.events)) clean.events = raw.events.filter((e) => e && typeof e.text === 'string').slice(0, 24).map((e) => ({ text: e.text.slice(0, 220), kind: ['sale', 'buy', 'goal', 'info'].includes(e.kind) ? e.kind : 'info', at: Number(e.at) || Date.now() }));
      clean.day = clamp(Math.floor(Number(raw.day) || 1), 1, 1e9);
      clean.dayTime = clamp(Number(raw.dayTime) || 0, 0, 19.999999);
      let consoleOk = false;
      const rc = raw.console;
      if (rc && Array.isArray(rc.codes) && rc.codes.length === 3) {
        const codes = rc.codes.slice(0, 3).map((c, i) => ({ id: 'c' + (i + 1), text: String(c && c.text || '').slice(0, 24), valid: !!(c && c.valid) }));
        if (codes.every((c) => c.text) && codes.filter((c) => c.valid).length === 2) {
          clean.console = { codes, pickedId: ['c1', 'c2', 'c3'].includes(rc.pickedId) ? rc.pickedId : null, reward: clamp(Number(rc.reward) || 0, 0, 1e9) };
          consoleOk = true;
        }
      }
      if (!consoleOk) clean.console = makeConsoleDay(clean.day);
      clean.consoleLog = Array.isArray(raw.consoleLog) ? raw.consoleLog.filter((x) => typeof x === 'string').slice(0, 12).map((x) => x.slice(0, 220)) : base.consoleLog.slice();
      if (!clean.consoleLog.length) clean.consoleLog = base.consoleLog.slice();
      const cs = raw.consoleStats || {};
      clean.consoleStats = { picked: clamp(Math.floor(Number(cs.picked) || 0), 0, 1e9), valid: clamp(Math.floor(Number(cs.valid) || 0), 0, 1e9), invalid: clamp(Math.floor(Number(cs.invalid) || 0), 0, 1e9) };
      return clean;
    } catch (e) { return null; }
  }
  function saveState() {
    if (!state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* хранилище недоступно */ }
  }

  function calcStats() {
    const n = NICHES[state.niche];
    const lv = state.levels;
    let adTraffic = 0;
    for (const ad of ADS) adTraffic += (state.ads[ad.id] || 0) * ad.traffic;
    const traffic = (BASE_TRAFFIC + adTraffic) * (1 + 0.10 * lv.support + 0.05 * lv.logistics) * n.trafficMult;
    const conversion = BASE_CONV * n.convMult * (1 + 0.15 * lv.design + 0.04 * lv.support + 0.10 * lv.logistics);
    const supplierMult = n.supplierCostMult * (1 - 0.06 * lv.wholesale);
    return { traffic, conversion, supplierMult, ownRevenueMult: n.ownRevenueMult, salesPerSec: traffic * conversion };
  }
  const supplierCost = (p, st = calcStats()) => Math.max(1, Math.round(p.cost * st.supplierMult));
  const ownPrice = (p, st = calcStats()) => Math.round(p.price * st.ownRevenueMult);
  const totalStock = () => SUPPLIER_PRODUCTS.reduce((s, p) => s + (state.supplier[p.id] || 0), 0) + OWN_PRODUCTS.reduce((s, p) => s + (state.own[p.id] && state.own[p.id].developed ? state.own[p.id].stock : 0), 0);

  function addEvent(text, kind = 'info') {
    if (!state) return;
    state.events.unshift({ text, kind, at: Date.now() });
    if (state.events.length > 24) state.events.length = 24;
  }
  function toast(text, kind = '') {
    const root = $('#toastRoot'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' is-' + kind : '');
    el.textContent = text;
    root.appendChild(el);
    setTimeout(() => { el.classList.add('is-hiding'); setTimeout(() => el.remove(), 240); }, 2600);
  }

  function createRt() {
    return { tab: 'shop', salesAcc: 0, incomeWindow: 0, incomeTimer: 0, incomeRate: 0, feedAcc: { units: 0, revenue: 0 }, feedTimer: 0, liveTimer: 0, saveTimer: 0, previewSig: '', hintTimer: 0 };
  }

  /* ---------- Каркас игры ---------- */
  const SHELL_HTML = `
    <div class="dash-grid">
      <section class="panel site-card" aria-label="Мой сайт">
        <div class="site-preview niche-tech" id="sitePreview">
          <div class="browser-bar">
            <span class="browser-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="browser-url" id="siteUrl">https://my-shop.createsite.ru</span>
            <span class="browser-live"><i></i>live</span>
          </div>
          <div class="storefront" id="storefront"></div>
        </div>
        <div class="site-meta">
          <div><span class="eyebrow-small">Мой сайт</span><h1 class="site-title" id="siteTitle">Мой магазин</h1><p class="site-tagline" id="siteTagline"></p></div>
          <span class="badge" id="siteNicheBadge">Технологии</span>
        </div>
        <p class="site-note">Витрина обновляется вместе с дизайном сайта и наличием товаров на складе.</p>
      </section>

      <section class="panel stats-card" aria-label="Показатели бизнеса">
        <div class="goal-head">
          <div><span class="eyebrow-small">Главная цель</span><h2>Заработать 1 000 000 ₽</h2></div>
          <strong class="goal-pct" id="goalPct">0%</strong>
        </div>
        <div class="goal-bar" id="goalBar" role="progressbar" aria-label="Прогресс к миллиону" aria-valuemin="0" aria-valuemax="1000000" aria-valuenow="0"><span class="goal-fill" id="goalFill"></span></div>
        <div class="goal-meta"><span id="goalText">Заработано 0 ₽</span><span id="goalLeft">Осталось 1 000 000 ₽</span></div>
        <div class="stats-grid">
          <div class="stat-tile"><span class="stat-label">Баланс</span><strong id="statCash">5 000 ₽</strong></div>
          <div class="stat-tile"><span class="stat-label">Доход</span><strong id="statIncome">0 ₽ /с</strong></div>
          <div class="stat-tile"><span class="stat-label">Трафик</span><strong id="statTraffic">4 чел./с</strong></div>
          <div class="stat-tile"><span class="stat-label">Конверсия</span><strong id="statConversion">9,0%</strong></div>
        </div>
        <div class="status-line" id="statusLine"><i></i><span id="statusText">Продажи идут: клиенты оформляют заказы на сайте.</span></div>
      </section>
    </div>

    <div class="workspace-grid">
      <section class="panel workspace-panel" aria-label="Управление бизнесом">
        <div class="tabs" role="tablist" aria-label="Разделы бизнеса">
          <button class="tab is-active" type="button" role="tab" aria-selected="true" data-tab="shop">Витрина</button>
          <button class="tab" type="button" role="tab" aria-selected="false" data-tab="develop">Разработка</button>
          <button class="tab" type="button" role="tab" aria-selected="false" data-tab="upgrades">Улучшения</button>
          <button class="tab" type="button" role="tab" aria-selected="false" data-tab="ads">Реклама</button>
          <button class="tab" type="button" role="tab" aria-selected="false" data-tab="console">Консоль</button>
        </div>
        <div class="tab-content" id="tabContent"></div>
      </section>

      <aside class="sidebar">
        <section class="panel feed-panel" aria-label="Лента событий">
          <div class="panel-head"><h2>Лента событий</h2><span class="live-dot">live</span></div>
          <div class="feed" id="feed"></div>
        </section>
        <section class="panel hint-panel" aria-label="Подсказка">
          <span class="hint-tag">Подсказка</span>
          <h2 id="hintTitle">Развивай магазин</h2>
          <p id="hintText"></p>
        </section>
      </aside>
    </div>`;

  function renderShell() {
    const root = $('#gameRoot');
    root.innerHTML = SHELL_HTML;
    const n = NICHES[state.niche];
    $('#siteUrl').textContent = `https://${slugify(state.siteName)}.createsite.ru`;
    $('#siteTitle').textContent = state.siteName;
    $('#siteTagline').textContent = n.hero;
    $('#siteNicheBadge').textContent = n.tag;
    renderPreview(calcStats());
    renderFeed();
    renderTab();
    updateLiveDom();
    updateHint();
  }

  function renderPreview(st = calcStats()) {
    const host = $('#sitePreview'); if (!host) return;
    host.className = `site-preview niche-${state.niche}`;
    const n = NICHES[state.niche];
    const stocked = [];
    for (const p of OWN_PRODUCTS) { const own = state.own[p.id]; if (own && own.developed && own.stock > 0) stocked.push({ name: p.name, price: ownPrice(p, st), stock: own.stock, own: true }); }
    for (const p of SUPPLIER_PRODUCTS) { const qty = state.supplier[p.id] || 0; if (qty > 0) stocked.push({ name: p.name, price: p.price, stock: qty, own: false }); }
    stocked.sort((a, b) => b.price - a.price);
    const shown = stocked.slice(0, 3);
    const online = Math.max(1, Math.round(st.traffic * 2.4));
    const designTag = state.levels.design >= 5 ? 'Дизайн PRO' : state.levels.design >= 1 ? `Дизайн · ур. ${state.levels.design}` : 'Базовый дизайн';
    const storefront = $('#storefront');
    if (!storefront) return;
    storefront.innerHTML = `<div class="store-hero">
        <span class="store-kicker">${esc(n.tag)}</span>
        <h2 class="store-title">${esc(state.siteName)}</h2>
        <p class="store-desc">${esc(n.hero)}</p>
        <div class="store-badges"><span>${esc(designTag)}</span><span>${num(online)} ${plural(online, 'человек', 'человека', 'человек')} на сайте</span></div>
      </div>
      <div class="store-products">
        ${shown.length ? shown.map((p) => `<div class="store-product"><strong>${esc(p.name)}</strong><span><b>${money(p.price)}</b>${p.stock > 0 ? `<i>${num(p.stock)} шт.</i>` : ''}</span></div>`).join('') : `<div class="store-empty">Витрина пока пустая — закупи товары или запусти производство, чтобы клиенты начали покупать.</div>`}
      </div>`;
  }

  function renderFeed() {
    const feed = $('#feed'); if (!feed) return;
    if (!state.events.length) { feed.innerHTML = '<p class="feed-empty">Здесь появятся продажи, закупки и важные события твоего магазина.</p>'; return; }
    feed.innerHTML = state.events.map((e) => `<div class="feed-item is-${esc(e.kind)}"><i></i><div><p>${esc(e.text)}</p><time>${new Date(e.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</time></div></div>`).join('');
  }

  function pipsHtml(level, max) {
    return `<span class="level-pips" aria-hidden="true">${Array.from({ length: max }, (_, i) => `<span class="pip${i < level ? ' is-on' : ''}"></span>`).join('')}</span>`;
  }
  function stockLineHtml(key) {
    const [kind, id] = key.split(':');
    const val = kind === 'supplier' ? (state.supplier[id] || 0) : ((state.own[id] && state.own[id].stock) || 0);
    return `<span>На складе</span><strong>${num(val)} шт.</strong>${val <= 0 ? '<span class="out">Нет в наличии</span>' : ''}`;
  }

  function consoleTabHtml() {
    const con = state.console || makeConsoleDay(state.day);
    const picked = con.pickedId ? con.codes.find((c) => c.id === con.pickedId) : null;
    const pickedValid = !!(picked && picked.valid);
    const remaining = Math.max(0, 20 - (state.dayTime || 0));
    const codesHtml = con.codes.map((c, i) => {
      let cls = 'console-code', status = 'выбрать';
      if (picked) {
        cls += c.valid ? ' is-valid' : ' is-invalid';
        status = c.valid ? 'верный' : 'неверный';
        if (c.id === con.pickedId) { cls += ' is-picked'; status += ' · выбран'; }
      }
      return `<button class="${cls}" type="button" data-action="pick-code" data-id="${esc(c.id)}"${picked ? ' disabled' : ''} aria-label="Код ${esc(c.text)}${picked ? (c.valid ? ', верный' : ', неверный') : ''}"><span class="console-code-num">0${i + 1}</span><code>${esc(c.text)}</code><span class="console-code-status">${status}</span></button>`;
    }).join('');
    const logs = (state.consoleLog || []).slice(0, 12).map((line) => `<div class="console-log-line">${esc(line)}</div>`).join('');
    const resultHtml = picked
      ? `<div class="console-result${pickedValid ? '' : ' is-bad'}">${pickedValid ? `Код выбран верно. Бонус +${money(con.reward || 0)} зачислен на баланс.` : 'Выбран неверный код. Сегодня попытка использована — новые варианты придут в следующий день.'}</div>`
      : '';
    const stats = state.consoleStats || { picked: 0, valid: 0, invalid: 0 };
    return `<div class="tab-head"><h2>Консоль · ежедневные коды</h2><p>Каждый игровой день длится 20 секунд. В начале дня консоль выдаёт три варианта кода: два верных и один неверный. Выбери один вариант — за верный код на баланс придёт бонус.</p></div>
      <div class="console-window">
        <div class="console-bar"><span class="console-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="console-path">root@createsite:~/console</span><span class="console-day">День <strong id="consoleDay">${state.day}</strong></span></div>
        <div class="console-screen">
          <div class="console-timer-row">
            <div class="console-timer-head"><span>До следующего дня и новых кодов</span><strong id="consoleTimer">${remaining.toFixed(1)} с</strong></div>
            <div class="console-progress" aria-hidden="true"><span id="consoleDayFill" style="width:${clamp((state.dayTime / 20) * 100, 0, 100).toFixed(1)}%"></span></div>
          </div>
          <div class="console-log" id="consoleLog" aria-live="polite">${logs}</div>
          <div class="console-prompt"><span class="console-prompt-mark">&gt;</span><span>${picked ? 'Попытка на сегодня использована. Жди новый день.' : 'Выбери один из трёх вариантов кода: два верных, один неверный.'}</span><span class="console-cursor" aria-hidden="true"></span></div>
          <div class="console-codes">${codesHtml}</div>
          ${resultHtml}
          <div class="console-stats"><span>Успешных кодов: ${stats.valid}</span><span>Ошибок: ${stats.invalid}</span><span>Попыток: ${stats.picked}</span><span>День: ${state.day}</span></div>
        </div>
      </div>
      <div class="console-help">
        <div><strong>20 секунд = день</strong>Таймер идёт сам. Когда он достигает нуля, счётчик дня растёт, а старые коды заменяются новыми.</div>
        <div><strong>2 верных · 1 неверный</strong>Верный код приносит бонус на баланс: 300 ₽ + 1% накопленной выручки. Неверный просто сгорает.</div>
        <div><strong>Одна попытка в день</strong>Выбери код до конца дня. После выбора все три варианта подсвечиваются: какие были верными, а какой нет.</div>
      </div>`;
  }

  function renderTab() {
    const host = $('#tabContent'); if (!host || !state) return;
    const tab = rt.tab;
    $$('.tab').forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    const st = calcStats();
    if (tab === 'shop') {
      host.innerHTML = `<div class="tab-head"><h2>Витрина · товары у поставщиков</h2><p>Закупай партии у поставщиков и продавай клиентам с наценкой. Клиенты покупают автоматически, пока товар есть на складе.</p></div>
        <div class="cards-grid">${SUPPLIER_PRODUCTS.map((p) => {
          const unit = supplierCost(p, st); const stock = state.supplier[p.id] || 0;
          return `<article class="offer-card">
            <div class="offer-top"><span class="offer-ico">${ICONS[p.icon] || ICONS.box}</span><div class="offer-title-wrap"><h3 class="offer-title">${esc(p.name)}</h3><p class="offer-sub">${esc(p.sub)}</p></div></div>
            <p class="offer-desc">${esc(p.desc)}</p>
            <div class="offer-metrics">
              <div class="metric-chip"><span>Закупка</span><strong>${money(unit)}</strong></div>
              <div class="metric-chip"><span>Цена</span><strong>${money(p.price)}</strong></div>
              <div class="metric-chip"><span>Прибыль</span><strong class="pos">+${money(p.price - unit)}</strong></div>
              <div class="metric-chip"><span>Спрос</span><strong>${p.demand}</strong></div>
            </div>
            <div class="stock-line" data-stock-wrap="supplier:${p.id}">${stockLineHtml('supplier:' + p.id)}</div>
            <div class="buy-row">${[1, 10, 100].map((qty) => { const cost = unit * qty; return `<button class="buy-btn${qty === 1 ? ' is-main' : ''}" type="button" data-action="buy-supplier" data-id="${p.id}" data-qty="${qty}" data-cost="${cost}"${state.cash + 1e-6 < cost ? ' disabled' : ''} title="Закупить ${qty} шт. за ${money(cost)}">×${qty}<small>${money(cost)}</small></button>`; }).join('')}</div>
          </article>`;
        }).join('')}</div>`;
    } else if (tab === 'develop') {
      host.innerHTML = `<div class="tab-head"><h2>Разработка · свои товары</h2><p>Придумай собственный продукт, вложи средства в разработку и запусти производство. Свои товары продаются с большей прибылью.</p></div>
        <div class="cards-grid three">${OWN_PRODUCTS.map((p) => {
          const own = state.own[p.id]; const price = ownPrice(p, st); const stock = own.stock || 0;
          const top = `<div class="offer-top"><span class="offer-ico ico-own">${ICONS[p.icon] || ICONS.box}</span><div class="offer-title-wrap"><h3 class="offer-title">${esc(p.name)}</h3><p class="offer-sub">${esc(p.sub)}${own.developed ? ' · твой продукт' : ''}</p></div></div>`;
          const metrics = `<div class="offer-metrics">
              <div class="metric-chip"><span>Себестоимость</span><strong>${money(p.unitCost)}</strong></div>
              <div class="metric-chip"><span>Цена продажи</span><strong>${money(price)}</strong></div>
              <div class="metric-chip"><span>Прибыль</span><strong class="pos">+${money(price - p.unitCost)}</strong></div>
              <div class="metric-chip"><span>Спрос</span><strong>${p.demand}</strong></div>
            </div>`;
          if (!own.developed) {
            return `<article class="offer-card is-own">${top}<p class="offer-desc">${esc(p.desc)}</p>${metrics}
              <div class="offer-progress"><span>Статус</span><strong>Идея · не разработан</strong></div>
              <button class="btn btn-primary develop-btn" type="button" data-action="develop" data-id="${p.id}" data-cost="${p.devCost}"${state.cash + 1e-6 < p.devCost ? ' disabled' : ''} title="Разработать товар за ${money(p.devCost)}">Разработать <small>· ${money(p.devCost)}</small></button>
            </article>`;
          }
          return `<article class="offer-card is-own">${top}<p class="offer-desc">${esc(p.desc)}</p>${metrics}
            <div class="stock-line" data-stock-wrap="own:${p.id}">${stockLineHtml('own:' + p.id)}</div>
            <div class="buy-row">${[1, 10, 50].map((qty) => { const cost = p.unitCost * qty; return `<button class="buy-btn${qty === 1 ? ' is-main' : ''}" type="button" data-action="produce-own" data-id="${p.id}" data-qty="${qty}" data-cost="${cost}"${state.cash + 1e-6 < cost ? ' disabled' : ''} title="Произвести ${qty} шт. за ${money(cost)}">×${qty}<small>${money(cost)}</small></button>`; }).join('')}</div>
          </article>`;
        }).join('')}</div>`;
    } else if (tab === 'upgrades') {
      host.innerHTML = `<div class="tab-head"><h2>Улучшения сайта</h2><p>Прокачивай магазин: дизайн и поддержка повышают конверсию, опт снижает закупочные цены, логистика ускоряет продажи.</p></div>
        <div class="cards-grid">${UPGRADES.map((def) => {
          const lvl = state.levels[def.id] || 0; const maxed = lvl >= def.max; const cost = maxed ? 0 : upgradeCost(def, lvl);
          return `<article class="offer-card">
            <div class="offer-top"><span class="offer-ico ico-up">${ICONS[def.icon] || ICONS.box}</span><div class="offer-title-wrap"><h3 class="offer-title">${esc(def.name)}</h3><p class="offer-sub">Уровень ${lvl} из ${def.max}</p></div><span class="badge">${lvl}/${def.max}</span></div>
            <p class="offer-desc">${esc(def.desc)}</p>
            <div class="offer-progress">${pipsHtml(lvl, def.max)}<strong>${esc(def.effect(lvl))}</strong></div>
            ${!maxed ? `<div class="withdraw-note">Следующий уровень: ${esc(def.effect(lvl + 1))}</div>` : ''}
            ${maxed ? `<button class="btn btn-ghost develop-btn" type="button" disabled>Максимальный уровень</button>` : `<button class="btn btn-soft develop-btn" type="button" data-action="upgrade" data-id="${def.id}" data-cost="${cost}"${state.cash + 1e-6 < cost ? ' disabled' : ''}>Улучшить <small>· ${money(cost)}</small></button>`}
          </article>`;
        }).join('')}</div>`;
    } else if (tab === 'console') {
      host.innerHTML = consoleTabHtml();
    } else {
      host.innerHTML = `<div class="tab-head"><h2>Реклама · приводи посетителей</h2><p>Каждый рекламный канал увеличивает постоянный трафик сайта. Чем больше людей заходит — тем больше покупок при наличии товара.</p></div>
        <div class="cards-grid">${ADS.map((ad) => {
          const lvl = state.ads[ad.id] || 0; const maxed = lvl >= ad.max; const cost = maxed ? 0 : adCost(ad, lvl);
          const total = lvl * ad.traffic;
          return `<article class="offer-card">
            <div class="offer-top"><span class="offer-ico ico-ad">${ICONS[ad.icon] || ICONS.box}</span><div class="offer-title-wrap"><h3 class="offer-title">${esc(ad.name)}</h3><p class="offer-sub">Канал №${ADS.findIndex((a) => a.id === ad.id) + 1} · уровень ${lvl} из ${ad.max}</p></div><span class="badge">+${ad.traffic}/с за ур.</span></div>
            <p class="offer-desc">${esc(ad.desc)}</p>
            <div class="offer-progress">${pipsHtml(lvl, ad.max)}<strong>Сейчас: +${num(total)} чел./с</strong></div>
            <div class="offer-metrics"><div class="metric-chip"><span>Следующий шаг</span><strong class="pos">+${num(ad.traffic)} чел./с</strong></div><div class="metric-chip"><span>Всего с канала</span><strong>${trafficLabel(total)}</strong></div></div>
            ${maxed ? `<button class="btn btn-ghost develop-btn" type="button" disabled>Максимальный уровень</button>` : `<button class="btn btn-soft develop-btn" type="button" data-action="buy-ad" data-id="${ad.id}" data-cost="${cost}"${state.cash + 1e-6 < cost ? ' disabled' : ''}>Запустить рекламу <small>· ${money(cost)}</small></button>`}
          </article>`;
        }).join('')}</div>`;
    }
  }

  function updateLiveDom() {
    if (!state) return;
    const st = calcStats();
    const cashStr = money(state.cash);
    const set = (id, text) => { const el = $('#' + id); if (el) el.textContent = text; };
    set('hdrCash', cashStr); set('statCash', cashStr);
    set('statIncome', `${money(rt.incomeRate)} /с`);
    set('statTraffic', trafficLabel(st.traffic));
    set('statConversion', pctLabel(st.conversion * 100));
    const ratio = clamp(state.totalRevenue / GOAL, 0, 1);
    const pct = ratio * 100;
    const pctText = ratio >= 1 ? '100%' : pct >= 10 ? `${Math.floor(pct)}%` : `${pct.toFixed(1).replace('.', ',')}%`;
    set('goalPct', pctText); set('hdrGoal', pctText);
    const fill = $('#goalFill'); if (fill) fill.style.width = `${Math.min(100, pct).toFixed(2)}%`;
    const bar = $('#goalBar'); if (bar) bar.setAttribute('aria-valuenow', String(Math.min(GOAL, Math.floor(state.totalRevenue))));
    set('goalText', `Заработано ${money(state.totalRevenue)}`);
    set('goalLeft', state.totalRevenue >= GOAL ? 'Цель достигнута!' : `Осталось ${money(GOAL - state.totalRevenue)}`);
    const stock = totalStock();
    const line = $('#statusLine'); const lineText = $('#statusText');
    if (line && lineText) {
      let msg, cls = 'status-line', warn = false, win = false;
      if (state.totalRevenue >= GOAL) { msg = 'Миллион заработан! Продолжай развивать сайт и ставь новые рекорды.'; win = true; }
      else if (stock <= 0) { msg = 'Товар закончился — клиентам нечего купить. Закупи партию в «Витрине» или запусти производство.'; warn = true; }
      else { msg = `Продажи идут: на складе ${num(stock)} ${plural(stock, 'товар', 'товара', 'товаров')}, клиенты оформляют заказы.`; }
      lineText.textContent = msg;
      line.className = cls + (warn ? ' is-warn' : '') + (win ? ' is-win' : '');
    }
    $$('[data-stock-wrap]').forEach((el) => { const key = el.dataset.stockWrap; const [kind, id] = key.split(':'); const val = kind === 'supplier' ? (state.supplier[id] || 0) : ((state.own[id] && state.own[id].stock) || 0); el.innerHTML = `<span>На складе</span><strong>${num(val)} шт.</strong>${val <= 0 ? '<span class="out">Нет в наличии</span>' : ''}`; });
    $$('[data-cost]').forEach((btn) => { const cost = Number(btn.dataset.cost) || 0; const shouldDisable = state.cash + 1e-6 < cost; if (btn.disabled !== shouldDisable) btn.disabled = shouldDisable; });
    const consoleTimer = $('#consoleTimer');
    if (consoleTimer) {
      const cDay = $('#consoleDay'); if (cDay) cDay.textContent = String(state.day);
      const remaining = Math.max(0, 20 - (state.dayTime || 0));
      consoleTimer.textContent = `${remaining.toFixed(1)} с`;
      const fill = $('#consoleDayFill');
      if (fill) fill.style.width = `${clamp(((state.dayTime || 0) / 20) * 100, 0, 100).toFixed(1)}%`;
    }
    const sig = `${state.levels.design}|${state.siteName}|${state.niche}|${SUPPLIER_PRODUCTS.map((p) => state.supplier[p.id] || 0).join(',')}|${OWN_PRODUCTS.map((p) => `${state.own[p.id].developed ? 1 : 0}:${state.own[p.id].stock || 0}`).join(',')}`;
    if (sig !== rt.previewSig) { rt.previewSig = sig; renderPreview(st); updateHint(); }
  }

  function updateHint() {
    if (!state) return;
    const title = $('#hintTitle'), text = $('#hintText'); if (!title || !text) return;
    const stock = totalStock();
    const allOwn = OWN_PRODUCTS.every((p) => state.own[p.id].developed);
    const cheapestUpgrade = Math.min(...UPGRADES.map((u) => { const lvl = state.levels[u.id] || 0; return lvl >= u.max ? Infinity : upgradeCost(u, lvl); }));
    const cheapestAd = Math.min(...ADS.map((a) => { const lvl = state.ads[a.id] || 0; return lvl >= a.max ? Infinity : adCost(a, lvl); }));
    if (state.totalRevenue >= GOAL) {
      title.textContent = 'Миллион в кармане'; text.textContent = 'Главная цель достигнута. Продолжай играть, развивай сайт и проверь, сколько ещё сможешь заработать.';
    } else if (stock <= 0) {
      title.textContent = 'Заполни витрину'; text.textContent = 'На складе пусто, поэтому посетители уходят без покупок. Открой «Витрину» и закупи товар — стикеры стоят дешевле всего.';
    } else if (!allOwn && state.cash >= OWN_PRODUCTS[0].devCost && !state.own.bottle.developed) {
      title.textContent = 'Пора создать свой товар'; text.textContent = 'В разделе «Разработка» можно вложить средства в собственный продукт. Умная бутылка даёт гораздо больше прибыли с продажи, чем перепродажа стикеров.';
    } else if (state.cash >= cheapestAd) {
      title.textContent = 'Приведи больше клиентов'; text.textContent = 'Запусти рекламу в разделе «Реклама»: социальные сети и контекст увеличивают постоянный трафик. Следи, чтобы товара хватало под новый поток.';
    } else if (state.cash >= cheapestUpgrade) {
      title.textContent = 'Прокачай магазин'; text.textContent = 'Улучшения в разделе «Улучшения» повышают конверсию или снижают закупочную цену. Особенно полезны дизайн сайта и оптовые закупки.';
    } else if (!allOwn) {
      title.textContent = 'Копи на разработку'; text.textContent = 'Продавай ходовые товары и копи средства на разработку следующего собственного продукта — у него выше цена и маржа.';
    } else {
      title.textContent = 'Масштабируй бизнес'; text.textContent = 'Производи партии своих товаров, расширяй рекламные каналы и улучшай конверсию. Цель — 1 000 000 ₽ выручки — уже близко.';
    }
  }

  /* ---------- Модальные окна, победа и сброс ---------- */
  function openModal(html, cls = '') {
    const root = $('#modalRoot'); if (!root) return;
    root.innerHTML = `<div class="modal-backdrop" data-backdrop><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  }
  function closeModal() { const root = $('#modalRoot'); if (root) root.innerHTML = ''; }

  function showVictoryModal() {
    if (!state) return;
    state.victoryShown = true;
    addEvent('Цель достигнута: выручка магазина превысила 1 000 000 ₽!', 'goal');
    saveState();
    const colors = ['#f2f2f2', '#a3a3a3', '#d4d4d4', '#7a7a7a', '#ffffff'];
    const confetti = Array.from({ length: 18 }, (_, i) => `<span class="confetti" style="left:${(4 + i * 5.2).toFixed(1)}%;background:${colors[i % colors.length]};--dur:${(2.1 + Math.random() * 1.8).toFixed(2)}s;--delay:${(Math.random() * 1.5).toFixed(2)}s"></span>`).join('');
    const mins = Math.max(1, Math.round((Date.now() - (state.startedAt || Date.now())) / 60000));
    openModal(`<div class="modal is-win">${confetti}
      <div class="modal-kicker">Победа</div>
      <h2>Миллион заработан!</h2>
      <span class="win-amount">1 000 000 ₽</span>
      <p>Твой сайт «${esc(state.siteName)}» принёс первую миллионную выручку. Клиенты довольны, сайт растёт — впереди новые рекорды.</p>
      <div class="modal-stats"><span>Время: <strong>${num(mins)} мин</strong></span><span>Продано: <strong>${num(state.totalUnits)} шт.</strong></span><span>Баланс: <strong>${money(state.cash)}</strong></span></div>
      <div class="modal-actions"><button class="btn btn-primary" type="button" data-modal-action="continue">Продолжить игру</button><button class="btn btn-ghost" type="button" data-modal-action="reset-ask">Новый бизнес</button></div>
    </div>`, 'is-win');
    renderFeed();
  }

  function showConfirmReset() {
    openModal(`<div class="modal-kicker">Сброс прогресса</div>
      <h2>Начать заново?</h2>
      <p>Текущий сайт, баланс, товары, улучшения, реклама и рекорды будут удалены. Это действие нельзя отменить.</p>
      <div class="modal-actions"><button class="btn btn-ghost" type="button" data-modal-action="cancel">Остаться</button><button class="btn btn-danger" type="button" data-modal-action="reset-confirm">Удалить и начать заново</button></div>`);
  }

  /* ---------- Действия игрока ---------- */
  function afterAction() {
    if (!state) return;
    saveState();
    renderTab();
    renderFeed();
    updateLiveDom();
    updateHint();
  }

  function buySupplier(id, qty) {
    const p = SUPPLIER_PRODUCTS.find((x) => x.id === id); if (!p) return;
    const q = Math.max(1, Math.floor(Number(qty) || 1));
    const unit = supplierCost(p);
    const cost = unit * q;
    if (state.cash + 1e-6 < cost) { toast(`Не хватает ${money(cost - state.cash)} на закупку`, 'warn'); return; }
    state.cash -= cost;
    state.supplier[id] = (state.supplier[id] || 0) + q;
    addEvent(`Закуплено ${num(q)} шт. «${p.name}» за ${money(cost)}`, 'buy');
    toast(`На склад поступило ${num(q)} шт. «${p.name}»`, 'good');
    afterAction();
  }

  function developOwn(id) {
    const p = OWN_PRODUCTS.find((x) => x.id === id); if (!p) return;
    const own = state.own[id];
    if (!own || own.developed) return;
    if (state.cash + 1e-6 < p.devCost) { toast(`Не хватает ${money(p.devCost - state.cash)} на разработку`, 'warn'); return; }
    state.cash -= p.devCost;
    own.developed = true;
    addEvent(`Разработан собственный товар «${p.name}» за ${money(p.devCost)}`, 'goal');
    toast(`Товар «${p.name}» готов к производству!`, 'good');
    afterAction();
  }

  function produceOwn(id, qty) {
    const p = OWN_PRODUCTS.find((x) => x.id === id); if (!p) return;
    const own = state.own[id];
    if (!own || !own.developed) return;
    const q = Math.max(1, Math.floor(Number(qty) || 1));
    const cost = p.unitCost * q;
    if (state.cash + 1e-6 < cost) { toast(`Не хватает ${money(cost - state.cash)} на производство`, 'warn'); return; }
    state.cash -= cost;
    own.stock = (own.stock || 0) + q;
    addEvent(`Произведено ${num(q)} шт. «${p.name}» за ${money(cost)}`, 'buy');
    toast(`Произведено ${num(q)} шт. «${p.name}»`, 'good');
    afterAction();
  }

  function upgradeLevel(id) {
    const def = UPGRADES.find((x) => x.id === id); if (!def) return;
    const lvl = state.levels[id] || 0;
    if (lvl >= def.max) { toast('Улучшение уже максимального уровня', 'warn'); return; }
    const cost = upgradeCost(def, lvl);
    if (state.cash + 1e-6 < cost) { toast(`Не хватает ${money(cost - state.cash)} на улучшение`, 'warn'); return; }
    state.cash -= cost;
    state.levels[id] = lvl + 1;
    addEvent(`Улучшение «${def.name}» прокачано до уровня ${lvl + 1} за ${money(cost)}`, 'buy');
    toast(`«${def.name}»: уровень ${lvl + 1}`, 'good');
    afterAction();
  }

  function buyAd(id) {
    const ad = ADS.find((x) => x.id === id); if (!ad) return;
    const lvl = state.ads[id] || 0;
    if (lvl >= ad.max) { toast('Этот рекламный канал уже максимального уровня', 'warn'); return; }
    const cost = adCost(ad, lvl);
    if (state.cash + 1e-6 < cost) { toast(`Не хватает ${money(cost - state.cash)} на рекламу`, 'warn'); return; }
    state.cash -= cost;
    state.ads[id] = lvl + 1;
    addEvent(`Запущена реклама «${ad.name}»: уровень ${lvl + 1} за ${money(cost)} (+${ad.traffic} чел./с)`, 'buy');
    toast(`Реклама «${ad.name}» запущена: +${ad.traffic} посетителей/с`, 'good');
    afterAction();
  }

  function pickConsoleCode(id) {
    if (!state || !state.console || state.console.pickedId) return;
    const chosen = state.console.codes.find((c) => c.id === id); if (!chosen) return;
    state.console.pickedId = chosen.id;
    state.consoleStats = state.consoleStats || { picked: 0, valid: 0, invalid: 0 };
    state.consoleStats.picked += 1;
    if (chosen.valid) {
      const reward = Math.max(200, Math.round(300 + state.totalRevenue * 0.01));
      state.console.reward = reward;
      state.cash += reward;
      state.consoleStats.valid += 1;
      addConsoleLog(`[День ${pad2(state.day)}] Код ${chosen.text} принят. Бонус +${money(reward)} зачислен на баланс.`);
      toast(`Код принят: +${money(reward)} на баланс`, 'good');
    } else {
      state.console.reward = 0;
      state.consoleStats.invalid += 1;
      addConsoleLog(`[День ${pad2(state.day)}] Код ${chosen.text} отклонён: неверный код.`);
      toast('Неверный код — попытка использована до следующего дня', 'warn');
    }
    saveState();
    renderTab();
    updateLiveDom();
  }

  /* ---------- Продажи ---------- */
  function tick(dt) {
    if (!state || dt <= 0) return;
    const st = calcStats();
    state.dayTime = (Number(state.dayTime) || 0) + dt;
    if (state.dayTime >= 20) {
      while (state.dayTime >= 20) { state.dayTime -= 20; state.day = (Number(state.day) || 1) + 1; }
      state.console = makeConsoleDay(state.day);
      addConsoleLog(`[День ${pad2(state.day)}] Поступили новые варианты кода: 2 верных, 1 неверный.`);
      saveState();
      if (rt.tab === 'console') renderTab();
      updateLiveDom();
    }
    rt.incomeTimer += dt;
    rt.salesAcc += st.salesPerSec * dt;
    let attempts = Math.floor(rt.salesAcc);
    if (attempts > 0) {
      rt.salesAcc -= attempts;
      attempts = Math.min(attempts, 500);
      const pool = [];
      for (const p of SUPPLIER_PRODUCTS) { const q = state.supplier[p.id] || 0; if (q > 0) pool.push({ kind: 'supplier', id: p.id, price: p.price, weight: p.weight, stock: q }); }
      for (const p of OWN_PRODUCTS) { const o = state.own[p.id]; if (o && o.developed && o.stock > 0) pool.push({ kind: 'own', id: p.id, price: ownPrice(p, st), weight: p.weight, stock: o.stock }); }
      let units = 0, revenue = 0;
      for (let i = 0; i < attempts && pool.length; i++) {
        let total = 0; for (const item of pool) total += item.weight;
        let r = Math.random() * total;
        let chosen = pool[pool.length - 1];
        for (const item of pool) { r -= item.weight; if (r <= 0) { chosen = item; break; } }
        chosen.stock -= 1;
        if (chosen.kind === 'supplier') state.supplier[chosen.id] -= 1;
        else state.own[chosen.id].stock -= 1;
        units += 1; revenue += chosen.price;
        if (chosen.stock <= 0) { const idx = pool.indexOf(chosen); if (idx >= 0) pool.splice(idx, 1); }
      }
      if (units > 0) {
        state.cash += revenue;
        state.totalRevenue += revenue;
        state.totalUnits += units;
        rt.incomeWindow += revenue;
        rt.feedAcc.units += units;
        rt.feedAcc.revenue += revenue;
        if (state.totalRevenue >= GOAL && !state.victoryShown) {
          updateLiveDom(); renderTab();
          showVictoryModal();
        }
      }
    }
    if (rt.incomeTimer >= 1) {
      rt.incomeRate = rt.incomeWindow / rt.incomeTimer;
      rt.incomeWindow = 0; rt.incomeTimer = 0;
    }
    rt.feedTimer -= dt;
    if (rt.feedTimer <= 0 && rt.feedAcc.units > 0) {
      const f = rt.feedAcc;
      addEvent(`Клиенты купили ${num(f.units)} ${plural(f.units, 'товар', 'товара', 'товаров')} на ${money(f.revenue)}`, 'sale');
      rt.feedAcc = { units: 0, revenue: 0 };
      rt.feedTimer = 1.2;
      renderFeed();
    }
  }

  /* ---------- Запуск и события ---------- */
  function startNewGame(name, niche) {
    state = createNewState(name, niche);
    rt = createRt();
    saveState();
    const setup = $('#setupScreen'); if (setup) setup.hidden = true;
    const note = $('#topbarNote'); if (note) note.hidden = true;
    const actions = $('#topbarGame'); if (actions) actions.hidden = false;
    const root = $('#gameRoot'); if (root) root.hidden = false;
    renderShell();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindStaticEvents() {
    // Выбор ниши
    const grid = $('#nicheGrid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('.niche-option'); if (!btn) return;
        selectedNiche = btn.dataset.niche || 'tech';
        $$('.niche-option', grid).forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); });
      });
    }
    const form = $('#setupForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('#siteNameInput');
        const name = (input ? input.value : '').trim();
        if (name.length < 2) { toast('Придумай название сайта — хотя бы 2 символа', 'warn'); if (input) input.focus(); return; }
        startNewGame(name.slice(0, 24), selectedNiche);
      });
    }
    const reset = $('#btnReset');
    if (reset) reset.addEventListener('click', () => { if (state) showConfirmReset(); });

    // Делегирование кликов в игровой области
    const root = $('#gameRoot');
    if (root) {
      root.addEventListener('click', (e) => {
        const tab = e.target.closest('.tab[data-tab]');
        if (tab && rt) { rt.tab = tab.dataset.tab; renderTab(); return; }
        const btn = e.target.closest('[data-action]'); if (!btn || !state) return;
        const action = btn.dataset.action; const id = btn.dataset.id; const qty = Number(btn.dataset.qty) || 1;
        if (action === 'buy-supplier') buySupplier(id, qty);
        else if (action === 'develop') developOwn(id);
        else if (action === 'produce-own') produceOwn(id, qty);
        else if (action === 'upgrade') upgradeLevel(id);
        else if (action === 'buy-ad') buyAd(id);
        else if (action === 'pick-code') pickConsoleCode(id);
      });
    }

    // Модальные окна
    const modal = $('#modalRoot');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-backdrop')) { closeModal(); return; }
        const btn = e.target.closest('[data-modal-action]'); if (!btn) return;
        const action = btn.dataset.modalAction;
        if (action === 'continue' || action === 'cancel' || action === 'close') { closeModal(); return; }
        if (action === 'reset-ask') { showConfirmReset(); return; }
        if (action === 'reset-confirm') {
          try { localStorage.removeItem(SAVE_KEY); } catch (err) {}
          state = null; rt = null; closeModal();
          window.location.reload();
        }
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#modalRoot') && $('#modalRoot').children.length) closeModal();
    });
    window.addEventListener('beforeunload', saveState);
  }

  let timerId = 0;
  let lastTs = 0;
  function loop() {
    const now = performance.now();
    const dt = lastTs ? Math.min(2, Math.max(0, (now - lastTs) / 1000)) : 0;
    lastTs = now;
    if (state && rt) {
      tick(dt);
      rt.liveTimer += dt;
      if (rt.liveTimer >= 0.1) { rt.liveTimer = 0; updateLiveDom(); }
      rt.saveTimer += dt;
      if (rt.saveTimer >= 2.5) { rt.saveTimer = 0; saveState(); }
    }
  }

  function init() {
    bindStaticEvents();
    if (timerId) return;
    timerId = setInterval(loop, 100);
    const saved = loadState();
    if (saved) {
      state = saved;
      rt = createRt();
      const setup = $('#setupScreen'); if (setup) setup.hidden = true;
      const note = $('#topbarNote'); if (note) note.hidden = true;
      const actions = $('#topbarGame'); if (actions) actions.hidden = false;
      const root = $('#gameRoot'); if (root) root.hidden = false;
      renderShell();
    }
    lastTs = performance.now();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
