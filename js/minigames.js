/* ======= CreateSite · мини-игры: 2048, Сапёр, Казино ======= */

/* ---------- 2048 ---------- */
function new2048() {
  S.g2048 = { grid: new Array(16).fill(0), score: 0, over: false, won: false, pendingReward: null };
  addCellTo(S.g2048); addCellTo(S.g2048);
}
function addCellTo(g) {
  const empt = [];
  g.grid.forEach((v, i) => { if (v === 0) empt.push(i); });
  if (!empt.length) return;
  const idx = empt[Math.floor(Math.random() * empt.length)];
  g.grid[idx] = Math.random() < 0.9 ? 2 : 4;
}
function mergeLine(line, g) {
  const arr = line.filter(v => v !== 0);
  const merged = [];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === arr[i + 1]) {
      const nv = arr[i] * 2;
      merged.push(nv);
      g.score += nv;
      i++;
    } else {
      merged.push(arr[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return merged;
}
function move2048(dir) {
  const g = S.g2048;
  if (!g || g.over) return;
  const old = g.grid.slice();
  const grid = new Array(16).fill(0);
  let moved = false;

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < 4; r++) {
      let line = [0, 1, 2, 3].map(c => g.grid[r * 4 + c]);
      let merged = mergeLine(line, g);
      if (dir === 'right') merged = merged.slice().reverse();
      for (let c = 0; c < 4; c++) grid[r * 4 + c] = merged[c];
    }
  } else {
    for (let c = 0; c < 4; c++) {
      let line = [0, 1, 2, 3].map(r => g.grid[r * 4 + c]);
      let merged = mergeLine(line, g);
      if (dir === 'down') merged = merged.slice().reverse();
      for (let r = 0; r < 4; r++) grid[r * 4 + c] = merged[r];
    }
  }

  for (let i = 0; i < 16; i++) if (grid[i] !== old[i]) { moved = true; break; }
  if (!moved) {
    g.over = isGameOver(g.grid);
    if (g.over) g.pendingReward = Math.round(g.score * 0.1 * adMult());
    render2048();
    return;
  }

  g.grid = grid;
  addCellTo(g);
  g.over = isGameOver(g.grid);
  if (!g.won) {
    for (const v of g.grid) if (v >= 2048) { g.won = true; break; }
  }
  if (g.over) g.pendingReward = Math.round(g.score * 0.1 * adMult());
  render2048();
}
function isGameOver(grid) {
  for (const v of grid) if (v === 0) return false;
  for (let i = 0; i < 16; i++) {
    const r = Math.floor(i / 4), c = i % 4;
    if (r > 0 && grid[i] === grid[i - 4]) return false;
    if (c > 0 && grid[i] === grid[i - 1]) return false;
  }
  return true;
}
function handle2048Key(key, ev) {
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const dir = map[key];
  if (!dir) return;
  if (ev && ev.preventDefault) ev.preventDefault();
  move2048(dir);
}
function render2048() {
  const wrap = document.getElementById('g2048Wrap');
  if (!wrap) return;
  if (!S.g2048) new2048();
  const gData = S.g2048;
  const cells = gData.grid.map(v => {
    if (v === 0) return '<div class="cell"></div>';
    const cls = v >= 2048 ? 'v2048' : `v${Math.max(2, v)}`;
    return `<div class="cell ${cls}">${v}</div>`;
  }).join('');
  wrap.innerHTML = `
    <div class="row between" style="margin-bottom:10px">
      <div><div class="muted small">Счёт</div><div class="mono-num" style="font-size:20px;font-weight:800">${gData.score}</div></div>
      <button class="btn btn-ghost btn-sm" id="g2048New">Новая игра</button>
    </div>
    <div class="g2048" id="g2048Grid">${cells}</div>
    <div class="muted small" style="margin-top:8px">Стрелки ↑↓←→ или свайп · целевая плитка 2048</div>
    ${gData.over ? `<div class="panel" style="margin-top:12px;border-color:#3a3a3a;text-align:center">
      <div style="font-weight:800;letter-spacing:1px">${gData.won ? '2048 достигнута!' : 'Игра окончена'}</div>
      <div class="muted small" style="margin:6px 0 10px">Награда за завершенную партию: ${fmtMoney(gData.pendingReward || 0)}</div>
      <button class="btn btn-block" id="g2048Claim">Забрать и начать заново (+${fmtMoney(gData.pendingReward || 0)})</button>
    </div>` : ''}
  `;
  wrap.querySelector('#g2048New')?.addEventListener('click', () => { new2048(); render2048(); });
  wrap.querySelector('#g2048Claim')?.addEventListener('click', () => {
    const reward = gData.pendingReward || 0;
    if (reward > 0) { addMoney(reward); toast(`Награда из 2048: +${fmtMoney(reward)}`); beep('good'); }
    new2048(); render2048(); checkAchievements();
  });
  const grid = wrap.querySelector('#g2048Grid');
  grid?.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    wrap._touch = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  grid?.addEventListener('touchend', e => {
    if (!wrap._touch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - wrap._touch.x, dy = t.clientY - wrap._touch.y;
    wrap._touch = null;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    move2048(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
}

/* ---------- Сапёр ---------- */
function initMine() {
  const size = 9, mineCount = 12;
  const mineSet = new Set();
  while (mineSet.size < mineCount) mineSet.add(randInt(0, size * size - 1));
  const cells = [];
  for (let i = 0; i < size * size; i++) {
    const r = Math.floor(i / size), c = i % size;
    let n = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      if (mineSet.has(rr * size + cc)) n++;
    }
    cells.push({ mine: mineSet.has(i), revealed: false, flag: false, n, dead: false });
  }
  S.mine = { size, cells, over: false, won: false, flagMode: false, mineCount };
  return S.mine;
}
function mineReveal(i) {
  const m = S.mine;
  if (!m || m.over) return;
  const cell = m.cells[i];
  if (cell.revealed || cell.flag) return;
  if (cell.mine) {
    cell.revealed = true; cell.dead = true;
    m.over = true;
    m.cells.forEach(c => { if (c.mine) c.revealed = true; });
    renderMine();
    toast('Попали под мину. Новая игра?', true);
    beep('bad');
    return;
  }
  const stack = [i];
  while (stack.length) {
    const idx = stack.pop();
    const c = m.cells[idx];
    if (c.revealed) continue;
    c.revealed = true;
    if (!c.n) {
      const r = Math.floor(idx / m.size), col = idx % m.size;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = col + dc;
        if (rr < 0 || rr >= m.size || cc < 0 || cc >= m.size) continue;
        const nCell = m.cells[rr * m.size + cc];
        if (!nCell.revealed && !nCell.mine) stack.push(rr * m.size + cc);
      }
    }
  }
  if (m.cells.every(c => c.revealed || c.mine)) {
    m.won = true; m.over = true;
    const reward = Math.round(150 * adMult());
    addMoney(reward);
    toast(`Сапёр: победили! +${fmtMoney(reward)}`);
    beep('good');
    checkAchievements();
  }
  renderMine();
}
function mineFlag(i) {
  const m = S.mine;
  if (!m || m.over) return;
  const cell = m.cells[i];
  if (cell.revealed) return;
  cell.flag = !cell.flag;
  renderMine();
}
function renderMine() {
  const wrap = document.getElementById('mineWrap');
  if (!wrap) return;
  if (!S.mine) initMine();
  const m = S.mine;
  const cells = m.cells.map((c, i) => {
    if (c.revealed && c.mine) return `<button class="mcell dead" data-i="${i}">✕</button>`;
    if (c.revealed) return `<button class="mcell open" data-i="${i}" data-n="${c.n}">${c.n > 0 ? c.n : ''}</button>`;
    if (c.flag) return `<button class="mcell flag" data-i="${i}">⚑</button>`;
    return `<button class="mcell" data-i="${i}"></button>`;
  }).join('');
  const flags = m.cells.filter(c => c.flag && !c.revealed).length;
  wrap.innerHTML = `
    <div class="row between" style="margin-bottom:10px">
      <div class="muted small">Мин: ${m.mineCount} · флагов: ${flags}</div>
      <button class="btn ${m.flagMode ? '' : 'btn-ghost'} btn-sm" id="mineModeBtn">${m.flagMode ? 'Флаги' : 'Открывать'}</button>
      <button class="btn btn-ghost btn-sm" id="mineNew">Новая игра</button>
    </div>
    <div class="mine" id="mineGrid">${cells}</div>
    <div class="muted small" style="margin-top:8px">${m.over ? (m.won ? 'Вы открыли все клетки — победа!' : 'Мина. Кликните «Новая игра».') : 'Открывайте клетки. Мины отмечайте флагами (правый клик или кнопка режима).'}</div>
  `;
  const grid = wrap.querySelector('#mineGrid');
  grid?.addEventListener('click', e => {
    const b = e.target.closest('.mcell'); if (!b) return;
    const i = Number(b.dataset.i);
    if (m.flagMode) mineFlag(i);
    else mineReveal(i);
  });
  grid?.addEventListener('contextmenu', e => {
    const b = e.target.closest('.mcell'); if (!b) return;
    e.preventDefault();
    mineFlag(Number(b.dataset.i));
  });
  wrap.querySelector('#mineModeBtn')?.addEventListener('click', () => {
    S.mine.flagMode = !S.mine.flagMode;
    renderMine();
  });
  wrap.querySelector('#mineNew')?.addEventListener('click', () => { initMine(); renderMine(); });
}

/* ---------- Казино ---------- */
function casinoBet(color) {
  const c = S.casino;
  const stakeRaw = Number((document.getElementById('casinoStake') || {}).value || c.stake || 0);
  const stake = Math.max(1, Math.floor(stakeRaw));
  if (!stake || stake <= 0) { toast('Введите ставку больше 0', true); return; }
  if (stake > S.money) { toast('Недостаточно денег на балансе', true); return; }
  S.money -= stake;
  S.totalSpent += stake;
  const result = Math.random() < 0.5 ? 'Белое' : 'Чёрное';
  const won = result === color;
  if (won) {
    S.money += stake * 2;
    c.streak = (c.streak || 0) + 1;
    c.last = `Выпал цвет: ${result} — вы выиграли! +${fmtMoney(stake * 2)}`;
    beep('good');
  } else {
    c.streak = 0;
    c.last = `Выпал цвет: ${result} — проигрыш`;
    beep('bad');
  }
  c.stake = stake;
  renderCasino();
  renderTopStats();
  checkAchievements();
}
function renderCasino() {
  const wrap = document.getElementById('casinoWrap');
  if (!wrap) return;
  const c = S.casino;
  wrap.innerHTML = `
    <div class="casino-board">
      <div class="casino-wheel"><span style="color:#fff">●</span>&nbsp;&nbsp;<span style="color:#666">●</span></div>
      <div class="muted small" style="margin:2px 0 12px">Выберите цвет — выпадание случается наугад. Выигрыш ×2.</div>
      <div class="field" style="margin-bottom:10px">
        <label for="casinoStake">Ставка (баланс ${fmtMoney(S.money)})</label>
        <input type="number" id="casinoStake" min="1" value="${esc(c.stake || 100)}" inputmode="numeric">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button class="btn" id="casinoBlack">БЕЛОЕ</button>
        <button class="btn btn-ghost" id="casinoWhite" style="border-color:#555;color:#e8e8e8">ЧЁРНОЕ</button>
      </div>
      <div class="casino-result" style="margin-top:12px">${c.last ? esc(c.last) : 'Ставьте и выбирайте цвет'}</div>
      <div class="muted small" style="margin-top:6px">Серия побед: ${c.streak || 0}</div>
    </div>
  `;
  wrap.querySelector('#casinoStake')?.addEventListener('input', e => { c.stake = Number(e.target.value || 0); });
  wrap.querySelector('#casinoBlack')?.addEventListener('click', () => casinoBet('Белое'));
  wrap.querySelector('#casinoWhite')?.addEventListener('click', () => casinoBet('Чёрное'));
}

window.Minigames = {
  new2048, move2048, render2048, isGameOver, handle2048Key,
  initMine, renderMine, renderCasino, casinoBet,
};
