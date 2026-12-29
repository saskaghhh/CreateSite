/* ======= CreateSite · приложения телефона: игры, соцсети, магазин, настройки, банк ======= */

const CT_LIST = window.GAME_DATA.CONTACTS;
const UP_LIST = window.GAME_DATA.UPGRADES;
const LN_LIST = window.GAME_DATA.LOANS;

/* ---------- Мини-игры (оболочка с вкладками) ---------- */
function ensure2048() { if (!S.g2048) window.Minigames.new2048(); }

function openGamesTab(tab) {
  S.gameTab = tab;
  renderPhoneApp();
}

/* ---------- Соцсети ---------- */
function negotiate(action, contactId) {
  const c = CT_LIST.find(x => x.id === contactId);
  if (!c) return;
  if (action === 'cancel') { S.socialOpen = null; renderPhoneApp(); return; }
  if (action === 'haggle') {
    const r = Math.random();
    if (r < 0.3) {
      S.socialOpen = null;
      toast(`${c.name} отказался: цена не устроила`, true);
      beep('bad');
      renderPhoneApp();
      return;
    }
    if (r < 0.8) {
      const discountPrice = Math.round(c.price * 0.55);
      launchAd(c, discountPrice, 'торг');
      return;
    }
    launchAd(c, c.price, 'торг');
    return;
  }
  launchAd(c, c.price, 'обычная');
}

function launchAd(c, price, how) {
  if (S.money < price) { toast('Недостаточно денег для рекламы', true); return; }
  spendMoney(price);
  S.ads.push({ id: c.id, name: c.name, mult: c.mult, until: Date.now() + c.dur * 1000 });
  S.adsLaunched += 1;
  S.socialOpen = null;
  toast(`Реклама запущена: ${c.name} ×${c.mult} на ${c.dur}с (${how === 'торг' ? 'с торгом' : 'по прайсу'})`);
  beep('good');
  checkAchievements();
  renderPhoneApp(); renderTopStats();
}

/* ---------- Магазин ---------- */
function buyUpgrade(id) {
  const u = UP_LIST.find(x => x.id === id);
  if (!u) return;
  if (S.debt > 0) { toast('Нельзя покупать улучшения, пока есть долг. Погасите его в банке', true); return; }
  const lvl = S.upgrades[id] || 0;
  if (lvl >= u.max) return;
  const cost = Math.max(1, Math.round(u.base * Math.pow(u.mult, lvl)));
  if (S.money < cost) { toast('Недостаточно денег', true); return; }
  spendMoney(cost);
  S.upgrades[id] = lvl + 1;
  toast(`Улучшение «${u.name}»: уровень ${lvl + 1}`);
  beep('good');
  checkAchievements();
  renderPhoneApp(); renderTopStats();
}

/* ---------- Настройки ---------- */
function optimizeCost() { return Math.max(1, Math.round(120 * Math.pow(1.65, S.optDone || 0))); }

function optimizeCode() {
  const cost = optimizeCost();
  if (S.money < cost) { toast('Недостаточно денег', true); return; }
  spendMoney(cost);
  S.optDone = (S.optDone || 0) + 1;
  S.quality = Math.min(500, S.quality + 25);
  toast('Код оптимизирован: +25 к качеству');
  beep('good');
  checkAchievements();
  renderPhoneApp(); renderTopStats();
}

/* ---------- Банк ---------- */
function takeLoan(id) {
  const l = LN_LIST.find(x => x.id === id);
  if (!l) return;
  const total = Math.round(l.face * (1 + l.rate));
  addMoney(l.face);
  S.debt += total;
  S.loansTaken += 1;
  toast(`Кредит получен: +${fmtMoney(l.face)} · долг ${fmtMoney(total)}`);
  beep('good');
  checkAchievements();
  renderPhoneApp(); renderTopStats();
}

function payDebt() {
  const pay = Math.min(S.money, S.debt);
  if (pay <= 0) return;
  S.money -= pay;
  S.debt -= pay;
  S.debtPaid += 1;
  toast(`Погашено: ${fmtMoney(pay)}${S.debt > 0 ? ` · осталось ${fmtMoney(S.debt)}` : ' · долги погашены'}`);
  beep('good');
  checkAchievements();
  renderPhoneApp(); renderTopStats();
}

/* ---------- приложения ---------- */
const PhoneApps = {
  games: {
    render(body) {
      const t = S.gameTab || '2048';
      body.innerHTML = `
        <div class="row" style="gap:6px;margin-bottom:12px">
          <button class="btn ${t === '2048' ? '' : 'btn-ghost'} btn-sm" data-game-tab="2048">2048</button>
          <button class="btn ${t === 'mine' ? '' : 'btn-ghost'} btn-sm" data-game-tab="mine">Сапёр</button>
          <button class="btn ${t === 'casino' ? '' : 'btn-ghost'} btn-sm" data-game-tab="casino">Казино</button>
        </div>
        <div id="gamesBody"></div>
      `;
      body.querySelectorAll('[data-game-tab]').forEach(b => b.addEventListener('click', () => openGamesTab(b.dataset.gameTab)));
      const target = body.querySelector('#gamesBody');
      if (t === '2048') {
        target.innerHTML = '<div id="g2048Wrap"></div>';
        ensure2048();
        window.Minigames.render2048();
      } else if (t === 'mine') {
        target.innerHTML = '<div id="mineWrap"></div>';
        window.Minigames.renderMine();
      } else {
        target.innerHTML = '<div id="casinoWrap"></div>';
        window.Minigames.renderCasino();
      }
    }
  },

  social: {
    render(body) {
      const now = Date.now();
      const ads = remainingAds();
      const activeIds = new Set(ads.map(a => a.id));

      const rows = CT_LIST.map(c => {
        const active = activeIds.has(c.id);
        return `<div class="item">
          <div class="item-main">
            <div class="item-title">${esc(c.name)} <span class="muted small">· ${esc(c.title)}</span></div>
            <div class="item-meta">×${c.mult} дохода на ${c.dur}с · ${fmtMoney(c.price)}</div>
          </div>
          <div class="item-actions">
            <button class="btn btn-sm ${active ? 'btn-ghost' : ''}" data-contact="${c.id}">${active ? 'идёт…' : 'Написать'}</button>
          </div>
        </div>`;
      }).join('');

      let negotiation = '';
      if (S.socialOpen) {
        const c = CT_LIST.find(x => x.id === S.socialOpen);
        if (c) {
          negotiation = `<div class="panel" style="border-color:#fff">
            <h2>Переговоры · ${esc(c.name)}</h2>
            <p class="muted small" style="margin:0 0 10px">${esc(c.title)} · реклама на ${c.dur}с · множитель ×${c.mult}</p>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm" data-neg="offer" data-id="${c.id}">Предложить ${fmtMoney(c.price)}</button>
              <button class="btn btn-ghost btn-sm" data-neg="haggle" data-id="${c.id}">Поторговаться</button>
              <button class="btn btn-ghost btn-sm" data-neg="cancel">Отклонить</button>
            </div>
          </div>`;
        }
      }

      const activeBlock = ads.length ? `<div class="panel">
        <h2>Активная реклама</h2>
        ${ads.map(a => {
          const left = Math.max(0, Math.round((a.until - now) / 1000));
          return `<div class="row between" style="margin-bottom:6px"><span>${esc(a.name)} · ×${a.mult}</span><span class="muted small">${left}с</span></div>`;
        }).join('')}
      </div>` : '';

      body.innerHTML = `
        ${negotiation}
        ${activeBlock}
        <h2 class="panel-title">Контакты для рекламы</h2>
        <p class="muted small" style="margin-top:0">Пишите блогерам и компаниям, договаривайтесь о рекламе. Активных кампаний — не больше 3.</p>
        ${rows}
      `;

      body.querySelectorAll('[data-contact]').forEach(b => b.addEventListener('click', () => {
        const c = CT_LIST.find(x => x.id === b.dataset.contact);
        if (!c) return;
        if (remainingAds().some(a => a.id === c.id)) { toast('Эта кампания уже идёт', true); return; }
        if (remainingAds().length >= 3) { toast('Достигнут лимит: 3 активные кампании', true); return; }
        S.socialOpen = c.id;
        renderPhoneApp();
      }));
      body.querySelectorAll('[data-neg]').forEach(b => b.addEventListener('click', () => negotiate(b.dataset.neg, b.dataset.id)));
    }
  },

  shop: {
    render(body) {
      const hasDebt = S.debt > 0;
      const rows = UP_LIST.map(u => {
        const lvl = S.upgrades[u.id] || 0;
        const maxed = lvl >= u.max;
        const cost = Math.max(1, Math.round(u.base * Math.pow(u.mult, lvl)));
        return `<div class="item">
          <div style="font-size:18px;width:30px;text-align:center">${esc(u.icon)}</div>
          <div class="item-main">
            <div class="item-title">${esc(u.name)} <span class="muted small">ур. ${lvl}/${u.max}</span></div>
            <div class="item-meta">${esc(u.desc)}</div>
          </div>
          <div class="item-actions">
            <button class="btn btn-sm" data-upgrade="${u.id}" ${maxed || S.money < cost || hasDebt ? 'disabled' : ''}>${maxed ? 'Макс.' : fmtMoney(cost)}</button>
          </div>
        </div>`;
      }).join('');

      body.innerHTML = `
        ${hasDebt ? `<div class="panel" style="border-color:rgba(255,255,255,.4)">
          <h2>Долг мешает покупкам</h2>
          <p class="muted small" style="margin:0">У вас есть долг ${fmtMoney(S.debt)}. Пока он не погашен, улучшения покупать нельзя. Погасите долг в приложении «Банк».</p>
        </div>` : ''}
        <div class="panel">
          <h2>Текущие показатели</h2>
          <div class="stat-row">
            <div class="stat-chip"><div class="lab">Репутация</div><div class="val">${S.rep}</div></div>
            <div class="stat-chip"><div class="lab">Качество кода</div><div class="val">${S.quality}</div></div>
            <div class="stat-chip"><div class="lab">Слотов заказов</div><div class="val">${maxOrderSlots()}</div></div>
          </div>
          <div class="muted small">Награда за код: ×${codeMult().toFixed(2)} · наценка: ×${priceMult().toFixed(2)} · склад: ${storageCap()} · заказы: каждые ${orderInterval()}с</div>
        </div>
        <h2 class="panel-title">Улучшения</h2>
        ${rows}
      `;

      body.querySelectorAll('[data-upgrade]').forEach(b => b.addEventListener('click', () => buyUpgrade(b.dataset.upgrade)));
    }
  },

  settings: {
    render(body) {
      const cost = optimizeCost();
      body.innerHTML = `
        <div class="panel">
          <h2>Параметры</h2>
          <div class="row between" style="margin-bottom:10px">
            <span>Звук</span>
            <label class="toggle"><input type="checkbox" id="settingSound" ${S.sound ? 'checked' : ''}><span class="track"></span><span class="knob"></span></label>
          </div>
          <div class="row between">
            <span>Анимации</span>
            <label class="toggle"><input type="checkbox" id="settingAnim" ${S.anim ? 'checked' : ''}><span class="track"></span><span class="knob"></span></label>
          </div>
        </div>

        <div class="panel">
          <h2>Оптимизация</h2>
          <p class="muted small" style="margin-top:0">Качество кода сейчас: <strong>${S.quality}</strong>. Каждая оптимизация даёт +25 к качеству и повышает ценность сайта.</p>
          <button class="btn btn-block" id="optBtn" ${S.money < cost ? 'disabled' : ''}>Оптимизировать код (+25) за ${fmtMoney(cost)}</button>
        </div>

        <div class="panel">
          <h2>Статистика</h2>
          <div class="muted small" style="line-height:1.9">
            Заработано всего: ${fmtMoney(S.totalEarned)}<br>
            Потрачено всего: ${fmtMoney(S.totalSpent)}<br>
            Выполнено заказов: ${S.sales}<br>
            Верных ответов в консоли: ${S.codeCorrect}<br>
            Качество кода: ${S.quality}<br>
            Репутация: ${S.rep}<br>
            Оценка сайта: ${fmtMoney(siteValue())}<br>
            Долг: ${fmtMoney(S.debt)}
          </div>
        </div>

        <button class="btn btn-ghost btn-sm btn-block" id="resetBtn">Сбросить прогресс</button>
        <p class="muted small" style="margin-top:10px">CreateSite · сохраняется в браузере · <a href="https://t.me/CreateSitegame" target="_blank" rel="noopener" style="color:var(--ink-dim)">@CreateSitegame</a></p>
      `;

      body.querySelector('#settingSound')?.addEventListener('change', e => { S.sound = e.target.checked; saveGame(); });
      body.querySelector('#settingAnim')?.addEventListener('change', e => {
        S.anim = e.target.checked;
        document.body.classList.toggle('no-anim', !S.anim);
        saveGame();
      });
      body.querySelector('#optBtn')?.addEventListener('click', optimizeCode);
      body.querySelector('#resetBtn')?.addEventListener('click', () => {
        confirmModal('Сброс прогресса', 'Весь прогресс, баланс и достижения будут удалены. Продолжить?', 'Сбросить', () => {
          try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
          window.__skipSave = true;
          location.reload();
        });
      });
    }
  },

  bank: {
    render(body) {
      const loans = LN_LIST.map(l => {
        const total = Math.round(l.face * (1 + l.rate));
        return `<div class="item">
          <div class="item-main">
            <div class="item-title">Кредит ${fmtMoney(l.face)}</div>
            <div class="item-meta">ставка ${Math.round(l.rate * 100)}% · вернуть ${fmtMoney(total)}</div>
          </div>
          <div class="item-actions">
            <button class="btn btn-sm" data-loan="${l.id}">Взять</button>
          </div>
        </div>`;
      }).join('');

      body.innerHTML = `
        <div class="panel">
          <h2>Мой долг</h2>
          <div class="row between" style="margin-bottom:4px"><span class="muted small">Баланс</span><strong>${fmtMoney(S.money)}</strong></div>
          <div class="row between" style="margin-bottom:8px"><span class="muted small">Долг</span><strong>${fmtMoney(S.debt)}</strong></div>
          <p class="muted small" style="margin:0 0 10px">Каждые 20 секунд долг растёт на 0,2% (пени). Погашайте вовремя.</p>
          <button class="btn btn-block" id="payBtn" ${S.debt <= 0 || S.money <= 0 ? 'disabled' : ''}>Погасить долг (${fmtMoney(Math.min(S.money, S.debt))})</button>
        </div>
        <h2 class="panel-title">Доступные кредиты</h2>
        ${loans}
      `;

      body.querySelectorAll('[data-loan]').forEach(b => b.addEventListener('click', () => takeLoan(b.dataset.loan)));
      body.querySelector('#payBtn')?.addEventListener('click', payDebt);
    }
  },
};

window.PhoneApps = PhoneApps;
