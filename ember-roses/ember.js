/* Ember Roses - motion layer.
   Embers spawn from the fire the artwork already draws, so the movement
   belongs to that fire rather than floating over the picture. */
(() => {
  'use strict';

  // Ember sources sampled from the artwork's own spark fan (x, y, weight),
  // normalised to the image box.
  const SPAWN = [
    [0.6944, 0.2250, 0.0483], [0.5833, 0.2550, 0.0374], [0.5278, 0.2250, 0.0369], [0.4722, 0.2250, 0.0360],
    [0.6389, 0.2550, 0.0339], [0.8056, 0.2250, 0.0336], [0.6389, 0.2850, 0.0334], [0.3611, 0.2850, 0.0332],
    [0.4167, 0.2850, 0.0318], [0.5833, 0.2850, 0.0308], [0.7500, 0.2250, 0.0296], [0.3056, 0.2850, 0.0282],
    [0.5278, 0.2550, 0.0275], [0.6944, 0.2550, 0.0272], [0.7500, 0.1950, 0.0258], [0.8611, 0.2550, 0.0250],
    [0.6389, 0.2250, 0.0247], [0.5278, 0.2850, 0.0234], [0.3056, 0.2550, 0.0228], [0.8611, 0.2850, 0.0226],
    [0.4722, 0.2550, 0.0214], [0.5833, 0.2250, 0.0207], [0.4167, 0.2550, 0.0187], [0.2500, 0.2850, 0.0186],
    [0.6944, 0.2850, 0.0173], [0.3611, 0.2550, 0.0171], [0.4167, 0.2250, 0.0165], [0.8611, 0.2250, 0.0122],
    [0.8056, 0.2850, 0.0117], [0.7500, 0.2850, 0.0115], [0.4722, 0.1950, 0.0109], [0.4722, 0.2850, 0.0099],
    [0.6944, 0.1950, 0.0097], [0.8056, 0.2550, 0.0094], [0.5278, 0.1950, 0.0072], [0.8056, 0.1950, 0.0071],
    [0.7500, 0.0450, 0.0061], [0.4167, 0.1950, 0.0056], [0.2500, 0.2550, 0.0054], [0.8056, 0.0750, 0.0046],
    [0.5278, 0.1650, 0.0043], [0.7500, 0.1650, 0.0043], [0.4722, 0.1350, 0.0043], [0.7500, 0.2550, 0.0042],
    [0.8056, 0.1050, 0.0042], [0.8056, 0.1650, 0.0042]
  ];
  const SPAWN_TOTAL = SPAWN.reduce((sum, p) => sum + p[2], 0);

  const scene = document.getElementById('scene');
  const tiltEl = document.getElementById('tilt');
  const glowEl = document.getElementById('glow');
  const canvas = document.getElementById('fx');
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  let W = 0, H = 0, S = 1, dpr = 1;
  let running = false, rafId = 0, last = 0, clock = 0;
  let spawnAcc = 0, crackleAt = 2.2, frames = 0;
  let wind = 0, windTarget = 0;
  let tiltX = 0, tiltY = 0, tiltXNow = 0, tiltYNow = 0;

  const MAX_PARTS = coarse ? 150 : 240;
  const parts = [];
  const flashes = [];

  function sprite(stops) {
    const c = document.createElement('canvas');
    const R = 32;
    c.width = c.height = R * 2;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(R, R, 0, R, R, R);
    for (const [at, col] of stops) grad.addColorStop(at, col);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(R, R, R, 0, Math.PI * 2);
    g.fill();
    return c;
  }

  const SPR = [
    sprite([[0, 'rgba(255,252,238,1)'], [0.2, 'rgba(255,216,132,0.92)'], [0.42, 'rgba(255,126,34,0.2)'], [1, 'rgba(255,70,0,0)']]),
    sprite([[0, 'rgba(255,226,160,0.95)'], [0.24, 'rgba(255,148,54,0.45)'], [0.55, 'rgba(224,64,12,0.1)'], [1, 'rgba(200,40,0,0)']]),
    sprite([[0, 'rgba(255,140,80,0.9)'], [0.28, 'rgba(210,38,16,0.32)'], [1, 'rgba(140,0,0,0)']])
  ];

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const inBouquet = (x, y) => y > 0.17 * H && y < 0.55 * H && x > 0.06 * W && x < 0.94 * W;
  const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 0.5;

  function pickSpawn() {
    let r = Math.random() * SPAWN_TOTAL;
    for (let i = 0; i < SPAWN.length; i++) {
      r -= SPAWN[i][2];
      if (r <= 0) return SPAWN[i];
    }
    return SPAWN[SPAWN.length - 1];
  }

  function trim() {
    if (parts.length > MAX_PARTS) parts.splice(0, parts.length - MAX_PARTS);
  }

  function addEmber() {
    const p = pickSpawn();
    const hot = Math.random() < 0.3;
    parts.push({
      x: (p[0] + gauss() * 0.028) * W,
      y: (p[1] + Math.abs(gauss()) * 0.03) * H,
      vx: gauss() * 0.012 * H,
      vy: -(0.05 + Math.random() * 0.08) * H,
      life: 0,
      ttl: 2.4 + Math.random() * 2.6,
      size: (1.05 + Math.random() * 2.1) * S,
      spr: hot ? 1 : 0,
      sway: (5 + Math.random() * 13) * S,
      swayFreq: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      flFreq: 5 + Math.random() * 7,
      drag: 0.18,
      grav: -0.012 * H
    });
    trim();
  }

  function addSpark(x, y, speed, ttl, size, spr) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6;
    parts.push({
      x, y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      life: 0,
      ttl,
      size,
      spr,
      sway: 0,
      swayFreq: 0,
      phase: Math.random() * Math.PI * 2,
      flFreq: 9 + Math.random() * 9,
      drag: 2.1,
      grav: 0.11 * H
    });
    trim();
  }

  function burst(x, y, n, power) {
    const count = Math.min(n, 34);
    const rose = inBouquet(x, y);
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.7;
      const speed = (0.085 + Math.random() * 0.22) * H * power;
      parts.push({
        x: x + gauss() * 4 * S,
        y: y + gauss() * 4 * S,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        life: 0,
        ttl: 0.6 + Math.random() * 0.7,
        size: (1.4 + Math.random() * 2.2) * S,
        spr: rose ? (Math.random() < 0.4 ? 2 : (Math.random() < 0.4 ? 1 : 0)) : (Math.random() < 0.4 ? 1 : 0),
        sway: 0,
        swayFreq: 0,
        phase: Math.random() * Math.PI * 2,
        flFreq: 9 + Math.random() * 11,
        drag: 1.15,
        grav: 0.1 * H
      });
    }
    // a few of them cool into embers and keep rising, like the ones above the bouquet
    for (let i = 0; i < Math.round(count * 0.45); i++) {
      parts.push({
        x: x + gauss() * 6 * S,
        y: y + gauss() * 6 * S,
        vx: gauss() * 0.02 * H,
        vy: -(0.03 + Math.random() * 0.06) * H,
        life: 0,
        ttl: 1.4 + Math.random() * 1.6,
        size: (0.9 + Math.random() * 1.5) * S,
        spr: rose && Math.random() < 0.3 ? 2 : (Math.random() < 0.3 ? 1 : 0),
        sway: (5 + Math.random() * 12) * S,
        swayFreq: 0.6 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        flFreq: 6 + Math.random() * 7,
        drag: 0.5,
        grav: -0.008 * H
      });
    }
    flashes.push({ x, y, r: 18 * S, life: 0, ttl: 0.34 });
    trim();
  }

  function trail(x, y, dist) {
    const n = clamp(Math.round(dist / (9 * S)), 1, 4);
    for (let i = 0; i < n; i++) {
      const rose = inBouquet(x, y);
      addSpark(x + gauss() * 3 * S, y + gauss() * 3 * S, (0.02 + Math.random() * 0.05) * H, 0.4 + Math.random() * 0.6, (0.7 + Math.random() * 1.2) * S, rose && Math.random() < 0.45 ? 2 : (Math.random() < 0.35 ? 1 : 0));
    }
  }

  function crackle() {
    const p = pickSpawn();
    const x = (p[0] + gauss() * 0.02) * W;
    const y = (p[1] + gauss() * 0.02) * H;
    for (let i = 0; i < 3; i++) {
      addSpark(x, y, (0.02 + Math.random() * 0.04) * H, 0.35 + Math.random() * 0.4, (0.6 + Math.random() * 0.9) * S, 1);
    }
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.life += dt;
      const k = f.life / f.ttl;
      if (k >= 1) { flashes.splice(i, 1); continue; }
      const r = f.r * (0.8 + k * 2.6);
      ctx.globalAlpha = (1 - k) * (1 - k) * 0.8;
      ctx.drawImage(SPR[1], f.x - r, f.y - r, r * 2, r * 2);
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      const k = p.life / p.ttl;
      if (k >= 1) { parts.splice(i, 1); continue; }

      p.vy += p.grav * dt;
      p.vx *= 1 - p.drag * dt;
      p.vy *= 1 - p.drag * dt * 0.6;
      p.x += (p.vx + wind + Math.sin(clock * p.swayFreq + p.phase) * p.sway) * dt;
      p.y += p.vy * dt;

      const flick = 0.68 + 0.32 * Math.sin(clock * p.flFreq + p.phase * 2.3);
      const alpha = Math.pow(Math.sin(k * Math.PI), 0.85) * flick;
      if (alpha <= 0.01) continue;
      const size = p.size * (1 - 0.32 * k) * 4.6;

      // short streak along the direction of travel: reads as ember, not bokeh
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 0.02 * H) {
        const tail = Math.min(34 * S, sp * 0.05);
        const nx = p.vx / sp, ny = p.vy / sp;
        ctx.globalAlpha = alpha * 0.3;
        ctx.strokeStyle = p.spr === 2 ? 'rgba(255,96,40,0.9)' : 'rgba(255,178,86,0.9)';
        ctx.lineWidth = Math.max(0.6, p.size * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - nx * tail, p.y - ny * tail);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      ctx.globalAlpha = alpha;
      ctx.drawImage(SPR[p.spr], p.x - size * 0.5, p.y - size * 0.5, size, size);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (!last) last = now;
    const raw = (now - last) / 1000;
    last = now;
    const dt = clamp(raw, 0.001, 0.05);
    frames++;
    clock += dt;

    const rate = reduced.matches ? 4 : coarse ? 18 : 26;
    spawnAcc += rate * dt;
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      if (parts.length < MAX_PARTS - 12) addEmber();
    }
    if (!reduced.matches && clock > crackleAt) {
      crackleAt = clock + 1.5 + Math.random() * 3.4;
      crackle();
    }

    // tilt: the whole picture leans a hair, the flame leans more
    const ease = Math.min(1, dt * 3.2);
    tiltXNow += (tiltX - tiltXNow) * ease;
    tiltYNow += (tiltY - tiltYNow) * ease;
    wind += (windTarget - wind) * Math.min(1, dt * 2.6);

    if (!reduced.matches) {
      tiltEl.style.transform = 'translate3d(' + (Math.round(-tiltXNow * 2.4 * S * dpr) / dpr) + 'px,' + (Math.round(-tiltYNow * 1.8 * S * dpr) / dpr) + 'px,0)';
      glowEl.style.transform = 'translate3d(' + (tiltXNow * 5 * S).toFixed(2) + 'px,' + (tiltYNow * 3.5 * S).toFixed(2) + 'px,0)';
    }

    draw(dt);
  }

  function start() {
    if (running || !W || !H) return;
    running = true;
    last = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function resize() {
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = Math.round(r.width);
    H = Math.round(r.height);
    let d = Math.min(window.devicePixelRatio || 1, 2);
    const budget = 1800000;
    if (W * H * d * d > budget) d = Math.max(1, Math.sqrt(budget / (W * H)));
    dpr = d;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.max(0.55, W / 400);
    if (parts.length === 0) {
      for (let i = 0; i < (coarse ? 18 : 26); i++) addEmber();
      for (const p of parts) p.life = Math.random() * p.ttl * 0.8;
    }
    start();
  }

  function toCanvas(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (W / (r.width || W)),
      y: (clientY - r.top) * (H / (r.height || H))
    };
  }

  // ---- touch / pointer
  let activeId = null;
  let lastX = 0, lastY = 0, downAt = 0, moved = 0, interacted = false;

  let orientBound = false;
  function bindOrient() {
    if (orientBound) return;
    orientBound = true;
    window.addEventListener('deviceorientation', onOrient, true);
  }

  function requestTilt() {
    const D = window.DeviceOrientationEvent;
    if (!D) return;
    if (typeof D.requestPermission !== 'function') { bindOrient(); return; }
    D.requestPermission().then((res) => { if (res === 'granted') bindOrient(); }).catch(() => {});
  }

  scene.addEventListener('pointerdown', (e) => {
    if (activeId !== null) return;
    const firstTouch = !interacted;
    activeId = e.pointerId;
    const pt = toCanvas(e.clientX, e.clientY);
    lastX = pt.x;
    lastY = pt.y;
    downAt = performance.now();
    moved = 0;
    scene.classList.add('pressed');
    interacted = true;
    burst(pt.x, pt.y, coarse ? 20 : 26, 1);
    if (scene.setPointerCapture) {
      try { scene.setPointerCapture(e.pointerId); } catch (err) {}
    }
    if (firstTouch) requestTilt();
  }, { passive: true });

  scene.addEventListener('pointermove', (e) => {
    if (activeId === null) {
      // desktop: the pointer itself leans the fire, no click needed
      if (e.pointerType === 'mouse' && !reduced.matches) {
        const r = canvas.getBoundingClientRect();
        if (!r.width) return;
        tiltX = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        tiltY = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
        windTarget = tiltX * 0.055 * W;
      }
      return;
    }
    if (e.pointerId !== activeId) return;
    const pt = toCanvas(e.clientX, e.clientY);
    const dx = pt.x - lastX;
    const dy = pt.y - lastY;
    const dist = Math.hypot(dx, dy);
    if (dist > 1.5) {
      moved += dist;
      trail(pt.x, pt.y, dist);
      lastX = pt.x;
      lastY = pt.y;
    }
  }, { passive: true });

  function release(e) {
    if (e.pointerId !== activeId) return;
    const pt = toCanvas(e.clientX, e.clientY);
    const quick = performance.now() - downAt < 300 && moved < 14;
    if (quick) burst(pt.x, pt.y, 10, 0.6);
    activeId = null;
    setTimeout(() => scene.classList.remove('pressed'), 90);
  }

  scene.addEventListener('pointerup', release, { passive: true });
  scene.addEventListener('pointercancel', release, { passive: true });

  // ---- tilt
  function onOrient(e) {
    if (e.gamma === null && e.beta === null) return;
    tiltX = clamp((e.gamma || 0) / 28, -1, 1);
    tiltY = clamp(((e.beta || 0) - 42) / 40, -1, 1);
    windTarget = tiltX * 0.055 * W;
  }

  if (typeof window.DeviceOrientationEvent !== 'undefined') bindOrient();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else { last = 0; start(); }
  });

  if (reduced.addEventListener) reduced.addEventListener('change', () => { tiltEl.style.transform = 'translate3d(0,0,0)'; glowEl.style.transform = ''; });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(scene);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));

  if (document.readyState === 'complete') resize();
  else window.addEventListener('load', resize);

  // no text prompt: the fire itself shows it can be touched
  function nudge(delay) {
    setTimeout(() => {
      if (interacted || !W) return;
      burst(0.576 * W, 0.235 * H, 16, 0.8);
    }, delay);
  }
  nudge(1500);
  nudge(6000);

  // small hook so the page can be checked without touching it
  window.emberRoses = {
    count: () => parts.length,
    burst: (x, y, n) => burst(x || W / 2, y || H / 2, n || 24, 1),
    debug: () => ({ tiltX: tiltX, tiltY: tiltY, tiltXNow: tiltXNow, tiltYNow: tiltYNow, wind: wind, windTarget: windTarget, frames: frames, reduced: reduced.matches, running: running, W: W, H: H, S: S })
  };
})();
