/* ============================================================
   ليلة رأس السنة — القلب النابض للصفحة
   ============================================================ */

/* ============================================================
   ✏️  عدّل من هنا وبس — كل حاجة تانية ماشية لوحدها
   ============================================================ */

const NAME  = "منمن";        // اسم البنت (سيبه "" لو مش عايز اسم خالص)
const LATIN = "manoon";      // الاسم بالحروف اللاتينية تحت الاسم العربي (اختياري)

const MESSAGE = `كل سنه وانت طيبه يا احلي حاجه حصلتلي في حياتي ويباركلي فيكي ومعايا كل سنه بإذن الله والسنه الجايه تبقا دبلتي في ايدك`;   // كلامه ليها — زي ما هو بالحرف

const CLOSING = "والسنه الجايه تبقا دبلتي في ايدك";   // السطر اللي يظهر في السما
const YEAR    = "2027";                       // السنة

/* ============================================================ */

(() => {
  'use strict';

  const DEFAULT_MESSAGE =
    "كل سنة وإنتي بخير.\nيا رب السنة الجديدة تكون أحلى من اللي فاتت، وأنا فيها جنبك.\nكل سنة وإنتي أجمل حاجة في سنتي.";

  const hasName = String(NAME || '').trim().length > 0;
  let messageText = String(MESSAGE || '').trim() || DEFAULT_MESSAGE;
  let greeting = '';

  if (hasName) {
    const t = messageText.replace(/^\s+/, '');
    const cut = t.startsWith(NAME + '،') || t.startsWith(NAME + ',') ? NAME.length + 1 : 0;
    if (cut) {
      greeting = NAME + '،';
      messageText = t.slice(cut).replace(/^\s+/, '');
    }
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 560;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- عناصر ---------- */
  const $ = (s) => document.querySelector(s);
  const cv = $('#fx');
  const ctx = cv.getContext('2d', { alpha: true });
  const sceneGift = $('#sceneGift');
  const sceneLetter = $('#sceneLetter');
  const sceneSky = $('#sceneSky');
  const envelope = $('#envelope');
  const seal = $('#seal');
  const sealLetter = $('#sealLetter');
  const hint = $('#hint');
  const letterEl = $('#letter');
  const greetEl = $('#greet');
  const bodyEl = $('#body');
  const heartEl = document.querySelector('.letter-heart');
  const cta = $('#toSky');
  const closingEl = $('#closing');
  const skyHint = $('#skyHint');
  const skyText = $('#skyText');
  const btnSound = $('#btnSound');
  const btnReplay = $('#btnReplay');
  const toName = $('#toName');
  const toLatin = $('#toLatin');
  const toBlock = $('#toBlock');

  /* ---------- حالة ---------- */
  let stage = 1;
  let W = 0, H = 0;
  let opened = false;
  let typing = false;
  let typeTimer = 0;
  let timers = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  /* ============================================================
     نصوص الصفحة
     ============================================================ */

  function paintCopy() {
    if (hasName) {
      toName.innerHTML = '';
      Array.from(NAME).forEach((ch, i) => {
        const s = document.createElement('span');
        s.textContent = ch === ' ' ? '\u00a0' : ch;
        s.style.animationDelay = (0.35 + i * 0.11) + 's';
        toName.appendChild(s);
      });
      toLatin.textContent = LATIN || '';
      sealLetter.textContent = NAME.trim().charAt(0);
    } else {
      toBlock.style.display = 'none';
      sealLetter.textContent = '♥';
      sealLetter.style.fontSize = '22px';
    }
    greetEl.textContent = greeting;
    if (messageText.length < 170) letterEl.classList.add('is-short');
    closingEl.textContent = CLOSING || 'كل سنة وإنتي بخير';
  }

  /* ============================================================
     الكانفس
     ============================================================ */

  const stars = [];
  const parts = [];

  const PALETTE = ['#ffd7a0', '#fff3dc', '#ff9fb4', '#ff6f96', '#c9a8ff', '#ffe08a'];
  const sprites = {};

  function sprite(col) {
    if (sprites[col]) return sprites[col];
    const s = document.createElement('canvas');
    s.width = s.height = 24;
    const c = s.getContext('2d');
    const g = c.createRadialGradient(12, 12, 0, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.24, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(12, 12, 12, 0, Math.PI * 2);
    c.fill();
    return (sprites[col] = s);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildStars();
    buildMotes();
    buildMoon();
    buildCity();
  }

  function buildStars() {
    stars.length = 0;
    const n = Math.max(50, Math.min(150, Math.round((W * H) / 11000)));
    for (let i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.94,
        r: 0.3 + Math.random() * 1.3,
        p: Math.random() * Math.PI * 2,
        s: 0.35 + Math.random() * 1.1,
        l: 1 + Math.random() * 2.4
      });
    }
  }

  /* ---------- القمر ---------- */
  let moonCv = null, moonR = 34, moonSize = 0;

  function buildMoon() {
    const r = Math.min(W * 0.1, 34);
    const pad = r * 0.7;
    const size = Math.ceil((r + pad) * 2);
    const cv2 = document.createElement('canvas');
    cv2.width = cv2.height = Math.ceil(size * DPR);
    const c = cv2.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const cx = size / 2, cy = size / 2;
    const g = c.createRadialGradient(cx - r * 0.34, cy - r * 0.38, r * 0.08, cx, cy, r);
    g.addColorStop(0, '#fff8ea');
    g.addColorStop(0.62, '#f7e2c3');
    g.addColorStop(1, '#e9c99b');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, r, 0, 6.2832);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.arc(cx + r * 0.5, cy - r * 0.16, r * 0.96, 0, 6.2832);
    c.fill();
    moonCv = cv2;
    moonR = r;
    moonSize = size;
  }

  function drawMoon(t) {
    if (!moonCv) return;
    const mx = W * 0.2;
    const my = H * 0.115;
    const pulse = 0.9 + 0.1 * Math.sin(t * 0.6);
    const glow = ctx.createRadialGradient(mx, my, moonR * 0.5, mx, my, moonR * 4.6);
    glow.addColorStop(0, 'rgba(255,236,205,' + (0.15 * pulse).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(255,236,205,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, moonR * 4.6, 0, 6.2832);
    ctx.fill();
    ctx.drawImage(moonCv, mx - moonSize / 2, my - moonSize / 2, moonSize, moonSize);
  }

  /* ---------- أنوار بعيدة تحت ---------- */
  const cityLights = [];
  function buildCity() {
    cityLights.length = 0;
    const n = Math.round(W / 12);
    for (let i = 0; i < n; i++) {
      cityLights.push({
        x: Math.random() * W,
        y: H - Math.random() * H * 0.045,
        r: 0.6 + Math.random() * 1.1,
        p: Math.random() * 6.28,
        s: 0.6 + Math.random() * 1.4
      });
    }
  }
  function drawCity(t) {
    for (let i = 0; i < cityLights.length; i++) {
      const l = cityLights[i];
      ctx.globalAlpha = 0.16 + 0.26 * (0.5 + 0.5 * Math.sin(t * l.s + l.p));
      ctx.fillStyle = i % 4 ? '#ffd9a6' : '#ff9fb4';
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- دقايق نور طايرة ---------- */
  const motes = [];
  function buildMotes() {
    motes.length = 0;
    const n = reduce ? 8 : 16;
    for (let i = 0; i < n; i++) {
      motes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.7 + Math.random() * 1.7,
        v: 0.1 + Math.random() * 0.3,
        p: Math.random() * 6.28,
        s: 0.3 + Math.random() * 0.7
      });
    }
  }
  function drawMotes(t) {
    const sp = sprite('#ffd7a0');
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.y -= m.v;
      m.x += Math.sin(t * 0.5 + m.p) * 0.12;
      if (m.y < -12) { m.y = H + 12; m.x = Math.random() * W; }
      const base = stage === 3 ? 0.24 : 0.12;
      ctx.globalAlpha = base + 0.26 * (0.5 + 0.5 * Math.sin(t * m.s + m.p));
      const s = m.r * 7;
      ctx.drawImage(sp, m.x - s / 2, m.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  const MAXP = reduce ? 260 : (isSmall ? 520 : 820);

  function addP(p) {
    if (parts.length < MAXP) parts.push(p);
    return p;
  }

  /* ---------- انفجارات ---------- */

  function burst(x, y, opt) {
    opt = opt || {};
    const room = MAXP - parts.length;
    let n = opt.n || (reduce ? 32 : 58);
    if (room < n * 1.2) n = Math.max(12, Math.floor(room / 1.6));
    const cols = opt.colors || PALETTE;
    const speed = opt.speed || 4.7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.14;
      const sp = speed * (0.32 + Math.random() * 0.8);
      addP({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 1.05 + Math.random() * 1.15,
        col: cols[(Math.random() * cols.length) | 0],
        sz: 1.3 + Math.random() * 1.7,
        grav: 0.038,
        drag: 0.981
      });
    }
    addP({ x, y, vx: 0, vy: 0, life: 0.34, col: '#fff6e2', sz: 9, grav: 0, drag: 1, flash: true });
    if (stage === 3) kickYear(x, y);
    chimeBurst(x);
    buzz(10);
  }

  function kickYear(x, y) {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p.year) continue;
      const dx = p.tx - x;
      const dy = p.ty - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 300) continue;
      const f = (1 - d / 300) * 30;
      p.jx += (dx / d) * f + (Math.random() - 0.5) * 6;
      p.jy += (dy / d) * f + (Math.random() - 0.5) * 6;
    }
  }

  function heartBurst(x, y) {
    const n = reduce ? 40 : 78;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      addP({
        x, y,
        vx: hx * 0.62,
        vy: hy * 0.62,
        life: 1.7 + Math.random() * 0.9,
        col: i % 3 ? '#ff8fa8' : '#ffd7a0',
        sz: 1.5 + Math.random() * 1.4,
        grav: 0.008,
        drag: 0.972
      });
    }
    addP({ x, y, vx: 0, vy: 0, life: 0.3, col: '#ffd0dc', sz: 8, grav: 0, drag: 1, flash: true });
    chimeBurst(x);
    buzz(18);
  }

  function trailDot(x, y, col) {
    addP({
      x, y,
      vx: (Math.random() - 0.5) * 1.1,
      vy: (Math.random() - 0.5) * 1.1 - 0.5,
      life: 0.55 + Math.random() * 0.6,
      col: col || (Math.random() < 0.5 ? '#ffd7a0' : '#ffb0c4'),
      sz: 1 + Math.random() * 1.4,
      grav: -0.006,
      drag: 0.97
    });
  }

  function shards(x, y) {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.2 + Math.random() * 3.4;
      addP({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.6,
        life: 0.8 + Math.random() * 0.9,
        col: Math.random() < 0.6 ? '#ffb3c2' : '#ffd7a0',
        sz: 1 + Math.random() * 1.6,
        grav: 0.09,
        drag: 0.975
      });
    }
  }

  /* ---------- السنة بالنور ---------- */

  function formYear() {
    const size = Math.min(W * 0.86, 460);
    const off = document.createElement('canvas');
    off.width = Math.round(size);
    off.height = Math.round(size * 0.5);
    const c = off.getContext('2d');
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const fs = Math.round(off.height * 0.74);
    c.font = '700 ' + fs + 'px Amiri, "Times New Roman", Georgia, serif';
    c.fillText(YEAR, off.width / 2, off.height * 0.53);

    const data = c.getImageData(0, 0, off.width, off.height).data;
    const step = Math.max(3, Math.round(size / 120));
    const pts = [];
    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        if (data[(y * off.width + x) * 4 + 3] > 140) pts.push([x - off.width / 2, y - off.height / 2]);
      }
    }
    for (let i = pts.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = pts[i]; pts[i] = pts[j]; pts[j] = tmp;
    }
    const cap = reduce ? 240 : (isSmall ? 380 : 540);
    const cx = W / 2;
    const cy = H * 0.37;

    pts.slice(0, cap).forEach((pt) => {
      addP({
        x: cx + (Math.random() - 0.5) * W * 0.95,
        y: cy + (Math.random() - 0.5) * H * 0.7,
        vx: 0, vy: 0,
        tx: cx + pt[0],
        ty: cy + pt[1],
        k: 0.05 + Math.random() * 0.055,
        life: 1e9,
        col: Math.random() < 0.22 ? '#fff3dc' : (Math.random() < 0.55 ? '#ffd7a0' : '#ffc078'),
        sz: 1.4 + Math.random() * 1.5,
        grav: 0, drag: 1,
        tw: Math.random() * 6.28,
        jx: 0, jy: 0,
        year: true
      });
    });
    shimmer();
  }

  /* ---------- قلوب طايرة ---------- */

  function spawnHeart() {
    parts.push({
      heart: true,
      x: Math.random() * W,
      y: H + 24,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.45 + Math.random() * 0.55),
      life: 7 + Math.random() * 3,
      max: 10,
      sz: 5 + Math.random() * 5,
      sway: Math.random() * 6.28,
      col: Math.random() < 0.7 ? '#ff8fa8' : '#ffd7a0'
    });
  }

  /* ============================================================
     الرسم
     ============================================================ */

  let tiltx = 0, tilty = 0, tx0 = 0, ty0 = 0;
  let nextBurst = 0, nextHeart = 0, lastFrame = 0;

  function drawStars(t) {
    const ox = tiltx * 9, oy = tilty * 7;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
      const x = s.x + ox * (s.r * 1.4);
      const y = s.y + oy * (s.r * 1.4);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff4e0';
      if (s.r < 0.75) {
        ctx.fillRect(x, y, s.r * 1.6, s.r * 1.6);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, 6.2832);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function heartPath(c, s) {
    c.beginPath();
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(a), 3) * (s / 16);
      const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * (s / 16);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath();
  }

  function frame(now) {
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(46, now - lastFrame) / 16.667;
    lastFrame = now;
    const t = now / 1000;

    ctx.clearRect(0, 0, W, H);
    drawMoon(t);
    drawCity(t);
    drawStars(t);
    drawMotes(t);

    ctx.globalCompositeOperation = 'lighter';

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];

      if (p.year) {
        const decay = Math.pow(0.9, dt);
        p.jx *= decay;
        p.jy *= decay;
        p.x += (p.tx + tiltx * 9 + p.jx - p.x) * p.k * dt;
        p.y += (p.ty + tilty * 7 + p.jy - p.y) * p.k * dt;
      } else if (p.heart) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * 0.9 + p.sway) * 0.35) * dt;
        p.life -= dt / 60;
        if (p.life <= 0 || p.y < -40) { parts.splice(i, 1); continue; }
        const fadeIn = Math.min(1, (p.max - p.life) / 0.8);
        const fadeOut = Math.min(1, p.life / 1.6);
        const a = Math.max(0, Math.min(fadeIn, fadeOut)) * 0.5;
        const g = sprite(p.col);
        const gs = p.sz * 4.2;
        ctx.globalAlpha = a * 0.5;
        ctx.drawImage(g, p.x - gs / 2, p.y - gs / 2, gs, gs);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        ctx.save();
        ctx.translate(p.x, p.y);
        heartPath(ctx, p.sz);
        ctx.fill();
        ctx.restore();
        continue;
      } else {
        p.vy += p.grav * dt;
        const d = Math.pow(p.drag, dt);
        p.vx *= d;
        p.vy *= d;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt / 60;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
      }

      const sp = sprite(p.col);

      if (p.flash) {
        const a = Math.max(0, p.life / 0.34);
        ctx.globalAlpha = a * 0.9;
        const s = p.sz * (2.4 - a * 1.2);
        ctx.drawImage(sp, p.x - s / 2, p.y - s / 2, s, s);
        continue;
      }

      if (p.year) {
        const tw = 0.68 + 0.32 * Math.sin(t * 2.2 + p.tw);
        ctx.globalAlpha = tw * 0.9;
        const s = p.sz * 3.6;
        ctx.drawImage(sp, p.x - s / 2, p.y - s / 2, s, s);
        continue;
      }

      const a = Math.min(1, p.life / 0.75);
      ctx.globalAlpha = a * 0.45;
      ctx.strokeStyle = p.col;
      ctx.lineWidth = Math.max(0.8, p.sz * 0.7);
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * 1.7, p.y - p.vy * 1.7);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.globalAlpha = a;
      const s2 = p.sz * 4;
      ctx.drawImage(sp, p.x - s2 / 2, p.y - s2 / 2, s2, s2);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    /* أجواء السما */
    if (stage === 3) {
      if (now > nextBurst) {
        const bx = W * (0.14 + Math.random() * 0.72);
        const by = H * (0.10 + Math.random() * 0.5);
        burst(bx, by, { n: isSmall ? 44 : 62 });
        nextBurst = now + 1000 + Math.random() * 1400;
      }
      if (now > nextHeart) {
        spawnHeart();
        nextHeart = now + 2200 + Math.random() * 2600;
      }
    }

    requestAnimationFrame(frame);
  }

  /* ============================================================
     الميل
     ============================================================ */

  let cssTick = 0;
  function applyTilt() {
    tiltx += (tx0 - tiltx) * 0.12;
    tilty += (ty0 - tilty) * 0.12;
    const now = performance.now();
    if (now - cssTick > 80) {
      cssTick = now;
      document.documentElement.style.setProperty('--tiltx', tiltx.toFixed(3));
      document.documentElement.style.setProperty('--tilty', tilty.toFixed(3));
    }
  }

  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null && e.beta == null) return;
    const g = e.gamma || 0;
    const b = (e.beta || 45) - 45;
    tx0 = Math.max(-1, Math.min(1, g / 26));
    ty0 = Math.max(-1, Math.min(1, b / 34));
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    tx0 = Math.max(-1, Math.min(1, (e.clientX / W - 0.5) * 2));
    ty0 = Math.max(-1, Math.min(1, (e.clientY / H - 0.5) * 2));
  }, { passive: true });

  /* ============================================================
     الصوت
     ============================================================ */

  let AC = null, padGain = null, soundOn = false, lastChime = 0;

  function audioInit() {
    if (AC) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    AC = new Ctx();
    padGain = AC.createGain();
    padGain.gain.value = 0;
    const lp = AC.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 820;
    padGain.connect(lp).connect(AC.destination);
    [146.83, 220, 293.66].forEach((f, i) => {
      const o = AC.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = AC.createGain();
      g.gain.value = i ? 0.16 : 0.3;
      o.connect(g).connect(padGain);
      o.start();
    });
  }

  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

  function chimeBurst(x) {
    if (!soundOn || !AC) return;
    const now = performance.now();
    if (now - lastChime < 110) return;
    lastChime = now;
    const f = NOTES[Math.min(NOTES.length - 1, Math.floor((x / W) * NOTES.length))];
    chime(f, 0.09, 0.85);
  }

  function chime(freq, vol, dur) {
    if (!AC) return;
    const t0 = AC.currentTime;
    const o = AC.createOscillator();
    const o2 = AC.createOscillator();
    const g = AC.createGain();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2.01;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    o2.connect(g);
    g.connect(AC.destination);
    o.start(t0); o2.start(t0);
    o.stop(t0 + dur + 0.05); o2.stop(t0 + dur + 0.05);
  }

  function shimmer() {
    if (!soundOn || !AC) return;
    [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      setTimeout(() => chime(f, 0.05, 1.4), i * 110);
    });
  }

  function buzz(ms) {
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
  }

  function setSoundState(on) {
    audioInit();
    if (!AC) return;
    soundOn = on;
    if (soundOn && AC.state !== 'running') {
      const resume = AC.resume();
      if (resume && typeof resume.catch === 'function') resume.catch(() => {});
    }
    btnSound.classList.toggle('is-muted', !soundOn);
    btnSound.setAttribute('aria-pressed', String(soundOn));
    padGain.gain.cancelScheduledValues(AC.currentTime);
    padGain.gain.linearRampToValueAtTime(soundOn ? 0.05 : 0, AC.currentTime + 0.8);
  }

  btnSound.addEventListener('click', () => {
    setSoundState(!soundOn);
    if (soundOn) chime(880, 0.07, 0.7);
  });

  const soundStartEvents = ['pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'];
  function removeSoundStartFallback() {
    soundStartEvents.forEach((eventName) => window.removeEventListener(eventName, autoStartSound));
  }
  function autoStartSound() {
    if (!soundOn) setSoundState(true);
    else if (AC && AC.state !== 'running') {
      const resume = AC.resume();
      if (resume && typeof resume.catch === 'function') resume.catch(() => {});
    }
    if (AC && AC.state === 'running') removeSoundStartFallback();
  }
  soundStartEvents.forEach((eventName) => {
    window.addEventListener(eventName, autoStartSound, { passive: true });
  });
  audioInit();
  if (AC) {
    AC.addEventListener('statechange', () => {
      if (AC.state === 'running') removeSoundStartFallback();
    });
    setSoundState(true);
  }

  /* ============================================================
     الخطوات
     ============================================================ */

  function openGift() {
    if (opened || stage !== 1) return;
    opened = true;
    hint.classList.add('is-off');
    const r = seal.getBoundingClientRect();
    shards(r.left + r.width / 2, r.top + r.height / 2);
    seal.classList.add('is-broken');
    buzz(16);
    if (soundOn) chime(392, 0.1, 0.5);

    later(() => envelope.classList.add('is-open'), 220);
    later(() => {
      sceneGift.classList.add('is-leaving');
      sceneLetter.classList.add('is-on');
      document.body.classList.replace('stage-1', 'stage-2');
      stage = 2;
    }, 900);
    later(startTyping, 1450);
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function startTyping() {
    const chars = Array.from(messageText);
    const caret = '<span class="caret"></span>';
    let i = 0;
    let acc = '';
    typing = true;
    bodyEl.textContent = '';

    function step() {
      if (!typing) return;
      if (i >= chars.length) { finishTyping(); return; }
      const ch = chars[i++];
      acc += ch;
      bodyEl.innerHTML = escapeHtml(acc) + caret;
      if (letterEl.scrollHeight > letterEl.clientHeight) {
        letterEl.scrollTop = letterEl.scrollHeight;
      }
      let d = 27;
      if (ch === '،' || ch === ',') d = 200;
      else if (ch === '.' || ch === '!' || ch === '؟' || ch === ':') d = 330;
      else if (ch === '\n') d = 400;
      else if (ch === ' ') d = 36;
      typeTimer = setTimeout(step, reduce ? 6 : d);
    }
    step();
  }

  function finishTyping() {
    if (!typing) return;
    typing = false;
    clearTimeout(typeTimer);
    bodyEl.textContent = messageText;
    heartEl.classList.add('is-on');
    cta.classList.add('is-on');
    if (soundOn) chime(1046.5, 0.05, 1.2);
  }

  letterEl.addEventListener('click', () => {
    if (typing) finishTyping();
  });

  function goSky() {
    if (stage !== 2) return;
    stage = 3;
    clearTimers();
    sceneLetter.classList.add('is-leaving');
    document.body.classList.replace('stage-2', 'stage-3');
    later(() => {
      sceneLetter.classList.remove('is-on', 'is-leaving');
      sceneSky.classList.add('is-on');
      skyText.classList.add('is-on');
      burst(W * 0.5, H * 0.32, { n: 74, speed: 5.6 });
      later(() => burst(W * 0.26, H * 0.2, { n: 52 }), 220);
      later(() => burst(W * 0.74, H * 0.24, { n: 52 }), 420);
      later(formYear, 900);
      nextBurst = performance.now() + 2400;
      nextHeart = performance.now() + 1400;
      later(() => skyHint.classList.add('is-off'), 7000);
    }, 540);
  }

  cta.addEventListener('click', goSky);

  /* ---------- لمس السما ---------- */

  let downAt = 0, downX = 0, downY = 0, moved = 0, pressing = false, lastTrail = 0;

  function pointOf(e) {
    return { x: e.clientX, y: e.clientY };
  }

  window.addEventListener('pointerdown', (e) => {
    if (stage !== 3) return;
    const p = pointOf(e);
    downAt = performance.now();
    downX = p.x; downY = p.y;
    moved = 0;
    pressing = true;
    trailDot(p.x, p.y);
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    if (stage !== 3 || !pressing) return;
    const p = pointOf(e);
    moved += Math.abs(p.x - downX) + Math.abs(p.y - downY);
    downX = p.x; downY = p.y;
    const now = performance.now();
    if (now - lastTrail > 26) {
      lastTrail = now;
      trailDot(p.x, p.y);
    }
  }, { passive: true });

  function release(e) {
    if (stage !== 3 || !pressing) return;
    pressing = false;
    const dt = performance.now() - downAt;
    const p = pointOf(e);
    if (dt > 480 && moved < 26) {
      heartBurst(p.x, p.y);
    } else if (moved < 26) {
      burst(p.x, p.y, { n: 46, speed: 4.4 });
    }
    skyHint.classList.add('is-off');
  }

  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', () => { pressing = false; }, { passive: true });

  /* ---------- من الأول ---------- */

  function reset() {
    clearTimers();
    clearTimeout(typeTimer);
    typing = false;
    opened = false;
    pressing = false;
    parts.length = 0;
    stage = 1;

    document.body.classList.remove('stage-2', 'stage-3');
    document.body.classList.add('stage-1');

    sceneGift.classList.remove('is-leaving');
    sceneLetter.classList.remove('is-on', 'is-leaving');
    sceneSky.classList.remove('is-on');
    skyText.classList.remove('is-on');

    envelope.classList.remove('is-open');
    seal.classList.remove('is-broken');
    hint.classList.remove('is-off');
    skyHint.classList.remove('is-off');
    cta.classList.remove('is-on');
    heartEl.classList.remove('is-on');
    bodyEl.textContent = '';
    letterEl.scrollTop = 0;

    setTimeout(() => sceneGift.classList.add('is-on'), 30);
  }

  btnReplay.addEventListener('click', reset);

  /* ============================================================
     بداية
     ============================================================ */

  function boot() {
    paintCopy();
    resize();
    requestAnimationFrame(frame);

    setInterval(applyTilt, 33);

    setTimeout(() => document.body.classList.add('ready'), 60);

    sceneGift.addEventListener('click', (e) => {
      if (e.target.closest('#envelope') || e.target.closest('.envelope-wrap')) openGift();
    });

    envelope.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGift(); }
    });

    window.addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(resize, 180); });

    /* أول ثانية: حاجة بتحصل */
    later(() => {
      if (stage === 1) {
        const r = envelope.getBoundingClientRect();
        trailDot(r.left + r.width * 0.18, r.top + r.height * 0.3, '#ffd7a0');
        trailDot(r.left + r.width * 0.82, r.top + r.height * 0.4, '#ffb0c4');
      }
    }, 700);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
