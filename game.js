// Hrissa - M0 skeleton: portrait screen, ground, Felfel, tap to jump.
(() => {
  const W = 360, H = 640;            // logical portrait size (9:16)
  const GROUND_Y = 520;              // top of the ground
  const GRAVITY = 2200;              // px/s^2
  const JUMP_SPEED = -820;           // px/s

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

  const felfel = { x: 110, y: GROUND_Y, vy: 0, onGround: true, squash: 0 };

  function jump() {
    if (!felfel.onGround) return;    // no double jump yet (M1)
    felfel.vy = JUMP_SPEED;
    felfel.onGround = false;
    felfel.squash = -0.15;           // stretch on take-off
  }
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  window.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'ArrowUp') jump(); });

  function update(dt) {
    if (!felfel.onGround) {
      felfel.vy += GRAVITY * dt;
      felfel.y += felfel.vy * dt;
      if (felfel.y >= GROUND_Y) {
        felfel.y = GROUND_Y; felfel.vy = 0; felfel.onGround = true;
        felfel.squash = 0.22;        // squash on landing
      }
    }
    felfel.squash *= Math.pow(0.0005, dt); // ease back to normal shape
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#ffe3b8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, GROUND_Y);
    // sun
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(290, 90, 34, 0, Math.PI * 2); ctx.fill();
    // ground
    ctx.fillStyle = '#c97b3d'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = '#7fbf4d'; ctx.fillRect(0, GROUND_Y, W, 12);
  }

  function drawFelfel() {
    const { x, y } = felfel;
    const sx = 1 + felfel.squash, sy = 1 - felfel.squash;
    // shadow
    const h = Math.max(0, GROUND_Y - y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, GROUND_Y + 4, 26 * Math.max(0.4, 1 - h / 300), 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, y); ctx.scale(sx, sy);
    // body: chili shape, pointing down-left a bit
    ctx.fillStyle = '#e8262b';
    ctx.beginPath();
    ctx.moveTo(-20, -62);
    ctx.bezierCurveTo(18, -70, 30, -40, 20, -16);
    ctx.bezierCurveTo(12, 2, -4, 4, -18, 0);
    ctx.bezierCurveTo(-8, -10, -34, -40, -20, -62);
    ctx.fill();
    // shine
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-8, -48, 5, 10, -0.4, 0, Math.PI * 2); ctx.fill();
    // stem
    ctx.fillStyle = '#3e9b3a';
    ctx.beginPath(); ctx.ellipse(-4, -66, 14, 6, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3e9b3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, -70); ctx.quadraticCurveTo(2, -84, 12, -86); ctx.stroke();
    // eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(2, -42, 6, 0, Math.PI * 2); ctx.arc(15, -40, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(4, -41, 3, 0, Math.PI * 2); ctx.arc(16, -39, 2.5, 0, Math.PI * 2); ctx.fill();
    // smile
    ctx.strokeStyle = '#7a0f12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(9, -30, 6, 0.2, Math.PI - 0.4); ctx.stroke();
    ctx.restore();
  }

  function drawHint() {
    ctx.fillStyle = 'rgba(60,30,20,0.75)';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tap to jump!', W / 2, 600);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    drawBackground(); drawFelfel(); drawHint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
