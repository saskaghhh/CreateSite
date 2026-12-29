/* ======= CreateSite · приложения ПК: Консоль и Мой сайт ======= */

const P_LIST = window.GAME_DATA.PRODUCTS;
const C_LIST = window.GAME_DATA.CLIENTS;

/* ---------- Консоль ---------- */
function checkConsole() {
  const c = S.console;
  if (!c || c.answered || c.picked.length !== 2) return;
  const correct = c.picked.every(i => c.lines[i] && c.lines[i].bad);
  if (correct) {
    c.answered = true;
    const reward = Math.round((30 + S.quality * 0.8) * codeMult() * adMult());
    addMoney(reward);
    S.quality = Math.min(500, S.quality + 2);
    S.codeCorrect += 1;
    toast(`Верно! +${fmtMoney(reward)} · качество +2`);
    beep('good');
    checkAchievements();
    renderPCApp();
    setTimeout(() => {
      newConsoleChallenge();
      renderPCApp();
    }, 1600);
  } else {
    toast('Неверно. Нужно выбрать 2 строки с ошибкой', true);
    beep('bad');
    S.console.picked = [];
    renderPCApp();
  }
}

const PCApps = {
  console: {
    render(body) {
      const c = S.console;
      const lines = c.lines.map((line, i) => {
        const picked = c.picked.includes(i);
        const badge = c.answered
          ? (line.bad
              ? '<span class="code-badge bad">ошибка</span>'
              : '<span class="code-badge good">верно</span>')
          : '';
        return `<button class="code-line ${picked ? 'picked' : ''}" data-idx="${i}" ${c.answered ? 'disabled' : ''}>
          <span class="code-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="code-text">${esc(line.text)}</span>
          ${badge}
        </button>`;
      }).join('');
      body.innerHTML = `
        <div class="row between" style="margin-bottom:12px">
          <h2 class="panel-title" style="margin:0">Найдите строки с ошибкой</h2>
          <span class="muted small">3 верные · 2 с ошибкой</span>
        </div>
        <div class="timer-block">
          <span class="timer-num" id="consoleTimerNum">${c.timeLeft}</span>
          <div class="timer-bar"><i id="consoleTimerBar" style="width:${(c.timeLeft / 20) * 100}%"></i></div>
          <span class="muted small">до нового набора</span>
        </div>
        <div id="consoleLines">${lines}</div>
        <div class="row between" style="margin-top:12px">
          <button class="btn" id="consoleCheck" ${c.picked.length !== 2 || c.answered ? 'disabled' : ''}>Проверить выбор</button>
          <span class="muted small">выбрано ${c.picked.length}/2</span>
        </div>
        <p class="muted small" style="margin-top:10px">Нажмите на 2 строки, которые содержат ошибку, и нажмите «Проверить». Новый набор строк — каждые 20 секунд.</p>
      `;
      body.querySelectorAll('.code-line').forEach(btn => {
        btn.addEventListener('click', () => {
          if (S.console.answered) return;
          const i = Number(btn.dataset.idx);
          const p = S.console.picked;
          if (p.includes(i)) S.console.picked = p.filter(x => x !== i);
          else {
            if (p.length >= 2) { toast('Можно выбрать не более 2 строк', true); return; }
            S.console.picked = [...p, i];
          }
          renderPCApp();
        });
      });
      body.querySelector('#consoleCheck')?.addEventListener('click', checkConsole);
    }
  },

  site: {
    render(body) {
      const tab = S.siteTab || 'catalogue';
      const st = siteValue();
      const goal = 1000000000;
      const done = S.soldSite;
      const pct = Math.min(100, (st / goal) * 100);

      let content = '';
      if (tab === 'catalogue') {
        content = P_LIST.map(p => {
          const price = Math.round(p.base * p.mult * priceMult() * adMult() * (1 + Math.min(S.rep, 50) * 0.01));
          const owned = S.stock[p.id] || 0;
          return `<div class="item">
            <div style="font-size:20px;width:36px;text-align:center">${esc(p.icon)}</div>
            <div class="item-main">
              <div class="item-title">${esc(p.name)}</div>
              <div class="item-meta">закупка ${fmtMoney(p.base)} · продажа ${fmtMoney(price)} · у вас: ${owned}</div>
            </div>
            <div class="item-actions">
              <button class="btn btn-sm" data-buy="${p.id}" ${S.money < p.base || totalStock() >= storageCap() ? 'disabled' : ''}>Закупить</button>
            </div>
          </div>`;
        }).join('');
      } else if (tab === 'stock') {
        const owned = Object.entries(S.stock).filter(([, q]) => q > 0);
        content = owned.length ? owned.map(([id, q]) => {
          const p = P_LIST.find(x => x.id === id);
          return `<div class="item">
            <div style="font-size:20px;width:36px;text-align:center">${esc(p ? p.icon : '?')}</div>
            <div class="item-main">
              <div class="item-title">${esc(p ? p.name : id)}</div>
              <div class="item-meta">на складе: ${q} шт.</div>
            </div>
            <div class="item-actions"><button class="btn btn-ghost btn-sm" data-buy="${id}">+1</button></div>
          </div>`;
        }).join('') : '<p class="muted">Склад пуст — закупите продукты в каталоге.</p>';
      } else {
        content = S.orders.length ? S.orders.map(o => {
          const p = P_LIST.find(x => x.id === o.productId);
          const left = Math.max(0, Math.round((o.expiresAt - Date.now()) / 1000));
          const canSell = (S.stock[o.productId] || 0) >= o.qty;
          return `<div class="item">
            <div class="item-main">
              <div class="item-title">${esc(p ? p.name : o.productId)} ×${o.qty} — ${esc(o.client)}</div>
              <div class="item-meta">цена ${fmtMoney(o.price)} · <span class="order-left" data-expires="${o.expiresAt}">осталось ${left}с</span></div>
            </div>
            <div class="item-actions">
              <button class="btn btn-sm" data-sell="${o.id}" ${canSell ? '' : 'disabled'}>Продать</button>
            </div>
          </div>`;
        }).join('') : '<p class="muted">Заказов пока нет. Новые появляются каждые 10–2 секунд (зависит от «Скорости сервера»).</p>';
      }

      body.innerHTML = `
        <div class="stat-row">
          <div class="stat-chip"><div class="lab">Оценка сайта</div><div class="val">${fmtMoney(st)}</div></div>
          <div class="stat-chip"><div class="lab">Репутация</div><div class="val">${S.rep}</div></div>
          <div class="stat-chip"><div class="lab">Качество кода</div><div class="val">${S.quality}</div></div>
          <div class="stat-chip"><div class="lab">Слотов заказов</div><div class="val">${maxOrderSlots()}</div></div>
        </div>

        <div class="row" style="gap:6px;margin-bottom:12px">
          <button class="btn ${tab === 'catalogue' ? '' : 'btn-ghost'} btn-sm" data-site-tab="catalogue">Каталог</button>
          <button class="btn ${tab === 'stock' ? '' : 'btn-ghost'} btn-sm" data-site-tab="stock">Склад (${totalStock()}/${storageCap()})</button>
          <button class="btn ${tab === 'orders' ? '' : 'btn-ghost'} btn-sm" data-site-tab="orders">Заказы (${S.orders.length})</button>
        </div>

        <div id="siteTabBody">${content}</div>

        <div class="divider"></div>

        <div class="panel" style="text-align:center">
          <h2>Продажа сайта</h2>
          <p class="muted small" style="margin:0 0 10px">Оценка сайта: <strong>${fmtMoney(st)}</strong> · цель продажи: ${fmtMoney(goal)}</p>
          <div class="timer-bar" style="margin-bottom:10px"><i style="width:${pct}%"></i></div>
          <div class="muted small" style="margin-bottom:10px">${done ? 'Сайт уже продан.' : `До продажи осталось ${fmtMoney(goal - st)}`}</div>
          ${(!done && S.debt > 0) ? `<div class="muted small" style="margin-bottom:10px;color:var(--ink)">Продажа сайта недоступна, пока есть долг ${fmtMoney(S.debt)}. Погасите его в приложении «Банк».</div>` : ''}
          <button class="btn btn-block" id="sellSiteBtn" ${(!done && st >= goal && S.debt <= 0) ? '' : 'disabled'}>${done ? 'Сайт продан' : 'Продать сайт за ' + fmtMoney(st)}</button>
        </div>
      `;
      body.querySelectorAll('[data-site-tab]').forEach(b => b.addEventListener('click', () => { S.siteTab = b.dataset.siteTab; renderPCApp(); }));
      body.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyProduct(b.dataset.buy)));
      body.querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => sellOrder(Number(b.dataset.sell))));
      body.querySelector('#sellSiteBtn')?.addEventListener('click', confirmSellSite);
    }
  },
};

window.PCApps = PCApps;

/* ---------- действие: закупка ---------- */
function buyProduct(id) {
  const p = P_LIST.find(x => x.id === id);
  if (!p) return;
  if (S.money < p.base) { toast('Недостаточно денег на закупку', true); return; }
  if (totalStock() >= storageCap()) { toast('Склад заполнен. Купите «Склад» в магазине', true); return; }
  spendMoney(p.base);
  S.stock[id] = (S.stock[id] || 0) + 1;
  toast(`Закуплено: ${p.name} (осталось ${S.stock[id]} на складе)`);
  beep('good');
  checkAchievements();
  renderPCApp(); renderTopStats();
}

/* ---------- действие: продажа заказа ---------- */
function sellOrder(id) {
  const o = S.orders.find(x => x.id === id);
  if (!o) return;
  const have = S.stock[o.productId] || 0;
  if (have < o.qty) { toast('Недостаточно товара на складе', true); return; }
  S.stock[o.productId] = have - o.qty;
  S.orders = S.orders.filter(x => x.id !== id);
  addMoney(o.price);
  S.sales += 1;
  S.rep += 1;
  const p = P_LIST.find(x => x.id === o.productId);
  toast(`Продано: ${p ? p.name : o.productId} ×${o.qty} — ${fmtMoney(o.price)}`);
  beep('good');
  checkAchievements();
  renderPCApp(); renderTopStats();
}

/* ---------- действие: продажа сайта ---------- */
function confirmSellSite() {
  const st = siteValue();
  if (S.debt > 0) { toast('Нельзя продать сайт, пока есть долг. Погасите долг в банке', true); return; }
  if (st < 1000000000 || S.soldSite) return;
  confirmModal('Продать сайт?', `Сайт будет продан за ${fmtMoney(st)}. Это финальная цель игры: 1 000 000 000 ₽. Можно продолжить игру дальше.`, 'Продать за ' + fmtMoney(st), () => {
    S.soldSite = true;
    S.soldValue = st;
    addMoney(st);
    toast(`Сайт продан за ${fmtMoney(st)}!`);
    beep('good');
    checkAchievements();
    renderPCApp(); renderTopStats();
  });
}
