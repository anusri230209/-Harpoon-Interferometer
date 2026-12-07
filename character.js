window.Game = window.Game || {};

window.Game.Character = (() => {
  const Cam = window.Game.Camera;
  const Audio = window.Game.Audio;

  const PLAYER_Z = 105;
  const GRAVITY = -1650;
  const JUMP_VEL = 640;

  let targetLane = 0; // -1, 0, 1
  let worldX = 0;
  let y = 0;
  let vy = 0;
  let isGrounded = true;
  let slideTimer = 0;
  let landingTimer = 0;
  let runCycle = 0;
  let animState = 'idle'; // 'idle' | 'running' | 'jumping' | 'sliding' | 'landing' | 'falling'
  let dustParticles = [];

  function spawnDust(count = 2, burst = false) {
    const p = Cam.project(worldX, y, PLAYER_Z);
    for (let i = 0; i < count; i++) {
      dustParticles.push({
        x: p.x + (Math.random() - 0.5) * 24,
        y: p.y - 4 + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * (burst ? 110 : 35),
        vy: burst ? -20 - Math.random() * 50 : -15 - Math.random() * 25,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        r: burst ? 4 + Math.random() * 4 : 3 + Math.random() * 3
      });
    }
  }

  return {
    PLAYER_Z,

    reset() {
      targetLane = 0;
      worldX = 0;
      y = 0;
      vy = 0;
      isGrounded = true;
      slideTimer = 0;
      landingTimer = 0;
      runCycle = 0;
      animState = 'idle';
      dustParticles = [];
    },

    moveLane(dir) {
      if (animState === 'falling') return;
      const next = Math.max(-1, Math.min(1, targetLane + dir));
      if (next !== targetLane) {
        targetLane = next;
      }
    },

    jump() {
      if (animState === 'falling') return;
      if (isGrounded) {
        vy = JUMP_VEL;
        isGrounded = false;
        slideTimer = 0;
        animState = 'jumping';
        Audio.jump();
        spawnDust(6, true);
      }
    },

    slide() {
      if (animState === 'falling') return;
      if (isGrounded && slideTimer <= 0) {
        slideTimer = 0.62;
        animState = 'sliding';
        Audio.slide();
      } else if (!isGrounded) {
        // Fast-fall into slide
        vy = Math.min(vy, -520);
        slideTimer = 0.55;
      }
    },

    triggerFall() {
      animState = 'falling';
      isGrounded = false;
      vy = -120;
    },

    getState() {
      return {
        lane: targetLane,
        worldX,
        y,
        isGrounded,
        isSliding: slideTimer > 0,
        isFalling: animState === 'falling',
        animState
      };
    },

    update(dt, isRunning, windPushX = 0) {
      // Smooth lane interpolation
      const goalX = targetLane * Cam.LANE_WIDTH;
      worldX += (goalX - worldX) * Math.min(1, dt * 13);
      if (windPushX !== 0 && isRunning && animState !== 'falling') {
        worldX += windPushX * dt;
      }
      Cam.setTargetX(worldX, dt);

      // Update dust
      for (let i = dustParticles.length - 1; i >= 0; i--) {
        const d = dustParticles[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) dustParticles.splice(i, 1);
      }

      if (animState === 'falling') {
        vy += GRAVITY * dt;
        y += vy * dt;
        return;
      }

      if (!isGrounded) {
        vy += GRAVITY * dt;
        y += vy * dt;
        if (y <= 0) {
          y = 0;
          vy = 0;
          isGrounded = true;
          landingTimer = 0.14;
          spawnDust(7, true);
        }
      }

      if (slideTimer > 0) {
        slideTimer -= dt;
        if (slideTimer <= 0) slideTimer = 0;
      }
      if (landingTimer > 0) {
        landingTimer -= dt;
      }

      if (!isRunning) {
        animState = 'idle';
        runCycle += dt * 2.5;
      } else if (!isGrounded) {
        animState = 'jumping';
      } else if (slideTimer > 0) {
        animState = 'sliding';
        if (Math.random() < 0.45) spawnDust(1, false);
      } else if (landingTimer > 0) {
        animState = 'landing';
      } else {
        animState = 'running';
        runCycle += dt * 13;
        if (Math.random() < 0.3) spawnDust(1, false);
      }
    },

    render(ctx) {
      // Dust particles
      dustParticles.forEach((d) => {
        ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.55;
        ctx.fillStyle = '#d6e6f5';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      const proj = Cam.project(worldX, y, PLAYER_Z);
      const groundProj = Cam.project(worldX, 0, PLAYER_Z);
      const s = proj.scale;

      // Ground shadow
      if (animState !== 'falling') {
        const shadowScale = Math.max(0.35, 1 - y / 220);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.beginPath();
        ctx.ellipse(groundProj.x, groundProj.y, 26 * s * shadowScale, 9 * s * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.scale(s, s);

      const isSliding = animState === 'sliding';
      const bob = animState === 'running' ? Math.abs(Math.sin(runCycle)) * 5 : animState === 'idle' ? Math.sin(runCycle) * 2 : 0;
      const legSwing = animState === 'running' ? Math.sin(runCycle) * 14 : animState === 'jumping' ? 10 : 0;
      const armSwing = -legSwing * 0.85;

      if (isSliding) {
        ctx.translate(0, 18);
        ctx.rotate(-0.45);
      } else if (animState === 'landing') {
        ctx.scale(1.08, 0.88);
      }

      // Boots & Legs
      ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      // Left leg
      ctx.strokeStyle = '#3b2818';
      ctx.beginPath();
      ctx.moveTo(-8, -32 - bob);
      ctx.lineTo(-10 - legSwing * 0.4, -6 + Math.max(0, legSwing * 0.3));
      ctx.stroke();
      // Right leg
      ctx.strokeStyle = '#4a321f';
      ctx.beginPath();
      ctx.moveTo(8, -32 - bob);
      ctx.lineTo(10 + legSwing * 0.4, -6 + Math.max(0, -legSwing * 0.3));
      ctx.stroke();

      // Backpack (behind torso)
      ctx.fillStyle = '#6b4423';
      ctx.strokeStyle = '#3d2511';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -68 - bob, 32, 28, 6);
      ctx.fill();
      ctx.stroke();

      // Torso (Brown leather explorer jacket)
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#4a2e12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -66 - bob, 28, 36, 7);
      ctx.fill();
      ctx.stroke();

      // Explorer belt & brass buckle
      ctx.fillStyle = '#2d1c0d';
      ctx.fillRect(-14, -38 - bob, 28, 6);
      ctx.fillStyle = '#f6b93b';
      ctx.fillRect(-5, -38 - bob, 10, 6);

      // Arms
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#754922';
      ctx.beginPath();
      ctx.moveTo(-15, -60 - bob);
      ctx.lineTo(-22, -40 - bob + armSwing * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, -60 - bob);
      ctx.lineTo(22, -40 - bob - armSwing * 0.5);
      ctx.stroke();

      // Scarf (flowing)
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -68 - bob);
      ctx.quadraticCurveTo(14, -64 - bob + Math.sin(runCycle) * 4, 22, -54 - bob);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(0, -80 - bob, 12, 0, Math.PI * 2);
      ctx.fill();

      // Explorer hat
      ctx.fillStyle = '#5c3a1b';
      ctx.beginPath();
      ctx.ellipse(0, -88 - bob, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-11, -99 - bob, 22, 12, 5);
      ctx.fill();

      ctx.restore();
    }
  };
})();
