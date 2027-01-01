/* CLUTCH - a sixty second booth game.
   Tap when the closing ring meets the core. Perfect timing builds the combo.
   No external assets, no network, no dependencies. MIT licensed. */
(() => {
  const cv = document.getElementById('stage');
  const ctx = cv.getContext('2d');
  const el = {
    score: document.getElementById('score'),
    combo: document.getElementById('combo'),
    time: document.getElementById('time'),
    start: document.getElementById('start'),
    over: document.getElementById('over'),
    play: document.getElementById('play'),
    again: document.getElementById('again'),
    finalScore: document.getElementById('finalScore'),
    best: document.getElementById('best'),
    verdict: document.getElementById('verdict'),
    share: document.getElementById('share'),
    toast: document.getElementById('toast')
  };

  const RUN_SECONDS = 60;
  const LIVES = 3;
  const BEST_KEY = 'clutch.best.v1';

  let W = 0, H = 0, DPR = 1, unit = 1, cx = 0, cy = 0, coreR = 0, spawnR = 0;
  let running = false, last = 0, raf = 0;
  let score = 0, combo = 1, lives = LIVES, timeLeft = RUN_SECONDS;
  let orbs = [], parts = [], ripples = [];
  let spawnTimer = 0, spawnEvery = 1.15, speed = 150, shake = 0, elapsed = 0, best = 0;

  try { best = Number(localStorage.getItem(BEST_KEY) || 0); } catch (e) { best = 0; }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    unit = Math.min(W, H);
    cx = W / 2; cy = H / 2 + unit * 0.02;
    coreR = unit * 0.085;
    spawnR = Math.hypot(W, H) * 0.55;
  }
  window.addEventListener('resize', resize);

  // ---------- audio: tiny synth, no files
  let actx = null;
  function tone(freq, dur, type, gain) {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.value = gain || 0.05;
      o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio is optional */ }
  }

  // ---------- game objects
  function spawn() {
    const angle = Math.random() * Math.PI * 2;
    const kind = Math.random() < 0.12 ? 'heavy' : 'normal';
    orbs.push({
      a: angle,
      r: spawnR,
      v: speed * (kind === 'heavy' ? 0.8 : 1) * (0.9 + Math.random() * 0.25),
      kind,
      hue: kind === 'heavy' ? 12 : 168,
      trail: []
    });
  }

  function burst(x, y, hue, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 220;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, t: 0, hue });
    }
  }

  function ripple(x, y, hue) { ripples.push({ x, y, r: coreR * 0.6, t: 0, hue }); }

  function toast(text, hue) {
    el.toast.textContent = text;
    el.toast.style.color = hue === 'bad' ? 'var(--bad)' : hue === 'warm' ? 'var(--warm)' : 'var(--hot)';
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.toast.classList.remove('show'), 420);
  }

  function hud() {
    el.score.textContent = String(score);
    el.combo.textContent = 'x' + combo;
    el.time.textContent = String(Math.max(0, Math.ceil(timeLeft)));
  }

  // ---------- input
  function tap(px, py) {
    if (!running) return;
    const sweet = coreR + unit * 0.055;
    let target = null, bestGap = Infinity;
    for (const o of orbs) {
      if (o.dead) continue;
      const gap = Math.abs(o.r - sweet);
      if (gap < bestGap) { bestGap = gap; target = o; }
    }
    const perfect = unit * 0.018, good = unit * 0.05;
    if (target && bestGap <= perfect) return hit(target, 'perfect', px, py);
    if (target && bestGap <= good) return hit(target, 'good', px, py);
    // nothing in the window: a whiff costs the combo, not a life
    combo = 1; hud(); toast('early', 'warm');
    tone(140, 0.08, 'square', 0.03);
  }

  function hit(o, grade, px, py) {
    o.dead = true;
    const x = cx + Math.cos(o.a) * o.r, y = cy + Math.sin(o.a) * o.r;
    if (grade === 'perfect') {
      score += 100 * combo;
      combo = Math.min(combo + 1, 9);
      burst(x, y, o.hue, 16); ripple(cx, cy, o.hue);
      tone(520 + combo * 40, 0.09, 'triangle', 0.06);
      toast(combo > 3 ? 'perfect x' + combo : 'perfect', 'hot');
    } else {
      score += 40 * Math.max(1, combo - 1);
      combo = Math.max(1, combo);
      burst(x, y, o.hue, 8);
      tone(330, 0.08, 'sine', 0.05);
      toast('good', 'warm');
    }
    if (o.kind === 'heavy') score += 50;
    hud();
  }

  function breach(o) {
    o.dead = true;
    lives -= 1;
    combo = 1;
    shake = 16;
    burst(cx, cy, 350, 22);
    tone(90, 0.22, 'sawtooth', 0.07);
    toast(lives > 0 ? 'breach' : 'core down', 'bad');
    hud();
    if (lives <= 0) end('Core down');
  }

  // ---------- loop
  function step(ts) {
    if (!running) return;
    if (!last) last = ts;
    let dt = (ts - last) / 1000; last = ts;
    dt = Math.min(dt, 0.05);
    elapsed += dt;
    timeLeft -= dt;

    // difficulty ramp across the run
    const p = 1 - Math.max(0, timeLeft) / RUN_SECONDS;
    spawnEvery = 1.15 - 0.62 * p;
    speed = 150 + 190 * p;

    spawnTimer -= dt;
    if (spawnTimer <= 0) { spawn(); spawnTimer = spawnEvery * (0.85 + Math.random() * 0.4); }

    const sweet = coreR + unit * 0.055;
    for (const o of orbs) {
      if (o.dead) continue;
      o.r -= o.v * dt;
      o.trail.push(o.r);
      if (o.trail.length > 8) o.trail.shift();
      if (o.r <= coreR * 0.92) breach(o);
    }
    orbs = orbs.filter((o) => !o.dead);

    for (const q of parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; q.vy *= 0.96; }
    parts = parts.filter((q) => q.t < q.life);
    for (const r of ripples) { r.t += dt; r.r += unit * 0.9 * dt; }
    ripples = ripples.filter((r) => r.t < 0.5);
    if (shake > 0) shake = Math.max(0, shake - dt * 60);

    if (timeLeft <= 0) { timeLeft = 0; end('Sixty seconds'); return; }
    draw(p);
    raf = requestAnimationFrame(step);
  }

  function draw(p) {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // background
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
    g.addColorStop(0, '#0d1426'); g.addColorStop(1, '#05080f');
    ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, H + 80);

    // faint grid
    ctx.strokeStyle = 'rgba(120,150,220,.06)'; ctx.lineWidth = 1;
    const gs = unit * 0.12;
    for (let x = (cx % gs) - gs; x < W + gs; x += gs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = (cy % gs) - gs; y < H + gs; y += gs) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // ripples
    for (const r of ripples) {
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${r.hue},90%,65%,${0.5 * (1 - r.t / 0.5)})`;
      ctx.lineWidth = 3; ctx.stroke();
    }

    // core
    const pulse = 1 + Math.sin(elapsed * 6) * 0.03 + p * 0.06;
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 1.9);
    coreGrad.addColorStop(0, 'rgba(120,255,225,.55)');
    coreGrad.addColorStop(0.5, 'rgba(78,240,201,.16)');
    coreGrad.addColorStop(1, 'rgba(78,240,201,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath(); ctx.arc(cx, cy, coreR * 1.9, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.arc(cx, cy, coreR * pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1a18'; ctx.fill();
    ctx.lineWidth = unit * 0.006; ctx.strokeStyle = 'rgba(120,255,225,.9)'; ctx.stroke();

    // the timing window ring
    const sweet = coreR + unit * 0.055;
    ctx.beginPath(); ctx.arc(cx, cy, sweet, 0, Math.PI * 2);
    ctx.setLineDash([unit * 0.012, unit * 0.02]);
    ctx.strokeStyle = 'rgba(255,207,92,.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.setLineDash([]);

    // lives
    for (let i = 0; i < LIVES; i++) {
      ctx.beginPath();
      ctx.arc(W - 26 - i * 22, H - 26, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < lives ? 'rgba(255,95,126,.95)' : 'rgba(255,95,126,.18)';
      ctx.fill();
    }

    // orbs
    for (const o of orbs) {
      for (let i = 0; i < o.trail.length; i++) {
        const rr = o.trail[i];
        const alpha = (i / o.trail.length) * 0.35;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(o.a) * rr, cy + Math.sin(o.a) * rr, unit * 0.012 * (0.4 + i / o.trail.length), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${o.hue},95%,62%,${alpha})`; ctx.fill();
      }
      const x = cx + Math.cos(o.a) * o.r, y = cy + Math.sin(o.a) * o.r;
      const rad = unit * (o.kind === 'heavy' ? 0.028 : 0.02);
      const og = ctx.createRadialGradient(x, y, 0, x, y, rad * 2.4);
      og.addColorStop(0, `hsla(${o.hue},100%,80%,.95)`);
      og.addColorStop(1, `hsla(${o.hue},100%,60%,0)`);
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(x, y, rad * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = `hsl(${o.hue},95%,70%)`; ctx.fill();
    }

    // particles
    for (const q of parts) {
      const a = 1 - q.t / q.life;
      ctx.beginPath(); ctx.arc(q.x, q.y, unit * 0.006 * a + 1, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${q.hue},95%,70%,${a})`; ctx.fill();
    }

    // time draining, drawn tight around the action so the eye never leaves the core
    const frac = Math.max(0, timeLeft) / RUN_SECONDS;
    ctx.beginPath();
    ctx.arc(cx, cy, sweet + unit * 0.055, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.strokeStyle = 'rgba(111,139,255,.45)'; ctx.lineWidth = Math.max(2, unit * 0.005); ctx.stroke();

    ctx.restore();
  }

  function start() {
    resize();
    score = 0; combo = 1; lives = LIVES; timeLeft = RUN_SECONDS; elapsed = 0;
    orbs = []; parts = []; ripples = []; spawnTimer = 0.4; shake = 0; last = 0;
    running = true;
    el.start.hidden = true; el.over.hidden = true;
    hud();
    tone(660, 0.12, 'triangle', 0.05);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(step);
  }

  function end(reason) {
    running = false;
    cancelAnimationFrame(raf);
    const isBest = score > best;
    if (isBest) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {} }
    el.finalScore.textContent = String(score);
    el.best.textContent = String(best);
    el.verdict.textContent = isBest ? 'New booth record' : reason;
    el.share.textContent = combo >= 5 ? 'You held the core at x' + combo + '.' : 'Sixty seconds. Again?';
    el.over.hidden = false;
    tone(isBest ? 880 : 240, 0.3, isBest ? 'triangle' : 'sine', 0.06);
    draw(1);
  }

  function pos(ev) {
    const r = cv.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  // read-only state hook, used by the demo recorder and the booth display
  window.__clutch = () => ({ orbs: orbs.map((o) => ({ r: o.r, a: o.a })), sweet: coreR + unit * 0.055, running, score, combo, lives, timeLeft });

  cv.addEventListener('pointerdown', (ev) => { ev.preventDefault(); const q = pos(ev); tap(q.x, q.y); }, { passive: false });
  window.addEventListener('keydown', (ev) => { if (ev.code === 'Space' || ev.code === 'Enter') { ev.preventDefault(); if (running) tap(cx, cy); } });
  el.play.addEventListener('click', start);
  el.again.addEventListener('click', start);

  resize();
  // idle scene behind the title card
  (function idle() {
    if (running) return;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
    g.addColorStop(0, '#0d1426'); g.addColorStop(1, '#05080f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1a18'; ctx.fill();
    ctx.strokeStyle = 'rgba(120,255,225,.5)'; ctx.lineWidth = 2; ctx.stroke();
    requestAnimationFrame(idle);
  })();
})();
