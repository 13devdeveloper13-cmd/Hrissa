// Hrissa - M3: stars, level map, juice, flag language picker. M2: level 1 (Tunisian street), harissa canettes, score, house at the finish.
// Built on M1 (run, double jump, slide, Mama's slipper) and M1.5 (menu & language).
(() => {
  const W = 360, H = 640;            // logical portrait size (9:16)
  const GROUND_Y = 520;              // top of the ground
  const GRAVITY = 2200;              // px/s^2
  const JUMP_SPEED = -820;           // first jump
  const DJUMP_SPEED = -700;          // double jump
  const RUN_SPEED = 300;             // world scroll speed, px/s
  const SLIPPER_EXTRA = 120;         // slippers fly toward Felfel faster than the street scrolls
  const SLIDE_TIME = 0.6;            // seconds
  const SWIPE_MIN = 28;              // px (screen) downward to count as a swipe
  const FELFEL_X = 100;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let scale = 1;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
    canvas.style.marginTop = Math.max(0, (window.innerHeight - H * scale) / 2) + 'px';
    canvas.width = Math.round(W * scale * dpr);
    canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- languages ----------
  const LANGS = {
    tn: { name: 'Tounsi', rtl: false,
      play: 'Al3ab', language: 'El-logha', back: 'Arja3',
      hintJump: 'Enzel = naggez  ·  Enzel marrtin = naggez marrtin', hintSlide: 'Es7eb louta = tza7la9',
      gameOver: 'Khsert', gameOverSub: '', restart: '3awed men jdid',
      levels: 'El-niveauet', locked: 'Msakker', soon: '9riban', level2: 'Niveau 2 : El-Mdina', unlockNeed: 'Lezmek',
      levelName: 'Niveau 1 : Nhaj Nabeul', level1: 'Niveau 1 : Nhaj Nabeul', levelDone: 'Wsolt!', levelDoneSub: 'Felfel l9a eddar',
      score: 'Score', best: 'A7sen score', newBest: 'Score jdid!', replay: '3awed', menu: 'Menu' },
    ar: { name: 'العربية', rtl: true,
      play: 'العب', language: 'اللغة', back: 'رجوع',
      hintJump: 'اضغط = اقفز  ·  اضغط مرتين = قفزة مزدوجة', hintSlide: 'اسحب للأسفل = انزلق',
      gameOver: 'انتهت اللعبة', gameOverSub: 'أصابك شبشب ماما!', restart: 'أعد من جديد',
      levels: 'المستويات', locked: 'مقفل', soon: 'قريبا', level2: 'المستوى 2 : المدينة', unlockNeed: 'تحتاج',
      levelName: 'المستوى 1 : شوارع نابل', level1: 'المستوى 1 : شوارع نابل', levelDone: 'وصلت!', levelDoneSub: 'فلفل وجد الدار',
      score: 'النقاط', best: 'أفضل نتيجة', newBest: 'رقم قياسي جديد!', replay: 'أعد', menu: 'القائمة' },
    fr: { name: 'Français', rtl: false,
      play: 'Jouer', language: 'Langue', back: 'Retour',
      hintJump: 'Touche = saut  ·  Deux touches = double saut', hintSlide: 'Glisse vers le bas = glissade',
      gameOver: 'Perdu !', gameOverSub: 'La claquette de Maman t\'a eu !', restart: 'Rejouer',
      levels: 'Niveaux', locked: 'Verrouillé', soon: 'Bientôt', level2: 'Niveau 2 : La médina', unlockNeed: 'Il faut',
      levelName: 'Niveau 1 : Les rues de Nabeul', level1: 'Niveau 1 : Les rues de Nabeul', levelDone: 'Arrivé !', levelDoneSub: 'Felfel a trouvé la maison',
      score: 'Score', best: 'Meilleur score', newBest: 'Nouveau record !', replay: 'Rejouer', menu: 'Menu' },
    en: { name: 'English', rtl: false,
      play: 'Play', language: 'Language', back: 'Back',
      hintJump: 'Tap = jump  ·  Tap twice = double jump', hintSlide: 'Swipe down = slide',
      gameOver: 'Game over', gameOverSub: "Mama's slipper got you!", restart: 'Restart',
      levels: 'Levels', locked: 'Locked', soon: 'Coming soon', level2: 'Level 2: The medina', unlockNeed: 'Need',
      levelName: 'Level 1: Nabeul streets', level1: 'Level 1: Nabeul streets', levelDone: 'You made it!', levelDoneSub: 'Felfel found the house',
      score: 'Score', best: 'Best', newBest: 'New best!', replay: 'Replay', menu: 'Menu' },
  };
  // Derja in Arabic script, ready if the founder prefers it:
  // play 'العب', language 'اللغة', back 'ارجع', hintJump 'انزل = نقّز · انزل مرّتين = نقّز مرّتين',
  // hintSlide 'اسحب لوطة = تزحلق', gameOver 'خسرت', restart 'عاود من جديد'
  const LANG_ORDER = ['tn', 'ar', 'fr', 'en'];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  let lang = LANGS[store.get('hrissa.lang')] ? store.get('hrissa.lang') : 'tn';
  const T = () => LANGS[lang];
  function setLang(code) { lang = code; store.set('hrissa.lang', code); }

  // ---------- level 1 layout (same every try, like a Mario level) ----------
  const LEVEL = { length: 14000, seed: 7 };
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function buildLevel() {
    const r = rng(LEVEL.seed);
    const items = [];
    let at = 900;
    while (at < LEVEL.length - 900) {
      const progress = at / LEVEL.length;
      const high = at > 1800 && r() < 0.45;
      items.push({ kind: 'slipper', at, high });
      // canettes between slippers: a ground row, or a high row you need to jump for
      const gap = 420 + r() * (260 - 120 * progress);
      const n = 3 + Math.floor(r() * 3);
      const y = r() < 0.35 ? GROUND_Y - 120 : GROUND_Y - 22;
      const startX = at + gap * 0.35;
      for (let i = 0; i < n; i++) items.push({ kind: 'can', at: startX + i * 30, y });
      at += gap;
    }
    return items;
  }
  const LEVEL_ITEMS = buildLevel();
  const LEVEL_CANS = LEVEL_ITEMS.filter(i => i.kind === 'can').length;

  // ---------- buttons ----------
  let buttons = [];
  function button(label, y, action, opts = {}) {
    const w = opts.w || 220, h = opts.h || 56, x = opts.x !== undefined ? opts.x : W / 2 - w / 2;
    buttons.push({ x, y, w, h, action });
    ctx.fillStyle = opts.color || '#e8262b';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, h / 2) : ctx.rect(x, y, w, h); ctx.fill();
    if (opts.selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + (opts.font || 24) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.direction = opts.rtl ? 'rtl' : 'ltr';
    ctx.fillText(label, x + w / 2, y + h / 2 + 8);
    ctx.direction = 'ltr';
  }
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }
  function pressButton(e) {
    const p = toLogical(e);
    for (const b of buttons) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return true; }
    return false;
  }

  // ---------- saved progress ----------
  const UNLOCK_L2 = 60;                // canettes needed to unlock level 2
  let totalCans = parseInt(store.get('hrissa.totalCans') || '0', 10);
  let bestStars = parseInt(store.get('hrissa.stars.1') || '0', 10);
  function starsFor(n) { const r = n / LEVEL_CANS; return r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1; }

  // ---------- juice: particles + shake ----------
  let particles = [], shake = 0, flash = 0;
  function dust(x, y, n = 4) {
    for (let i = 0; i < n; i++) particles.push({ kind: 'dust', x: x + (Math.random() - 0.5) * 20, y: y - 2, vx: -60 - Math.random() * 80, vy: -30 - Math.random() * 40, t: 0, life: 0.45, r: 4 + Math.random() * 4 });
  }
  function sparkle(x, y) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, t: 0, life: 0.4, r: 3 }); }
  }
  function updateParticles(dt) {
    for (const q of particles) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.kind === 'dust' ? -20 : 200) * dt; }
    particles = particles.filter(q => q.t < q.life);
    shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 3);
  }
  function drawParticles() {
    for (const q of particles) {
      const a = 1 - q.t / q.life;
      ctx.globalAlpha = a;
      if (q.kind === 'dust') { ctx.fillStyle = '#b89a70'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1 + q.t * 2), 0, 7); ctx.fill(); }
      else { ctx.fillStyle = '#ffd34d'; drawStar(q.x, q.y, q.r * 2, q.r); }
    }
    ctx.globalAlpha = 1;
  }
  function drawStar(x, y, R, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }

  // ---------- flags (drawn in code, no image files needed) ----------
  function drawFlag(code, x, y, w, h) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 5) : ctx.rect(x, y, w, h); ctx.clip();
    if (code === 'tn') {
      ctx.fillStyle = '#e70013'; ctx.fillRect(x, y, w, h);
      const cx = x + w / 2, cy = y + h / 2, R = h * 0.26;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.fillStyle = '#e70013'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.75, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + R * 0.2, cy, R * 0.62, 0, 7); ctx.fill();
      ctx.fillStyle = '#e70013'; ctx.save(); ctx.translate(cx + R * 0.15, cy); ctx.rotate(-0.3); drawStar(0, 0, R * 0.45, R * 0.18); ctx.restore();
    } else if (code === 'ar') {
      ctx.fillStyle = '#006c35'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(h * 0.22) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
      ctx.fillText('لا إله إلا الله محمد رسول الله', x + w / 2, y + h * 0.48, w * 0.8);
      ctx.direction = 'ltr';
      ctx.fillRect(x + w * 0.25, y + h * 0.66, w * 0.48, h * 0.05);
      ctx.fillRect(x + w * 0.7, y + h * 0.62, w * 0.03, h * 0.13);
    } else if (code === 'en') {
      ctx.fillStyle = '#012169'; ctx.fillRect(x, y, w, h);
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#fff'; ctx.lineWidth = h * 0.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
      ctx.strokeStyle = '#c8102e'; ctx.lineWidth = h * 0.07;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(x + w / 2 - h * 0.17, y, h * 0.34, h); ctx.fillRect(x, y + h / 2 - h * 0.17, w, h * 0.34);
      ctx.fillStyle = '#c8102e'; ctx.fillRect(x + w / 2 - h * 0.1, y, h * 0.2, h); ctx.fillRect(x, y + h / 2 - h * 0.1, w, h * 0.2);
    } else if (code === 'fr') {
      ctx.fillStyle = '#002395'; ctx.fillRect(x, y, w / 3, h);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + w / 3, y, w / 3, h);
      ctx.fillStyle = '#ed2939'; ctx.fillRect(x + 2 * w / 3, y, w / 3 + 1, h);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 5) : ctx.rect(x, y, w, h); ctx.stroke();
  }
  function hitArea(x, y, w, h, action) { buttons.push({ x, y, w, h, action }); }

  // ---------- state ----------
  let screen = 'menu';               // menu | lang | map | game
  let dustT = 0, earnedStars = 0;
  let state, felfel, slippers, cans, nextItem, worldX, endTime, runTime, canCount, score, best, newBest, popups;
  function reset() {
    screen = 'game';
    state = 'play';                  // play | over | win
    felfel = { x: FELFEL_X, y: GROUND_Y, vy: 0, onGround: true, jumps: 0, slide: 0, squash: 0, fastDrop: false };
    slippers = []; cans = []; popups = []; particles = []; shake = 0; flash = 0; dustT = 0; earnedStars = 0;
    nextItem = 0;
    worldX = 0; runTime = 0; endTime = 0;
    canCount = 0; score = 0; newBest = false;
    best = parseInt(store.get('hrissa.best.1') || '0', 10);
  }
  reset();
  screen = 'menu';
  function toMenu() { screen = 'map'; state = 'play'; felfel.slide = 0; felfel.squash = 0; }

  // ---------- actions ----------
  function jump() {
    if (state !== 'play') return;
    const f = felfel;
    if (f.onGround) {
      f.vy = JUMP_SPEED; f.onGround = false; f.jumps = 1; f.slide = 0; f.squash = -0.15;
    } else if (f.jumps < 2) {
      f.vy = DJUMP_SPEED; f.jumps = 2; f.fastDrop = false; f.squash = -0.12;
    }
  }
  function slide() {
    if (state !== 'play') return;
    const f = felfel;
    if (f.onGround) f.slide = SLIDE_TIME;
    else { f.fastDrop = true; f.vy = Math.max(f.vy, 900); } // slam down, slide on landing
  }

  // ---------- input: tap = jump, swipe down = slide ----------
  let touch = null;
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (screen !== 'game') { pressButton(e); return; }
    if (state !== 'play') { if (endTime > 0.5) pressButton(e); return; }
    touch = { id: e.pointerId, y: e.clientY, swiped: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!touch || touch.id !== e.pointerId || touch.swiped) return;
    if (e.clientY - touch.y > SWIPE_MIN) { touch.swiped = true; slide(); }
  });
  canvas.addEventListener('pointerup', e => {
    if (!touch || touch.id !== e.pointerId) return;
    if (!touch.swiped) jump();
    touch = null;
  });
  canvas.addEventListener('pointercancel', () => { touch = null; });
  window.addEventListener('keydown', e => {
    const go = e.code === 'Space' || e.code === 'Enter';
    if (screen !== 'game') { if (screen === 'menu' && go) screen = 'map'; else if (screen === 'map' && go) reset(); return; }
    if (state !== 'play') { if (go && endTime > 0.5) reset(); return; }
    if (e.code === 'Space' || e.code === 'ArrowUp') jump();
    if (e.code === 'ArrowDown') slide();
  });

  // ---------- hitboxes ----------
  function felfelBox() {
    const f = felfel;
    if (f.slide > 0) return { x: f.x - 22, y: f.y - 30, w: 46, h: 30 };
    return { x: f.x - 16, y: f.y - 70, w: 34, h: 68 };
  }
  function slipperY(s) { return s.baseY + Math.sin(s.t * 6) * (s.high ? 4 : 2); }
  function slipperBox(s) { return { x: s.x - 20, y: slipperY(s) - 8, w: 40, h: 16 }; }
  function canBox(c) { return { x: c.x - 13, y: c.y - 18, w: 26, h: 36 }; }
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function finishRun(won) {
    state = won ? 'win' : 'over';
    endTime = 0; touch = null;
    totalCans += canCount; store.set('hrissa.totalCans', String(totalCans));
    if (!won) { shake = 0.35; flash = 1; }
    if (won) {
      earnedStars = starsFor(canCount);
      if (earnedStars > bestStars) { bestStars = earnedStars; store.set('hrissa.stars.1', String(bestStars)); }
      score += 500;                                // finish bonus
      if (score > best) { best = score; newBest = true; store.set('hrissa.best.1', String(best)); }
    }
  }

  // ---------- update ----------
  const houseScreenX = () => LEVEL.length - worldX + FELFEL_X;   // the house door sits at the end of the level
  function update(dt) {
    updateParticles(dt);
    if (screen !== 'game') { worldX = (worldX + RUN_SPEED * 0.4 * dt) % 4000; runTime += dt; return; }
    if (state !== 'play') {
      endTime += dt;
      if (state === 'win') { felfel.x = Math.min(houseScreenX() + 10, felfel.x + 120 * dt); runTime += dt; }
      popups.forEach(p => { p.t += dt; p.y -= 40 * dt; });
      return;
    }
    runTime += dt;
    const step = Math.min(RUN_SPEED * dt, LEVEL.length - worldX);
    worldX += step;
    score += step / 30;                               // ~1 point per "meter"

    const f = felfel;
    if (!f.onGround) {
      f.vy += GRAVITY * (f.fastDrop ? 2 : 1) * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y; f.vy = 0; f.onGround = true; f.jumps = 0; f.squash = 0.22; dust(f.x, GROUND_Y, 6);
        if (f.fastDrop) { f.slide = SLIDE_TIME; f.fastDrop = false; }
      }
    }
    if (f.slide > 0) f.slide = Math.max(0, f.slide - dt);
    f.squash *= Math.pow(0.0005, dt);
    if (f.onGround) { dustT -= dt; if (dustT <= 0) { dust(f.x - 10, GROUND_Y, f.slide > 0 ? 3 : 1); dustT = f.slide > 0 ? 0.05 : 0.14; } }

    // bring level items on screen when the street reaches them
    while (nextItem < LEVEL_ITEMS.length && LEVEL_ITEMS[nextItem].at <= worldX + W + 40) {
      const it = LEVEL_ITEMS[nextItem++];
      const x = it.at - worldX + FELFEL_X;
      if (it.kind === 'slipper') slippers.push({ x: W + 40, baseY: it.high ? GROUND_Y - 62 : GROUND_Y - 12, high: it.high, t: 0, spin: 0 });
      else cans.push({ x, y: it.y, t: Math.random() * 6 });
    }
    for (const s of slippers) { s.x -= (RUN_SPEED + SLIPPER_EXTRA) * dt; s.t += dt; s.spin += dt * 10; }
    for (const c of cans) { c.x -= step; c.t += dt; }
    slippers = slippers.filter(s => s.x > -60);
    cans = cans.filter(c => c.x > -30 && !c.got);
    popups.forEach(p => { p.t += dt; p.y -= 40 * dt; });
    popups = popups.filter(p => p.t < 0.7);

    const fb = felfelBox();
    for (const c of cans) {
      if (hit(fb, canBox(c))) { c.got = true; canCount++; score += 10; popups.push({ x: c.x, y: c.y - 20, t: 0 }); sparkle(c.x, c.y); }
    }
    for (const s of slippers) {
      if (hit(fb, slipperBox(s))) { finishRun(false); return; }
    }
    if (worldX >= LEVEL.length && f.onGround) finishRun(true);
  }

  // ---------- drawing: Tunisian street ----------
  const BLUE = '#1f6fb5';
  function drawHouseFront(x, w, h, variant, door) {
    const top = GROUND_Y - h;
    ctx.fillStyle = variant % 3 === 0 ? '#fbf7ef' : variant % 3 === 1 ? '#f4efe4' : '#f8f2e6';
    ctx.fillRect(x, top, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(x + w - 6, top, 6, h);    // side shade
    ctx.fillStyle = '#e8dfcd'; ctx.fillRect(x - 3, top - 6, w + 6, 8);       // roof edge
    // arched blue door
    const dw = 34, dh = 62, dx = x + (variant % 2 ? 16 : w - dw - 16);
    ctx.fillStyle = door || BLUE;
    ctx.beginPath(); ctx.moveTo(dx, GROUND_Y); ctx.lineTo(dx, GROUND_Y - dh + dw / 2);
    ctx.arc(dx + dw / 2, GROUND_Y - dh + dw / 2, dw / 2, Math.PI, 0); ctx.lineTo(dx + dw, GROUND_Y); ctx.fill();
    ctx.fillStyle = '#f2c230';                                               // studs
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(dx + 10 + j * 14, GROUND_Y - 44 + i * 13, 1.8, 0, 7); ctx.fill(); }
    // blue window with grille
    const wx = variant % 2 ? x + w - 34 : x + 12, wy = top + 22;
    ctx.fillStyle = BLUE; ctx.fillRect(wx, wy, 22, 26);
    ctx.strokeStyle = '#fbf7ef'; ctx.lineWidth = 1.5;
    ctx.beginPath(); for (let i = 1; i < 3; i++) { ctx.moveTo(wx + i * 7.3, wy); ctx.lineTo(wx + i * 7.3, wy + 26); } ctx.stroke();
    // jasmine / bougainvillea
    if (variant % 4 === 1) {
      ctx.fillStyle = '#d6338a';
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x + 6 + (i * 7) % 40, top + 4 + (i * 11) % 22, 5, 0, 7); ctx.fill(); }
    }
  }
  function drawPalm(x) {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.quadraticCurveTo(x - 8, GROUND_Y - 80, x + 4, GROUND_Y - 150); ctx.stroke();
    ctx.fillStyle = '#3e9b3a';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.55;
      ctx.save(); ctx.translate(x + 4, GROUND_Y - 150); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(28, 0, 30, 6, 0.25, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#7cc8f5'); sky.addColorStop(1, '#ffe7c2');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, GROUND_Y);
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(290, 90, 34, 0, Math.PI * 2); ctx.fill();

    // far: minaret + domes (slow)
    const far = worldX * 0.08;
    ctx.fillStyle = '#e9d9bd';
    for (let i = 0; i < 2; i++) {
      const mx = ((i * 300 + 120 - far) % 600 + 600) % 600 - 120;
      ctx.fillRect(mx, GROUND_Y - 300, 26, 300);
      ctx.fillRect(mx - 4, GROUND_Y - 306, 34, 10);
      ctx.fillRect(mx + 4, GROUND_Y - 332, 18, 28);
      ctx.beginPath(); ctx.arc(mx + 13, GROUND_Y - 332, 9, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 110, GROUND_Y - 190, 40, Math.PI, 0); ctx.fill();
      ctx.fillRect(mx + 70, GROUND_Y - 190, 80, 190);
    }
    // mid: row of white houses with blue doors (parallax)
    const mid = worldX * 0.45, HW = 120;
    const first = Math.floor(mid / HW) - 1;
    for (let i = first; i < first + 5; i++) {
      const x = i * HW - mid;
      const v = ((i * 7919) % 11 + 11) % 11;
      if (v === 4) { drawPalm(x + 60); continue; }
      drawHouseFront(x, HW - 8, 150 + (v % 3) * 30, v);
    }
    // street: cobblestones
    ctx.fillStyle = '#d9c3a0'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = '#c4a983'; ctx.fillRect(0, GROUND_Y, W, 6);
    ctx.fillStyle = '#c8b08c';
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 20;
      for (let i = -1; i < 10; i++) {
        const gx = ((i * 40 + off - worldX) % 400 + 400) % 400 - 40;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(gx, GROUND_Y + 14 + row * 28, 34, 20, 6) : ctx.rect(gx, GROUND_Y + 14 + row * 28, 34, 20); ctx.fill();
      }
    }
  }

  function drawJeddaHouse() {
    if (screen !== 'game') return;
    const x = houseScreenX();
    if (x > W + 200) return;
    // big white house with a yellow-studded blue door, the door centered on x
    const w = 200, h = 230, left = x - 60;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(left, GROUND_Y - h, w, h);
    ctx.fillStyle = '#e8dfcd'; ctx.fillRect(left - 4, GROUND_Y - h - 8, w + 8, 10);
    ctx.fillStyle = '#d6338a';
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(left + 10 + (i * 13) % 70, GROUND_Y - h + 6 + (i * 17) % 40, 6, 0, 7); ctx.fill(); }
    const dw = 56, dh = 100, dx = x - dw / 2;
    ctx.fillStyle = '#e8dfcd';
    ctx.beginPath(); ctx.moveTo(dx - 8, GROUND_Y); ctx.lineTo(dx - 8, GROUND_Y - dh + dw / 2);
    ctx.arc(x, GROUND_Y - dh + dw / 2, dw / 2 + 8, Math.PI, 0); ctx.lineTo(dx + dw + 8, GROUND_Y); ctx.fill();
    ctx.fillStyle = state === 'win' ? '#3a2614' : BLUE;               // door opens when Felfel arrives
    ctx.beginPath(); ctx.moveTo(dx, GROUND_Y); ctx.lineTo(dx, GROUND_Y - dh + dw / 2);
    ctx.arc(x, GROUND_Y - dh + dw / 2, dw / 2, Math.PI, 0); ctx.lineTo(dx + dw, GROUND_Y); ctx.fill();
    if (state !== 'win') {
      ctx.fillStyle = '#f2c230';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(dx + 12 + j * 16, GROUND_Y - 70 + i * 16, 2.2, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = BLUE; ctx.fillRect(left + 130, GROUND_Y - h + 50, 34, 40);
    // sign: a harissa canette above the door
    drawCan(x, GROUND_Y - dh - 30, 1.4, 0);
  }

  // Cartoon harissa canette (generic, no brand): yellow label, red peppers, pull-tab lid.
  function drawCan(x, y, s = 1, t = 0) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 2); ctx.scale(s, s);
    const OUT = '#3a2614', w = 11, top = -14, bot = 14;
    ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
    // body
    ctx.fillStyle = '#ffc928';
    ctx.beginPath(); ctx.moveTo(-w, top); ctx.lineTo(-w, bot); ctx.ellipse(0, bot, w, 3.5, 0, Math.PI, 0, true); ctx.lineTo(w, top); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // metal rims
    ctx.fillStyle = '#c9ced4';
    ctx.beginPath(); ctx.ellipse(0, bot, w, 3.5, 0, 0, Math.PI); ctx.lineTo(-w, bot - 3); ctx.ellipse(0, bot - 3, w, 3.5, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
    // red band
    ctx.fillStyle = '#e8262b'; ctx.fillRect(-w + 1, top + 5, 2 * w - 2, 4);
    // peppers on the label
    for (const [px, rot] of [[-5, 0.5], [0, 0], [5, -0.5]]) {
      ctx.save(); ctx.translate(px, 3); ctx.rotate(rot);
      ctx.fillStyle = '#d81e24';
      ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3e9b3a'; ctx.fillRect(-1, -7.5, 2, 2.5);
      ctx.restore();
    }
    // shine
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-w + 3, top + 2, 2.5, 24);
    // lid with pull-tab ring
    ctx.fillStyle = '#dfe3e8';
    ctx.beginPath(); ctx.ellipse(0, top, w, 4, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#8e959c'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, top, w - 3, 2.6, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.fillStyle = '#b8bec5';
    ctx.beginPath(); ctx.ellipse(-2, top, 4, 1.8, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawFelfel() {
    const f = felfel, { x, y } = f;
    let sx = 1 + f.squash, sy = 1 - f.squash, rot = 0;
    const running = f.onGround && f.slide === 0 && (state === 'play' || state === 'win');
    const bob = running ? Math.abs(Math.sin(runTime * 14)) * 4 : 0;
    if (f.slide > 0) { sx = 1.25; sy = 0.42; rot = -0.25; }
    if (state === 'win' && endTime > 1.2) return;           // he went inside

    const h = Math.max(0, GROUND_Y - y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, GROUND_Y + 4, 26 * Math.max(0.4, 1 - h / 300), 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, y - bob); ctx.rotate(rot); ctx.scale(sx, sy);
    if (state === 'over') ctx.rotate(0.5);
    ctx.fillStyle = '#e8262b';
    ctx.beginPath();
    ctx.moveTo(-20, -62);
    ctx.bezierCurveTo(18, -70, 30, -40, 20, -16);
    ctx.bezierCurveTo(12, 2, -4, 4, -18, 0);
    ctx.bezierCurveTo(-8, -10, -34, -40, -20, -62);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-8, -48, 5, 10, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3e9b3a';
    ctx.beginPath(); ctx.ellipse(-4, -66, 14, 6, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3e9b3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, -70); ctx.quadraticCurveTo(2, -84, 12, -86); ctx.stroke();
    if (state === 'over') {
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2.5;
      for (const [ex, ey] of [[2, -42], [15, -40]]) {
        ctx.beginPath(); ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4);
        ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4); ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(2, -42, 6, 0, Math.PI * 2); ctx.arc(15, -40, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(4, -41, 3, 0, Math.PI * 2); ctx.arc(16, -39, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a0f12'; ctx.lineWidth = 2;
      ctx.beginPath();
      if (state === 'win') ctx.arc(9, -32, 7, 0, Math.PI); else ctx.arc(9, -30, 6, 0.2, Math.PI - 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlipper(s) {
    ctx.save();
    ctx.translate(s.x, slipperY(s));
    ctx.rotate(Math.sin(s.spin) * 0.35);
    ctx.fillStyle = '#2f6fd6';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath(); ctx.ellipse(-6, -4, 10, 6, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(26, -4); ctx.lineTo(38, -4); ctx.moveTo(26, 4); ctx.lineTo(34, 4); ctx.stroke();
    ctx.restore();
  }

  function setText(size, bold, align = 'center') {
    ctx.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.direction = T().rtl ? 'rtl' : 'ltr';
  }

  function drawHUD() {
    // progress bar toward Jedda's house
    const p = Math.min(1, worldX / LEVEL.length);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(60, 22, 240, 12, 6) : ctx.rect(60, 22, 240, 12); ctx.fill();
    ctx.fillStyle = '#e8262b';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(60, 22, Math.max(12, 240 * p), 12, 6) : ctx.rect(60, 22, 240 * p, 12); ctx.fill();
    ctx.fillStyle = '#e8262b'; ctx.beginPath(); ctx.arc(60 + 240 * p, 28, 7, 0, 7); ctx.fill();
    // tiny house icon at the end
    ctx.fillStyle = '#fff'; ctx.fillRect(306, 18, 22, 18);
    ctx.fillStyle = BLUE; ctx.fillRect(313, 25, 8, 11);
    // canettes + score
    drawCan(28, 64, 0.9);
    ctx.fillStyle = '#3a2614'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    ctx.fillText('× ' + canCount, 44, 71);
    ctx.textAlign = 'right';
    ctx.fillText(String(Math.floor(score)), W - 16, 71);
    // +10 popups
    ctx.fillStyle = '#e8262b'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const q of popups) { ctx.globalAlpha = 1 - q.t / 0.7; ctx.fillText('+10', q.x, q.y); }
    ctx.globalAlpha = 1;
  }

  function drawHint() {
    if (runTime < 2.5) {
      ctx.fillStyle = 'rgba(58,38,20,0.85)'; setText(22, true);
      ctx.fillText(T().levelName, W / 2, 150);
    }
    if (runTime > 6) { ctx.direction = 'ltr'; return; }
    ctx.fillStyle = 'rgba(60,30,20,0.85)'; setText(16, true);
    const lines = [...T().hintJump.split('·').map(t => t.trim()), T().hintSlide];
    lines.forEach((t, i) => ctx.fillText(t, W / 2, 568 + i * 24));
    ctx.direction = 'ltr';
  }

  function drawEndScreen() {
    const won = state === 'win';
    if (won && endTime < 1.3) return;                 // let Felfel walk in first
    ctx.fillStyle = won ? 'rgba(20,40,70,0.5)' : 'rgba(40,15,10,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    setText(40, true);
    ctx.fillText(won ? T().levelDone : T().gameOver, W / 2, 200);
    setText(18, false);
    const sub = won ? T().levelDoneSub : T().gameOverSub;
    if (sub) ctx.fillText(sub, W / 2, 232);
    if (won) {
      for (let i = 0; i < 3; i++) {
        const appear = endTime - 1.6 - i * 0.35;
        const on = i < earnedStars && appear > 0;
        const sc = on ? Math.min(1, appear * 5) * (1 + Math.max(0, 0.3 - appear) ) : 1;
        ctx.save(); ctx.translate(W / 2 + (i - 1) * 56, 128 - (i === 1 ? 10 : 0)); ctx.scale(sc, sc);
        ctx.fillStyle = on ? '#ffd34d' : 'rgba(255,255,255,0.25)'; drawStar(0, 0, 24, 10);
        if (on) { ctx.strokeStyle = '#c98a00'; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.restore();
      }
      drawCan(W / 2 - 40, 272, 1.2);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
      ctx.fillText(canCount + ' / ' + LEVEL_CANS, W / 2 - 22, 281);
    }
    setText(20, true); ctx.fillStyle = '#fff';
    ctx.fillText(T().score + ' : ' + Math.floor(score), W / 2, won ? 326 : 272);
    setText(16, false); ctx.fillStyle = newBest ? '#ffd34d' : '#fff';
    ctx.fillText(newBest ? T().newBest : T().best + ' : ' + best, W / 2, won ? 352 : 298);
    ctx.direction = 'ltr';
    const by = won ? 380 : 330;
    button(won ? T().replay : T().restart, by, reset, { w: 240, rtl: T().rtl });
    button(T().menu, by + 70, toMenu, { w: 160, h: 46, color: '#7a3a1a', rtl: T().rtl, font: 20 });
  }

  function drawTitle() {
    ctx.fillStyle = '#e8262b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
    ctx.font = 'bold 64px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeText('Hrissa', W / 2, 150); ctx.fillText('Hrissa', W / 2, 150);
    ctx.fillStyle = '#7a3a1a'; ctx.font = 'italic 18px system-ui, sans-serif';
    ctx.fillText('Small but spicy', W / 2, 182);
  }
  function drawMenu() {
    drawTitle();
    button(T().play, 260, () => { screen = 'map'; }, { rtl: T().rtl });
    // small flag icon (top right) opens the language picker
    drawFlag(lang, W - 66, 18, 48, 32);
    hitArea(W - 76, 8, 68, 52, () => { screen = 'lang'; });
  }
  function drawLang() {
    drawTitle();
    LANG_ORDER.forEach((code, i) => {
      const L = LANGS[code];
      const cx = i % 2 ? W / 2 + 75 : W / 2 - 75, y = 225 + Math.floor(i / 2) * 120;
      const fw = 96, fh = 64, fx = cx - fw / 2;
      if (code === lang) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(fx - 6, y - 6, fw + 12, fh + 12, 9) : ctx.rect(fx - 6, y - 6, fw + 12, fh + 12); ctx.fill(); }
      drawFlag(code, fx, y, fw, fh);
      ctx.fillStyle = '#3a2614'; ctx.font = (code === lang ? 'bold ' : '') + '17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.direction = L.rtl ? 'rtl' : 'ltr'; ctx.fillText(L.name, cx, y + fh + 26); ctx.direction = 'ltr';
      hitArea(fx - 10, y - 10, fw + 20, fh + 46, () => setLang(code));
    });
    button(T().back, 480, () => { screen = 'menu'; }, { color: '#7a3a1a', rtl: T().rtl, h: 50, w: 180 });
  }
  function drawMap() {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3a2614'; setText(32, true); ctx.fillText(T().levels, W / 2, 80); ctx.direction = 'ltr';
    // total canettes
    drawCan(W / 2 - 34, 118, 1);
    ctx.fillStyle = '#3a2614'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(totalCans), W / 2 - 16, 126);
    // level 1 card
    card(160, '#e8262b', T().level1, true, bestStars, reset);
    // level 2 card
    const open2 = totalCans >= UNLOCK_L2;
    card(290, open2 ? '#1f6fb5' : '#8d8579', T().level2, open2, 0, null, open2 ? T().soon : null, !open2);
    button(T().back, 480, () => { screen = 'menu'; }, { color: '#7a3a1a', rtl: T().rtl, h: 50, w: 180 });
  }
  function card(y, color, title, open, stars, action, note, locked) {
    const x = 30, w = W - 60, h = 104;
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 18) : ctx.rect(x, y, w, h); ctx.fill();
    ctx.fillStyle = '#fff'; setText(20, true); ctx.fillText(title, W / 2, y + 34, w - 20); ctx.direction = 'ltr';
    if (locked) {
      // padlock + canettes needed
      ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 70, y + 58, 22, 18);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2 - 59, y + 58, 7, Math.PI, 0); ctx.stroke();
      setText(18, false); ctx.fillText(T().unlockNeed, W / 2 - 4, y + 74); ctx.direction = 'ltr';
      drawCan(W / 2 + 52, y + 68, 0.75);
      ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(UNLOCK_L2), W / 2 + 64, y + 75);
    } else if (note) {
      setText(18, false); ctx.fillText(note, W / 2, y + 74); ctx.direction = 'ltr';
    } else {
      for (let i = 0; i < 3; i++) { ctx.fillStyle = i < stars ? '#ffd34d' : 'rgba(255,255,255,0.35)'; drawStar(W / 2 + (i - 1) * 40, y + 70, 15, 6.5); }
    }
    if (action) hitArea(x, y, w, h, action);
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    buttons = [];
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 14 * shake / 0.35, (Math.random() - 0.5) * 14 * shake / 0.35);
    drawBackground();
    if (screen === 'game') {
      drawJeddaHouse();
      for (const c of cans) drawCan(c.x, c.y, 1, c.t);
      for (const s of slippers) drawSlipper(s);
      drawParticles();
      drawFelfel();
      ctx.restore();
      if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash * 0.6 + ')'; ctx.fillRect(0, 0, W, H); }
      drawHUD();
      if (state === 'play') drawHint(); else drawEndScreen();
    } else {
      ctx.restore();
      if (screen === 'menu') { felfel.x = FELFEL_X; felfel.y = GROUND_Y; drawFelfel(); drawMenu(); }
      else if (screen === 'map') drawMap();
      else drawLang();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // test hook (used for automated checks only)
  window.__hrissa = {
    get screen() { return screen; }, get lang() { return lang; }, get state() { return state; },
    get felfel() { return felfel; }, get slippers() { return slippers; }, get cans() { return cans; },
    get canCount() { return canCount; }, get score() { return score; }, get worldX() { return worldX; },
    totalCans: LEVEL_CANS, get savedCans() { return totalCans; }, get stars() { return bestStars; }, start: () => reset(),
  };
})();
