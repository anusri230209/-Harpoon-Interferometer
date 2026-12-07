window.GFX = (() => {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CFG = {
    quality: 'high', // 'low' | 'medium' | 'high'
    effects: {
      particles: true,
      glow: true,
      parallax: true,
      vignette: true,
      shake: !reducedMotion,
      grain: false
    },
    colors: {
      cyan: '#38bdf8',
      gold: '#f6b93b',
      vignette: 'rgba(4, 8, 18, 0.55)'
    },
    maxParticles: 90,
    gravity: 140,
    drag: 0.96
  };

  let width = 1024;
  let height = 620;
  const particles = [];

  function init(w, h) {
    width = w || 1024;
    height = h || 620;
  }

  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function burst(x, y, color = CFG.colors.gold, count = 12) {
    if (!CFG.effects.particles) return;
    const mult = CFG.quality === 'low' ? 0.4 : CFG.quality === 'medium' ? 0.7 : 1;
    const n = Math.max(1, Math.round(count * mult));
    for (let i = 0; i < n; i++) {
      if (particles.length >= CFG.maxParticles) particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 115;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        life: 0.5,
        maxLife: 0.5,
        r: 2.5 + Math.random() * 2.5,
        color
      });
    }
  }

  function dust(x, y, count = 6) {
    burst(x, y, '#cbd5e1', count);
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= CFG.drag;
      p.vy = p.vy * CFG.drag + CFG.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles(ctx) {
    if (!CFG.effects.particles) return;
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawForeground(ctx) {
    if (!CFG.effects.vignette) return;
    const g = ctx.createRadialGradient(width / 2, height / 2, height * 0.35, width / 2, height / 2, width * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, CFG.colors.vignette);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  return {
    CFG,
    reducedMotion,
    init,
    easeInOutSine,
    easeOutBack,
    burst,
    dust,
    update,
    drawParticles,
    drawForeground
  };
})();
