/* ======= CreateSite · ядро: состояние, утилиты, оболочка ======= */

const STORAGE_KEY = 'createsite_save_v1';
const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

function esc(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function fmt(n) {
  n = Math.round(Number(n) || 0);
  const abs = Math.abs(n);
  if (abs >= 1e9) return (n / 1e9).toFixed(2) + ' млрд';
  if (abs >= 1e6) return (n / 1e6).toFixed(2) + ' млн';
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + ' тыс.';
  return String(n);
}
function fmtMoney(n) { return fmt(n) + ' ₽'; }

function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

/* ======= состояние ======= */
const DEFAULT_STATE = {
  v: 1,
  device: 'pc',
  money: 250,
  totalEarned: 0,
  totalSpent: 0,
  quality: 8,
  rep: 0,
  codeCorrect: 0,
  sales: 0,
  adsLaunched: 0,
  loansTaken: 0,
  debtPaid: 0,
  debt: 0,
  optDone: 0,
  soldSite: false,
  soldValue: 0,
  sound: true,
  anim: true,
  upgrades: { code: 0, price: 0, marketing: 0, storage: 0, speed: 0, automation: 0 },
  ads: [],
  stock: { t1: 1 },
  orders: [],
  nextOrderId: 1,
  lastOrderAt: 0,
  achv: {},
  siteTab: 'catalogue',
  gameTab: '2048',
  console: { lines: [], picked: [], timeLeft: 20, answered: false },
  g2048: null,
  mine: null,
  casino: { streak: 0, last: null, stake: 100 },
  socialOpen: null,
};

let S = JSON.parse(JSON.stringify(DEFAULT_STATE));

function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    S = Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), saved);
    S.upgrades = Object.assign({ code: 0, price: 0, marketing: 0, storage: 0, speed: 0, automation: 0 }, saved.upgrades || {});
    S.stock = Object.assign({ t1: 1 }, saved.stock || {});
    S.console = Object.assign({ lines: [], picked: [], timeLeft: 20, answered: false }, saved.console || {});
    S.casino = Object.assign({ streak: 0, last: null, stake: 100 }, saved.casino || {});
    if (!Array.isArray(S.ads)) S.ads = [];
    if (!Array.isArray(S.orders)) S.orders = [];
  } catch (e) { /* игнорируем сломанное сохранение */ }
}

function saveGame() {
  if (window.__skipSave) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) { /* игнорируем */ }
}

/* ======= экономика ======= */
function adMult() {
  const now = Date.now();
  const active = S.ads.filter(a => a.until > now);
  return Math.min(12, active.reduce((m, a) => m * a.mult, 1));
}
function codeMult() { return 1 + 0.6 * (S.upgrades.code || 0); }
function priceMult() { return 1 + 0.25 * (S.upgrades.price || 0); }
function storageCap() { return 10 + 5 * (S.upgrades.storage || 0); }
function maxOrderSlots() { return 3 + (S.upgrades.marketing || 0); }
function orderInterval() { return [10, 8, 6, 4, 2][S.upgrades.speed || 0] || 10; }
function totalStock() { return Object.values(S.stock).reduce((a, b) => a + b, 0); }
function siteValue() { return Math.round((S.totalEarned + S.money) * (1 + S.quality / 250)); }
function remainingAds() {
  const now = Date.now();
  return S.ads.filter(a => a.until > now);
}
function totalSoldQty() {
  return 0; // заглушка на будущее
}

function addMoney(n) {
  S.money += n;
  if (n > 0) S.totalEarned += n;
}
function spendMoney(n) {
  S.money -= n;
  S.totalSpent += Math.max(0, n);
}

/* ======= звук ======= */
let audioCtx = null;
function beep(kind) {
  if (!S.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    const now = ctx.currentTime;
    if (kind === 'good') { o.type = 'square'; o.frequency.setValueAtTime(660, now); o.frequency.setValueAtTime(990, now + 0.07); g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16); o.start(); o.stop(now + 0.16); }
    else if (kind === 'bad') { o.type = 'sawtooth'; o.frequency.setValueAtTime(160, now); g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18); o.start(); o.stop(now + 0.18); }
    else { o.type = 'sine'; o.frequency.setValueAtTime(520, now); g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08); o.start(); o.stop(now + 0.08); }
  } catch (e) { /* нет звука */ }
}

/* ======= тосты ======= */
function toast(msg, bad) {
  const host = $('#toastHost');
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = msg;
  host.appendChild(t);
  while (host.children.length > 4) host.removeChild(host.firstChild);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(6px)'; t.style.transition = 'all .3s'; setTimeout(() => t.remove(), 320); }, 3200);
}

/* ======= модалки ======= */
function closeModal() { $('#modalHost').hidden = true; $('#modalHost').innerHTML = ''; }
function openModal(html) {
  const host = $('#modalHost');
  host.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  host.hidden = false;
  host.addEventListener('click', onModalClick);
  host.addEventListener('keydown', onModalKey);
}
function onModalClick(e) {
  if (e.target === $('#modalHost')) closeModal();
  if (e.target.closest('[data-close]')) closeModal();
}
function onModalKey(e) { if (e.key === 'Escape') closeModal(); }
function confirmModal(title, text, okText, onOk) {
  openModal(`
    <div class="modal-head"><h2>${esc(title)}</h2></div>
    <p class="muted small" style="margin:0 0 14px">${esc(text)}</p>
    <div class="row" style="justify-content:flex-end">
      <button class="btn btn-ghost" data-close>Отмена</button>
      <button class="btn" id="modalConfirmBtn">${esc(okText)}</button>
    </div>
  `);
  $('#modalConfirmBtn').addEventListener('click', () => { closeModal(); onOk(); });
}

/* ======= достижения ======= */
function checkAchievements() {
  const { ACHIEVEMENTS } = window.GAME_DATA;
  let changed = false;
  for (const a of ACHIEVEMENTS) {
    if (S.achv[a.id]) continue;
    const v = Number(a.val(S) || 0);
    if (v >= a.target) {
      S.achv[a.id] = true;
      changed = true;
      if (a.reward > 0) { S.money += a.reward; S.totalEarned += a.reward; }
      toast(`Достижение: ${a.name}${a.reward ? ` (+${fmtMoney(a.reward)})` : ''}`, false);
      beep('good');
    }
  }
  if (changed) { renderTopStats(); renderAchievementsCount(); }
  return changed;
}

/* ======= топы и часы ======= */
function renderTopStats() {
  const m = $('#statMoney'), d = $('#statDebt'), v = $('#statSite');
  if (m) m.textContent = fmtMoney(S.money);
  if (d) d.textContent = fmtMoney(S.debt);
  if (v) v.textContent = fmtMoney(siteValue());
}
function renderAchievementsCount() {
  const { ACHIEVEMENTS } = window.GAME_DATA;
  const done = ACHIEVEMENTS.filter(a => S.achv[a.id]).length;
  const el = $('#achvCount');
  if (el) el.textContent = `${done}/${ACHIEVEMENTS.length}`;
}
function renderClocks() {
  const now = new Date();
  const t = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const pt = $('#phoneTime'), wd = $('#pcWindowClock');
  if (pt) pt.textContent = t;
  if (wd) wd.textContent = t;
}

/* ======= переключение устройств ======= */
function switchDevice(mode) {
  S.device = mode;
  document.body.classList.toggle('no-anim', !S.anim);
  const pc = mode === 'pc';
  $('#pcScreen').hidden = !pc;
  $('#phoneScreen').hidden = pc;
  $('#pcModeBtn').classList.toggle('active', pc);
  $('#phoneModeBtn').classList.toggle('active', !pc);
  S.pcApp = null; S.phoneApp = null;
  $('#pcWindow').hidden = true; $('#pcDesktop').style.display = '';
  $('#phoneApp').hidden = true; $('#phoneHome').hidden = false;
  renderPhoneGrid();
  renderTopStats();
  saveGame();
}

function renderPhoneGrid() {
  const { PHONE_APPS } = window.GAME_DATA;
  $('#phoneGrid').innerHTML = PHONE_APPS.map(a => `
    <button class="phone-icon" data-phone-app="${a.id}" type="button">
      <span class="phone-glyph">${esc(a.icon)}</span>
      <span>${esc(a.name)}</span>
      <span style="font-size:9px;color:var(--ink-mute);font-weight:400;max-width:110px">${esc(a.sub)}</span>
    </button>
  `).join('');
}

/* ======= окна ПК / телефона ======= */
function openPCApp(id) {
  S.pcApp = id;
  $('#pcDesktop').style.display = 'none';
  $('#pcWindow').hidden = false;
  $('#pcWindowTitle').textContent = id === 'console' ? 'Консоль · код' : 'Мой сайт';
  renderPCApp();
  saveGame();
}
function closePCApp() {
  S.pcApp = null;
  $('#pcWindow').hidden = true;
  $('#pcDesktop').style.display = '';
}
function renderPCApp() {
  const body = $('#pcWindowBody');
  if (!body) return;
  if (S.pcApp === 'console' && window.PCApps && window.PCApps.console) window.PCApps.console.render(body);
  else if (S.pcApp === 'site' && window.PCApps && window.PCApps.site) window.PCApps.site.render(body);
  else body.innerHTML = '<p class="muted">Приложение не найдено</p>';
}
function openPhoneApp(id) {
  S.phoneApp = id;
  $('#phoneHome').hidden = true;
  $('#phoneApp').hidden = false;
  const titles = { games: 'Мини-игры', social: 'Соцсети', shop: 'Магазин', settings: 'Настройки', bank: 'Банк' };
  $('#phoneAppTitle').textContent = titles[id] || id;
  renderPhoneApp();
  saveGame();
}
function closePhoneApp() {
  S.phoneApp = null;
  $('#phoneApp').hidden = true;
  $('#phoneHome').hidden = false;
}
function renderPhoneApp() {
  const body = $('#phoneAppBody');
  if (!body) return;
  if (S.phoneApp === 'games' && window.PhoneApps && window.PhoneApps.games) window.PhoneApps.games.render(body);
  else if (S.phoneApp === 'social' && window.PhoneApps && window.PhoneApps.social) window.PhoneApps.social.render(body);
  else if (S.phoneApp === 'shop' && window.PhoneApps && window.PhoneApps.shop) window.PhoneApps.shop.render(body);
  else if (S.phoneApp === 'settings' && window.PhoneApps && window.PhoneApps.settings) window.PhoneApps.settings.render(body);
  else if (S.phoneApp === 'bank' && window.PhoneApps && window.PhoneApps.bank) window.PhoneApps.bank.render(body);
  else body.innerHTML = '<p class="muted">Приложение не найдено</p>';
}
function renderActiveApp() {
  if (S.pcApp) renderPCApp();
  else if (S.phoneApp) renderPhoneApp();
}

/* ======= achievement modal ======= */
function openAchievements() {
  const { ACHIEVEMENTS } = window.GAME_DATA;
  const rows = ACHIEVEMENTS.map(a => {
    const v = Math.min(a.val(S), a.target);
    const done = !!S.achv[a.id];
    const pct = a.target > 0 ? clamp((v / a.target) * 100, 0, 100) : 100;
    return `
      <div class="achv-row">
        <div class="achv-dot ${done ? 'done' : ''}"></div>
        <div class="achv-main">
          <div class="achv-name">${esc(a.name)}</div>
          <div class="achv-desc">${esc(a.desc)}</div>
          <div class="timer-bar" style="margin-top:6px"><i style="width:${pct}%"></i></div>
        </div>
        <div class="achv-prog">${done ? 'готово' : fmt(v) + '/' + fmt(a.target)}</div>
      </div>
    `;
  }).join('');
  const done = ACHIEVEMENTS.filter(a => S.achv[a.id]).length;
  openModal(`
    <div class="modal-head">
      <h2>Достижения</h2>
      <button class="btn btn-ghost btn-sm" data-close>✕ Закрыть</button>
    </div>
    <p class="muted small" style="margin:0 0 12px">${done} из ${ACHIEVEMENTS.length} выполнено · вознаграждения начисляются сразу</p>
    ${rows}
  `);
}

/* ======= консоль ======= */
function newConsoleChallenge() {
  const { CODE_GOOD, CODE_BAD } = window.GAME_DATA;
  const good = shuffle(CODE_GOOD).slice(0, 3).map(t => ({ text: t, bad: false }));
  const bad  = shuffle(CODE_BAD).slice(0, 2).map(t => ({ text: t, bad: true }));
  S.console = { lines: shuffle([...good, ...bad]), picked: [], timeLeft: 20, answered: false, reveal: false };
}

/* ======= заказы ======= */
function weightedProduct() {
  const { PRODUCTS } = window.GAME_DATA;
  const weights = PRODUCTS.map((_, i) => 1 / (i + 1.5));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < PRODUCTS.length; i++) {
    r -= weights[i];
    if (r <= 0) return PRODUCTS[i];
  }
  return PRODUCTS[0];
}
function maybeSpawnOrder(now) {
  const interval = orderInterval() * 1000;
  if (now - (S.lastOrderAt || 0) < interval) return;
  if (S.orders.length >= maxOrderSlots()) return;
  S.lastOrderAt = now;
  const p = weightedProduct();
  const qty = randInt(1, 3);
  const price = Math.round(p.base * p.mult * priceMult() * adMult() * (1 + Math.min(S.rep, 50) * 0.01));
  const client = window.GAME_DATA.CLIENTS[randInt(0, window.GAME_DATA.CLIENTS.length - 1)];
  S.orders.push({ id: S.nextOrderId++, productId: p.id, qty, price, client, expiresAt: now + 90000 });
  toast(`Новый заказ от ${client}: ${p.name} ×${qty}`);
}
function autoSell() {
  if (!(S.upgrades && S.upgrades.automation)) return;
  const now = Date.now();
  const kept = [];
  for (const o of S.orders) {
    if (o.expiresAt <= now) continue;
    const have = (S.stock[o.productId] || 0);
    if (have >= o.qty) {
      S.stock[o.productId] = have - o.qty;
      addMoney(o.price);
      S.sales += 1;
      S.rep += 1;
      toast(`Автопродажа: заказ от ${o.client} +${fmtMoney(o.price)}`);
      beep('good');
    } else {
      kept.push(o);
    }
  }
  S.orders = kept;
}

/* ======= тикер ======= */
let tickCount = 0;
function tick() {
  tickCount++;
  const now = Date.now();

  renderClocks();

  // консоль: таймер 20 сек
  if (S.console && Array.isArray(S.console.lines) && S.console.lines.length) {
    if (!S.console.answered) {
      S.console.timeLeft -= 1;
      if (S.console.timeLeft <= 0) {
        newConsoleChallenge();
        renderPCApp();
      } else {
        updateConsoleTimerUI();
      }
    }
  }

  // устаревшие ads
  const before = S.ads.length;
  S.ads = S.ads.filter(a => a.until > now);
  if (S.ads.length < before) { toast('Рекламная кампания закончилась', true); }

  // устаревшие заказы
  const beforeOrd = S.orders.length;
  S.orders = S.orders.filter(o => o.expiresAt > now);
  if (S.orders.length < beforeOrd) toast('Заказ истёк', true);

  // заказы — проверяем каждый тик (сам вызов гейтит интервал)
  maybeSpawnOrder(now);
  // проценты на долг раз в 20 секунд
  if (tickCount % 20 === 0 && S.debt > 0) {
    const interest = Math.max(1, Math.round(S.debt * 0.002));
    S.debt += interest;
    toast(`На долг начислено процентов: +${fmtMoney(interest)}`, true);
  }

  autoSell();

  // точечное обновление данных без полной перерисовки игровых интерфейсов
  if (S.pcApp === 'site') renderPCApp();
  if (S.phoneApp === 'social') renderPhoneApp();

  renderTopStats();

  if (tickCount % 5 === 0) saveGame();
}

function updateConsoleTimerUI() {
  const numEl = $('#consoleTimerNum'), barEl = $('#consoleTimerBar');
  if (numEl) numEl.textContent = String(S.console.timeLeft);
  if (barEl) barEl.style.width = `${(S.console.timeLeft / 20) * 100}%`;
}
function updateOrdersCountdown() {
  const now = Date.now();
  $$('.order-left').forEach(el => {
    const left = Math.max(0, Math.round((Number(el.dataset.expires) - now) / 1000));
    el.textContent = `осталось ${left}с`;
  });
}

/* ======= инициализация ======= */
function bindEvents() {
  $('#logoBtn').addEventListener('click', e => { e.preventDefault(); closePCApp(); closePhoneApp(); });
  $('#pcModeBtn').addEventListener('click', () => switchDevice('pc'));
  $('#phoneModeBtn').addEventListener('click', () => switchDevice('phone'));
  $('#achvBtn').addEventListener('click', openAchievements);
  $('#pcBackBtn').addEventListener('click', closePCApp);
  $('#phoneBackBtn').addEventListener('click', closePhoneApp);
  $('#pcDesktop').addEventListener('click', e => {
    const b = e.target.closest('[data-pc-app]');
    if (b) { beep('click'); openPCApp(b.dataset.pcApp); }
  });
  $('#phoneGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-phone-app]');
    if (b) { beep('click'); openPhoneApp(b.dataset.phoneApp); }
  });
  document.addEventListener('keydown', e => {
    if (S.phoneApp === 'games' && S.gameTab === '2048' && window.Minigames && window.Minigames.handle2048Key) {
      window.Minigames.handle2048Key(e.key, e);
    }
  });
}

function initGame() {
  loadGame();
  bindEvents();
  if (!S.console || !Array.isArray(S.console.lines) || !S.console.lines.length) newConsoleChallenge();
  switchDevice(S.device || 'pc');
  renderAchievementsCount();
  renderTopStats();
  renderClocks();
  setInterval(tick, 1000);
}

window.addEventListener('beforeunload', saveGame);
