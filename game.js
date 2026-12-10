// Hrissa - M1 core run: auto-run, double jump, slide, Mama's slipper, game over, restart.
(() => {
  const W = 360, H = 640;            // logical portrait size (9:16)
  const GROUND_Y = 520;              // top of the ground
  const GRAVITY = 2200;              // px/s^2
  const JUMP_SPEED = -820;           // first jump
  const DJUMP_SPEED = -700;          // double jump
  const RUN_SPEED = 300;             // world scroll speed, px/s (constant until M2)
  const SLIDE_TIME = 0.6;            // seconds
  const SWIPE_MIN = 28;              // px (screen) downward to count as a swipe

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

  // ---------- state ----------
  let state, felfel, slippers, spawnIn, worldX, overTime, runTime;
  function reset() {
    state = 'play';
    felfel = { x: 100, y: GROUND_Y, vy: 0, onGround: true, jumps: 0, slide: 0, squash: 0, fastDrop: false };
    slippers = [];
    spawnIn = 1.2;
    worldX = 0;
    runTime = 0;
    overTime = 0;
  }
  reset();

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
    if (state === 'over') { if (overTime > 0.4) reset(); return; }
    touch = { id: e.pointerId, y: e.clientY, swiped: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!touch || touch.id !== e.pointerId || touch.swiped) return;
    if (e.clientY - touch.y > SWIPE_MIN) { touch.swiped = true; slide(); }
  });
  const endTouch = e => {
    if (!touch || touch.id !== e.pointerId) return;
    if (!touch.swiped) jump();
    touch = null;
  };
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', () => { touch = null; });
  window.addEventListener('keydown', e => {
    if (state === 'over' && (e.code === 'Space' || e.code === 'Enter')) { if (overTime > 0.4) reset(); return; }
    if (e.code === 'Space' || e.code === 'ArrowUp') jump();
    if (e.code === 'ArrowDown') slide();
  });

  // ---------- slippers ----------
  // low: on the ground, jump over it. high: at head height, slide under it.
  function spawnSlipper() {
    const high = runTime > 3 && Math.random() < 0.45;
    slippers.push({
      x: W + 40,
      baseY: high ? GROUND_Y - 62 : GROUND_Y - 12,
      high, t: 0, spin: Math.random() * Math.PI * 2,
    });
  }
  function slipperY(s) { return s.baseY + Math.sin(s.t * 6) * (s.high ? 4 : 2); }

  // ---------- hitboxes ----------
  function felfelBox() {
    const f = felfel;
    if (f.slide > 0) return { x: f.x - 22, y: f.y - 30, w: 46, h: 30 };
    return { x: f.x - 16, y: f.y - 70, w: 34, h: 68 };
  }
  function slipperBox(s) {
    const y = slipperY(s);
    return { x: s.x - 20, y: y - 8, w: 40, h: 16 };
  }
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ---------- update ----------
  function update(dt) {
    if (state === 'over') { overTime += dt; return; }
    runTime += dt;
    worldX += RUN_SPEED * dt;

    const f = felfel;
    if (!f.onGround) {
      f.vy += GRAVITY * (f.fastDrop ? 2 : 1) * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y; f.vy = 0; f.onGround = true; f.jumps = 0; f.squash = 0.22;
        if (f.fastDrop) { f.slide = SLIDE_TIME; f.fastDrop = false; }
      }
    }
    if (f.slide > 0) f.slide = Math.max(0, f.slide - dt);
    f.squash *= Math.pow(0.0005, dt);

    spawnIn -= dt;
    if (spawnIn <= 0) { spawnSlipper(); spawnIn = 1.1 + Math.random() * 0.9; }
    for (const s of slippers) { s.x -= (RUN_SPEED + 120) * dt; s.t += dt; s.spin += dt * 10; }
    slippers = slippers.filter(s => s.x > -60);

    const fb = felfelBox();
    for (const s of slippers) {
      if (hit(fb, slipperBox(s))) { state = 'over'; overTime = 0; touch = null; break; }
    }
  }

  // ---------- drawing ----------
  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#ffe3b8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, GROUND_Y);
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(290, 90, 34, 0, Math.PI * 2); ctx.fill();

    // clouds (slow parallax)
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 170 - worldX * 0.1) % 510 + 510) % 510 - 60;
      const cy = 150 + i * 55;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.arc(cx + 20, cy - 8, 22, 0, Math.PI * 2); ctx.arc(cx + 42, cy, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // far hills (medium parallax)
    ctx.fillStyle = '#e9c48e';
    for (let i = 0; i < 4; i++) {
      const hx = ((i * 140 - worldX * 0.3) % 560 + 560) % 560 - 100;
      ctx.beginPath(); ctx.ellipse(hx, GROUND_Y, 90, 55, 0, Math.PI, 0); ctx.fill();
    }
    // ground
    ctx.fillStyle = '#c97b3d'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = '#7fbf4d'; ctx.fillRect(0, GROUND_Y, W, 12);
    // ground dashes (full speed)
    ctx.fillStyle = '#b66a30';
    for (let i = 0; i < 6; i++) {
      const gx = ((i * 80 - worldX) % 480 + 480) % 480 - 40;
      ctx.fillRect(gx, GROUND_Y + 30, 30, 5);
      ctx.fillRect(gx + 40, GROUND_Y + 62, 20, 5);
    }
  }

  function drawFelfel() {
    const f = felfel, { x, y } = f;
    let sx = 1 + f.squash, sy = 1 - f.squash, rot = 0;
    const running = f.onGround && f.slide === 0 && state === 'play';
    const bob = running ? Math.abs(Math.sin(runTime * 14)) * 4 : 0;
    if (f.slide > 0) { sx = 1.25; sy = 0.42; rot = -0.25; }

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
      // dizzy X eyes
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
      ctx.beginPath(); ctx.arc(9, -30, 6, 0.2, Math.PI - 0.4); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlipper(s) {
    const y = slipperY(s);
    ctx.save();
    ctx.translate(s.x, y);
    ctx.rotate(Math.sin(s.spin) * 0.35);
    // sole
    ctx.fillStyle = '#2f6fd6';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
    // strap
    ctx.fillStyle = '#f2c230';
    ctx.beginPath(); ctx.ellipse(-6, -4, 10, 6, 0, Math.PI, 0); ctx.fill();
    // motion lines
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(26, -4); ctx.lineTo(38, -4); ctx.moveTo(26, 4); ctx.lineTo(34, 4); ctx.stroke();
    ctx.restore();
  }

  function drawHint() {
    if (runTime > 6) return;
    ctx.fillStyle = 'rgba(60,30,20,0.8)';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tap = jump  ·  Tap twice = double jump', W / 2, 585);
    ctx.fillText('Swipe down = slide', W / 2, 610);
  }

  function drawGameOver() {
    ctx.fillStyle = 'rgba(40,15,10,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('Game over', W / 2, 230);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText("Mama's slipper got you!", W / 2, 262);
    // restart button
    ctx.fillStyle = '#e8262b';
    const bx = W / 2 - 90, by = 300, bw = 180, bh = 56;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 28) : ctx.rect(bx, by, bw, bh); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Restart', W / 2, by + 36);
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    drawBackground();
    for (const s of slippers) drawSlipper(s);
    drawFelfel();
    if (state === 'play') drawHint(); else drawGameOver();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // test hook (used for automated checks only)
  window.__hrissa = { get state() { return state; }, get felfel() { return felfel; }, get slippers() { return slippers; } };
})();
