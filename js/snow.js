/* ======= CreateSite · анимация снега (canvas, позади интерфейса) ======= */

function initSnow() {
  if (window.__snowInited) return;
  const canvas = document.getElementById('snow');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  window.__snowInited = true;

  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let W = 0, H = 0, dpr = 1;
  let flakes = [];
  let last = performance.now();

  function makeFlake(anywhere) {
    const depth = Math.random(); // 0 — далеко и мелко, 1 — близко и крупно
    return {
      x: Math.random() * (W || window.innerWidth),
      y: anywhere ? Math.random() * (H || window.innerHeight) : -10,
      r: 0.8 + depth * 2.6,
      vy: 14 + depth * 48,            // px/сек вниз
      vx: -7 + Math.random() * 14,    // лёгкий ветер
      sway: 8 + depth * 22,           // покачивание
      freq: 0.35 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + depth * 0.58,
      twinkle: 0.4 + Math.random() * 0.8,
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = clamp(Math.round((W * H) / 15000), 30, 120);
    if (flakes.length > target) flakes.length = target;
    while (flakes.length < target) flakes.push(makeFlake(true));
  }

  function drawFlake(f, t) {
    const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
    const a = clamp(f.alpha * (0.78 + 0.22 * Math.sin(t * f.twinkle + f.phase)), 0.05, 0.95);
    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // один кадр: сдвинуть и нарисовать (или статичный кадр, если анимации выключены)
  function step(dt, t) {
    const frozen = reduceMotion || document.body.classList.contains('no-anim');
    ctx.clearRect(0, 0, W, H);
    if (frozen) {
      // статичный кадр: без покачивания и мерцания (t = 0), снег не движется
      for (const f of flakes) drawFlake(f, 0);
      return;
    }
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      if (f.y - f.r > H + 4) { f.y = -f.r - 4; f.x = Math.random() * W; }
      if (f.x < -14) f.x = W + 12;
      if (f.x > W + 14) f.x = -12;
      drawFlake(f, t);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    step(dt, now / 1000);
    requestAnimationFrame(loop);
  }

  resize();
  // первый кадр — сразу, не дожидаясь requestAnimationFrame
  step(0, performance.now() / 1000);
  requestAnimationFrame(loop);
  // страховка: если вкладка скрыта и rAF не тикает — двигаем снег таймером
  setInterval(() => {
    if (document.hidden) {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      step(dt, now / 1000);
    }
  }, 100);

  window.addEventListener('resize', () => {
    resize();
    step(0, performance.now() / 1000);
  });

  window.__snowStep = step; // необязательный отладочный хук
}

window.initSnow = initSnow;
