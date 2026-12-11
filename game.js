// Hrissa - Zellige tiles race (prototype): rotate Nabeul ceramic tiles to build Felfel's road to Jedda's house.
(() => {
  const W = 360, H = 640;            // logical portrait size (9:16)
  const GROUND_Y = 520;              // street level on the menu backdrop
  let worldX = 0;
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

  function setText(size, bold, align = 'center') {
    ctx.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.direction = T().rtl ? 'rtl' : 'ltr';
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


  function drawPepper(x, y, s = 1, face = 'normal', sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s * sx, s * sy); if (face === 'dizzy') ctx.rotate(0.5);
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
    if (face === 'dizzy') {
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
      if (face === 'happy') ctx.arc(9, -32, 7, 0, Math.PI); else ctx.arc(9, -30, 6, 0.2, Math.PI - 0.4);
      ctx.stroke();
    }
    ctx.restore();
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

  // ---------- extra texts for the tile game ----------
  const MORE = {
    tn: { tapHint: 'Enzel 3al zlij bech tdawrou', go: 'Yallah!', bump: 'Felfel tkhabat fel 7it!', next: 'Ba3dou', bravo: 'Bravo!', puzzle: 'Lo3ba' },
    ar: { tapHint: 'اضغط على البلاطة لتدويرها', go: 'هيّا!', bump: 'فلفل اصطدم بالحائط!', next: 'التالي', bravo: 'أحسنت!', puzzle: 'لغز' },
    fr: { tapHint: 'Touche une tuile pour la tourner', go: 'Go !', bump: 'Felfel s\'est cogné !', next: 'Suivant', bravo: 'Bravo !', puzzle: 'Puzzle' },
    en: { tapHint: 'Tap a tile to turn it', go: 'Go!', bump: 'Felfel hit a wall!', next: 'Next', bravo: 'Well done!', puzzle: 'Puzzle' },
  };
  for (const k in MORE) Object.assign(LANGS[k], MORE[k]);

  // ---------- grid ----------
  const COLS = 5, ROWS = 8, TS = 60, GX = 30, GY = 118;
  const N = 0, E = 1, S = 2, Wd = 3;                    // directions
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
  const bit = d => 1 << d;
  const rotMask = (m, r) => { let o = 0; for (let d = 0; d < 4; d++) if (m & bit(d)) o |= bit((d + r) % 4); return o; };
  const STRAIGHT = bit(N) | bit(S), CORNER = bit(N) | bit(E), TEE = bit(N) | bit(E) | bit(S);

  // Hand-made puzzles: Felfel's best road (through the 3 canettes), start column, house column, speed (tiles/s).
  const PUZZLES = [
    { sc: 2, gc: 2, speed: 0.55, seed: 11, cans: [[5, 1], [3, 3], [1, 3]],
      path: [[7, 2], [6, 2], [5, 2], [5, 1], [4, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [1, 2], [0, 2]] },
    { sc: 0, gc: 4, speed: 0.7, seed: 23, cans: [[6, 2], [4, 0], [2, 2]],
      path: [[7, 0], [6, 0], [6, 1], [6, 2], [5, 2], [4, 2], [4, 1], [4, 0], [3, 0], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [1, 4], [0, 4]] },
    { sc: 4, gc: 0, speed: 0.85, seed: 37, cans: [[4, 4], [2, 2], [3, 0]],
      path: [[7, 4], [6, 4], [6, 3], [6, 2], [5, 2], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [2, 3], [2, 2], [2, 1], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0]] },
  ];
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function dirTo(a, b) { for (let d = 0; d < 4; d++) if (a[0] + DR[d] === b[0] && a[1] + DC[d] === b[1]) return d; return -1; }
  function buildPuzzle(p) {
    const r = rng(p.seed);
    const grid = [];
    for (let i = 0; i < ROWS; i++) { grid.push([]); for (let j = 0; j < COLS; j++) {
      const base = [STRAIGHT, CORNER, CORNER, TEE][Math.floor(r() * 4)];
      grid[i].push({ base, rot: Math.floor(r() * 4), vis: 0, can: false, locked: false, pulse: 0 });
    } }
    p.path.forEach((cell, k) => {
      const prev = k === 0 ? [cell[0] + 1, cell[1]] : p.path[k - 1];
      const next = k === p.path.length - 1 ? [cell[0] - 1, cell[1]] : p.path[k + 1];
      const m = bit(dirTo(cell, prev)) | bit(dirTo(cell, next));
      const t = grid[cell[0]][cell[1]];
      t.base = m;                                   // solved when rot % 4 == 0 (or % 2 for straights)
      const straight = m === STRAIGHT || m === (bit(E) | bit(Wd));
      t.rot = straight ? 1 + 2 * Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
    });
    for (const [i, j] of p.cans) grid[i][j].can = true;
    for (const row of grid) for (const t of row) t.vis = t.rot * Math.PI / 2;
    return grid;
  }
  const maskOf = t => rotMask(t.base, t.rot);

  // ---------- saved progress ----------
  const UNLOCK_L2 = 7;                                   // canettes (best per puzzle, summed) to unlock level 2
  const loadArr = k => { try { const a = JSON.parse(store.get(k)); return Array.isArray(a) ? a : [0, 0, 0]; } catch (e) { return [0, 0, 0]; } };
  let pStars = loadArr('hrissa.z.stars'), pCans = loadArr('hrissa.z.cans');
  const totalBestCans = () => pCans.reduce((a, b) => a + b, 0);
  const starsFor = n => n >= 3 ? 3 : n === 2 ? 2 : 1;

  // ---------- game state ----------
  let screen = 'menu';                                   // menu | lang | map | game
  let pi = 0, grid, state, countdown, endTime, canCount, fel, earnedStars, time = 0;
  function startPuzzle(i) {
    pi = i; grid = buildPuzzle(PUZZLES[i]);
    screen = 'game'; state = 'ready'; countdown = 3; endTime = 0; canCount = 0; earnedStars = 0;
    particles = []; shake = 0; flash = 0;
    // Felfel starts just below the grid and walks north into the bottom row
    fel = { r: ROWS, c: PUZZLES[i].sc, entry: S, exit: N, prog: 0.5, face: 'normal' };
  }
  function toMap() { screen = 'map'; }

  const cellCenter = (r, c) => ({ x: GX + c * TS + TS / 2, y: GY + r * TS + TS / 2 });
  const edgePoint = (r, c, d) => { const p = cellCenter(r, c); return { x: p.x + DC[d] * TS / 2, y: p.y + DR[d] * TS / 2 }; };
  function felPos() {
    const f = fel;
    if (f.exit < 0 && f.prog > 0.5) f.prog = 0.5;
    if (f.prog < 0.5) { const a = edgePoint(f.r, f.c, f.entry), b = cellCenter(f.r, f.c), k = f.prog * 2; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    const a = cellCenter(f.r, f.c), b = edgePoint(f.r, f.c, f.exit), k = (f.prog - 0.5) * 2;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  function chooseExit(mask, entry) {
    const d = (entry + 2) % 4;                          // the way he's facing
    for (const x of [d, (d + 1) % 4, (d + 3) % 4]) if (mask & bit(x)) return x;   // straight, then right, then left
    return -1;
  }
  function lose() {
    state = 'over'; endTime = 0; fel.face = 'dizzy'; shake = 0.35; flash = 1;
  }
  function win() {
    state = 'win'; endTime = 0; fel.face = 'happy';
    earnedStars = starsFor(canCount);
    pStars[pi] = Math.max(pStars[pi], earnedStars); pCans[pi] = Math.max(pCans[pi], canCount);
    store.set('hrissa.z.stars', JSON.stringify(pStars)); store.set('hrissa.z.cans', JSON.stringify(pCans));
    const p = cellCenter(-1, PUZZLES[pi].gc); for (let i = 0; i < 3; i++) sparkle(p.x + (i - 1) * 20, p.y + 10);
  }

  function update(dt) {
    time += dt;
    updateParticles(dt);
    if (screen !== 'game') { worldX = (worldX + 120 * dt) % 4000; return; }
    for (const row of grid) for (const t of row) {
      const target = t.rot * Math.PI / 2; t.vis += (target - t.vis) * Math.min(1, dt * 18); t.pulse = Math.max(0, t.pulse - dt * 4);
    }
    if (state === 'over' || state === 'win') { endTime += dt; if (state === 'win' && fel.prog < 1) fel.prog = Math.min(1, fel.prog + dt * 1.5); return; }
    if (state === 'ready') { countdown -= dt; if (countdown <= 0) state = 'walk'; return; }
    // walking
    const f = fel;
    const before = f.prog;
    f.prog += PUZZLES[pi].speed * dt;
    if (before < 0.5 && f.prog >= 0.5) {
      if (f.r < ROWS && f.r >= 0) {
        const t = grid[f.r][f.c];
        if (t.can) { t.can = false; canCount++; const p = cellCenter(f.r, f.c); sparkle(p.x, p.y); }
      }
      if (f.exit < 0) { lose(); return; }             // dead end inside a tile
    }
    if (f.prog >= 1) {
      const nr = f.r + DR[f.exit], nc = f.c + DC[f.exit];
      if (nr < 0 && nc === PUZZLES[pi].gc && f.exit === N) { f.r = -1; f.c = nc; f.entry = S; f.exit = N; f.prog = 0; win(); return; }
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) { f.prog = 1; lose(); return; }
      if (f.r >= 0 && f.r < ROWS) grid[f.r][f.c].locked = false;
      const t = grid[nr][nc], entry = (f.exit + 2) % 4;
      if (!(maskOf(t) & bit(entry))) { f.prog = 1; lose(); return; }   // the next tile has no road on this side
      t.locked = true;
      f.r = nr; f.c = nc; f.entry = entry; f.exit = chooseExit(maskOf(t), entry); f.prog = 0;
    }
  }

  // ---------- input ----------
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (screen !== 'game') { pressButton(e); return; }
    if (state === 'over' || state === 'win') { if (endTime > 0.6) pressButton(e); return; }
    if (pressButton(e)) return;
    const p = toLogical(e);
    const c = Math.floor((p.x - GX) / TS), r = Math.floor((p.y - GY) / TS);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    const t = grid[r][c];
    if (t.locked || (fel.r === r && fel.c === c)) { t.pulse = 1; return; }
    t.rot += 1; t.pulse = 0.6;
  });

  // ---------- drawing: zellige tiles ----------
  const ROAD = '#e0a85a', ROAD_EDGE = '#7a4a22', TILE = '#fbf6ea', ZBLUE = '#5b8fd0', ZYEL = '#f2c230', ZGREEN = '#2e8b57';
  function drawTile(r, c, t) {
    const p = cellCenter(r, c), h = TS / 2;
    ctx.save(); ctx.translate(p.x, p.y);
    const sc = 1 - t.pulse * 0.06; ctx.scale(sc, sc);
    ctx.rotate(t.vis);
    // ceramic base
    ctx.fillStyle = TILE; ctx.fillRect(-h + 1, -h + 1, TS - 2, TS - 2);
    // corner motifs (quarter rosettes)
    for (let k = 0; k < 4; k++) {
      ctx.save(); ctx.rotate(k * Math.PI / 2);
      ctx.fillStyle = ZBLUE; ctx.beginPath(); ctx.moveTo(-h + 1, -h + 1); ctx.arc(-h + 1, -h + 1, 9, 0, Math.PI / 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = ZYEL; ctx.beginPath(); ctx.arc(-h + 4, -h + 4, 2, 0, 7); ctx.fill();
      ctx.fillStyle = ZGREEN; ctx.beginPath(); ctx.arc(-h + 14, -h + 4, 1.5, 0, 7); ctx.arc(-h + 4, -h + 14, 1.5, 0, 7); ctx.fill();
      ctx.restore();
    }
    // road (drawn in the tile's base orientation; the whole tile is rotated)
    const m = t.base;
    ctx.lineCap = 'butt';
    for (const [w, col] of [[28, ROAD_EDGE], [22, ROAD]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      for (let d = 0; d < 4; d++) if (m & bit(d)) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(DC[d] * h, DR[d] * h); ctx.stroke(); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, 7); ctx.fill();
    }
    // cobble dots on the road
    ctx.fillStyle = 'rgba(122,74,34,0.35)';
    for (let d = 0; d < 4; d++) if (m & bit(d)) for (const k of [0.45, 0.8]) { ctx.beginPath(); ctx.arc(DC[d] * h * k + DR[d] * 4, DR[d] * h * k + DC[d] * 4, 2, 0, 7); ctx.fill(); }
    ctx.restore();
    // frame (not rotated)
    ctx.strokeStyle = t.locked ? '#e8262b' : '#1f5fa8'; ctx.lineWidth = t.locked ? 3 : 1.5;
    ctx.strokeRect(p.x - h + 1, p.y - h + 1, TS - 2, TS - 2);
    if (t.can) drawCan(p.x, p.y - 2, 0.85, time + r + c);
  }
  function drawGameScene() {
    // warm wall behind the grid
    ctx.fillStyle = '#f3e2c4'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ead3ab'; for (let y = 0; y < H; y += 24) ctx.fillRect(0, y, W, 1);
    const P = PUZZLES[pi];
    // Jedda's house wall + door at the top
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 58, W, GY - 58);
    ctx.fillStyle = '#d6338a'; for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(8 + i * 23, 60 + (i % 3) * 5, 6, 0, 7); ctx.fill(); }
    const door = cellCenter(-1, P.gc);
    ctx.fillStyle = state === 'win' ? '#3a2614' : BLUE;
    ctx.beginPath(); ctx.moveTo(door.x - 20, GY); ctx.lineTo(door.x - 20, GY - 30); ctx.arc(door.x, GY - 30, 20, Math.PI, 0); ctx.lineTo(door.x + 20, GY); ctx.fill();
    if (state !== 'win') { ctx.fillStyle = ZYEL; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(door.x - 7 + j * 14, GY - 30 + i * 14, 2, 0, 7); ctx.fill(); } }
    // start arch at the bottom
    const st = cellCenter(ROWS, P.sc);
    ctx.fillStyle = ROAD; ctx.fillRect(st.x - 11, GY + ROWS * TS, 22, H - (GY + ROWS * TS));
    // tiles
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 12 * shake / 0.35, (Math.random() - 0.5) * 12 * shake / 0.35);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(r, c, grid[r][c]);
    drawParticles();
    // Felfel
    if (!(state === 'win' && endTime > 0.8)) {
      const fp = felPos();
      const bob = state === 'walk' ? Math.abs(Math.sin(time * 12)) * 2 : 0;
      drawPepper(fp.x - 4, fp.y + 14 - bob, 0.42, fel.face);
    }
    ctx.restore();
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash * 0.6 + ')'; ctx.fillRect(0, 0, W, H); }
    drawGameHUD();
  }
  function drawGameHUD() {
    // back to map
    ctx.fillStyle = '#7a3a1a'; ctx.beginPath(); ctx.arc(30, 30, 20, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(34, 21); ctx.lineTo(25, 30); ctx.lineTo(34, 39); ctx.stroke();
    hitArea(6, 6, 48, 48, toMap);
    ctx.fillStyle = '#3a2614'; setText(20, true); ctx.fillText(T().puzzle + ' ' + (pi + 1) + ' / 3', W / 2, 37); ctx.direction = 'ltr';
    drawCan(W - 70, 30, 0.8);
    ctx.fillStyle = '#3a2614'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(canCount + '/3', W - 56, 37);
    if (state === 'ready') {
      ctx.fillStyle = 'rgba(58,38,20,0.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(40, 300, W - 80, 110, 20) : ctx.rect(40, 300, W - 80, 110); ctx.fill();
      ctx.fillStyle = '#fff'; setText(56, true); ctx.fillText(String(Math.ceil(countdown)), W / 2, 362);
      setText(17, false); ctx.fillText(T().tapHint, W / 2, 394); ctx.direction = 'ltr';
    } else if (state === 'walk' && countdown > -0.8) {
      countdown -= 1 / 60;
      ctx.fillStyle = '#e8262b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; setText(48, true);
      ctx.strokeText(T().go, W / 2, 370); ctx.fillText(T().go, W / 2, 370); ctx.direction = 'ltr';
    }
    if (state === 'over' && endTime > 0.5) endPanel(false);
    if (state === 'win' && endTime > 0.9) endPanel(true);
  }
  function endPanel(won) {
    ctx.fillStyle = won ? 'rgba(20,40,70,0.55)' : 'rgba(40,15,10,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; setText(40, true);
    ctx.fillText(won ? (pi === 2 ? T().levelDone : T().bravo) : T().gameOver, W / 2, 230);
    setText(18, false); ctx.fillText(won ? (pi === 2 ? T().levelDoneSub : '') : T().bump, W / 2, 262); ctx.direction = 'ltr';
    if (won) {
      for (let i = 0; i < 3; i++) {
        const appear = endTime - 1.1 - i * 0.3, on = i < earnedStars && appear > 0;
        const sc = on ? Math.min(1, appear * 5) : 1;
        ctx.save(); ctx.translate(W / 2 + (i - 1) * 56, 150 - (i === 1 ? 10 : 0)); ctx.scale(sc, sc);
        ctx.fillStyle = on ? '#ffd34d' : 'rgba(255,255,255,0.25)'; drawStar(0, 0, 24, 10);
        if (on) { ctx.strokeStyle = '#c98a00'; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.restore();
      }
      drawCan(W / 2 - 30, 300, 1.1);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(canCount + ' / 3', W / 2 - 10, 309);
    }
    const by = 350;
    if (won && pi < 2) button(T().next, by, () => startPuzzle(pi + 1), { w: 240, rtl: T().rtl });
    else button(won ? T().replay : T().restart, by, () => startPuzzle(pi), { w: 240, rtl: T().rtl });
    if (won && pi < 2) button(T().replay, by + 68, () => startPuzzle(pi), { w: 200, h: 46, color: '#c4561f', rtl: T().rtl, font: 20 });
    button(T().menu, by + (won && pi < 2 ? 126 : 70), toMap, { w: 160, h: 46, color: '#7a3a1a', rtl: T().rtl, font: 20 });
  }

  // ---------- menus ----------
  function drawMap() {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3a2614'; setText(32, true); ctx.fillText(T().levels, W / 2, 80); ctx.direction = 'ltr';
    drawCan(W / 2 - 34, 118, 1);
    ctx.fillStyle = '#3a2614'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(totalBestCans() + ' / 9', W / 2 - 16, 126);
    // level 1 card with 3 puzzles
    const x = 24, w = W - 48;
    ctx.fillStyle = '#e8262b'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, 150, w, 150, 18) : ctx.rect(x, 150, w, 150); ctx.fill();
    ctx.fillStyle = '#fff'; setText(20, true); ctx.fillText(T().level1, W / 2, 182, w - 20); ctx.direction = 'ltr';
    for (let i = 0; i < 3; i++) {
      const cx = W / 2 + (i - 1) * 96, cy = 232, open = i === 0 || pStars[i - 1] > 0;
      ctx.fillStyle = open ? '#fff' : 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill();
      ctx.fillStyle = open ? '#e8262b' : '#a33'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), cx, cy + 8);
      for (let s = 0; s < 3; s++) { ctx.fillStyle = s < pStars[i] ? '#ffd34d' : 'rgba(255,255,255,0.35)'; drawStar(cx + (s - 1) * 17, cy + 44, 8, 3.5); }
      if (open) hitArea(cx - 40, cy - 34, 80, 90, () => startPuzzle(i));
    }
    // level 2 card
    const open2 = totalBestCans() >= UNLOCK_L2;
    const y2 = 320;
    ctx.fillStyle = open2 ? '#1f6fb5' : '#8d8579'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y2, w, 104, 18) : ctx.rect(x, y2, w, 104); ctx.fill();
    ctx.fillStyle = '#fff'; setText(20, true); ctx.fillText(T().level2, W / 2, y2 + 34, w - 20); ctx.direction = 'ltr';
    if (open2) { setText(18, false); ctx.fillText(T().soon, W / 2, y2 + 74); ctx.direction = 'ltr'; }
    else {
      ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 70, y2 + 58, 22, 18);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2 - 59, y2 + 58, 7, Math.PI, 0); ctx.stroke();
      setText(18, false); ctx.fillText(T().unlockNeed, W / 2 - 4, y2 + 74); ctx.direction = 'ltr';
      drawCan(W / 2 + 52, y2 + 68, 0.75);
      ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(UNLOCK_L2), W / 2 + 64, y2 + 75);
    }
    button(T().back, 480, () => { screen = 'menu'; }, { color: '#7a3a1a', rtl: T().rtl, h: 50, w: 180 });
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    buttons = [];
    if (screen === 'game') drawGameScene();
    else {
      drawBackground();
      if (screen === 'menu') { drawPepper(100, GROUND_Y + Math.abs(Math.sin(time * 3)) * -3, 1); drawMenu(); }
      else if (screen === 'map') drawMap();
      else drawLang();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // test hook (used for automated checks only)
  window.__hrissa = {
    get screen() { return screen; }, get state() { return state; }, get fel() { return fel; }, get grid() { return grid; },
    get canCount() { return canCount; }, get stars() { return pStars; }, start: i => startPuzzle(i || 0),
    solve() { for (const row of grid) for (const t of row) t.rot = 0; },
    PUZZLES, maskOf, rotMask,
  };

})();
