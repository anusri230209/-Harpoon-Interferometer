(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // --- Game State ---
  let state = 'title'; // 'title' | 'playing' | 'level_clear' | 'victory' | 'gameover'
  let currentLevel = 1;
  let loseReason = '';
  let time = 0;
  let lastTime = 0;

  // Background atmosphere
  const clouds = Array.from({ length: 14 }, (_, i) => ({
    x: Math.random() * W,
    y: 40 + (i % 5) * 95 + Math.random() * 30,
    w: 110 + Math.random() * 140,
    h: 28 + Math.random() * 22,
    speed: 8 + Math.random() * 14,
    alpha: 0.08 + Math.random() * 0.12
  }));

  const whale = {
    x: -180,
    y: 190,
    speed: 14,
    bobPhase: 0
  };

  // Level entities
  let channels = [];
  let winches = [];
  let activeWinchIdx = 0;
  let tokens = [];
  let wind = {
    active: false,
    timer: 0,
    interval: 6.5,
    duration: 2.4,
    direction: 1, // 1 = right, -1 = left
    strength: 0
  };
  let dockStability = 0; // 0..100 to win
  let dockIntegrity = 100; // 0..100 health
  let particles = [];
  let windStreaks = [];
  let draggingWinch = null;

  // --- Level Definitions ---
  function loadLevel(lvl) {
    currentLevel = lvl;
    dockStability = 0;
    dockIntegrity = 100;
    loseReason = '';
    particles = [];
    windStreaks = [];
    activeWinchIdx = 0;

    if (lvl === 1) {
      // Guided starter stage: 1 channel, 1 winch-tether, calm wind
      channels = [
        {
          id: 0,
          label: 'MAIN CHANNEL',
          y: 265,
          xStart: 120,
          xEnd: 840,
          targetPhase: 2, // 0..3
          phaseShiftTimer: 999, // calm in level 1
          cancelled: false
        }
      ];
      winches = [
        {
          id: 0,
          label: 'WINCH-TETHER A',
          xStart: 240,
          xEnd: 720,
          y: 350,
          nodes: 4,
          pos: 0, // starts out of phase
          snapCooldown: 0,
          tension: 0
        }
      ];
      tokens = [];
      wind = { active: false, timer: 0, interval: 999, duration: 0, direction: 1, strength: 0 };
    } else {
      // Level 2: Dual-target split lanes + wind gusts + lightweight tokens + snapping cables
      channels = [
        {
          id: 0,
          label: 'UPPER LANE',
          y: 185,
          xStart: 120,
          xEnd: 840,
          targetPhase: 3,
          phaseShiftTimer: 9.5,
          cancelled: false
        },
        {
          id: 1,
          label: 'LOWER LANE',
          y: 325,
          xStart: 120,
          xEnd: 840,
          targetPhase: 1,
          phaseShiftTimer: 11.0,
          cancelled: false
        }
      ];
      winches = [
        {
          id: 0,
          label: 'WINCH-TETHER A',
          xStart: 230,
          xEnd: 730,
          y: 235,
          nodes: 4,
          pos: 0,
          snapCooldown: 0,
          tension: 0
        },
        {
          id: 1,
          label: 'WINCH-TETHER B',
          xStart: 230,
          xEnd: 730,
          y: 375,
          nodes: 4,
          pos: 2,
          snapCooldown: 0,
          tension: 0
        }
      ];
      // Unguarded ledges with lightweight tokens
      tokens = [
        {
          id: 0,
          ledgeX: 110,
          ledgeW: 150,
          ledgeY: 465,
          x: 185,
          vx: 0,
          r: 14,
          nudgeFlash: 0
        },
        {
          id: 1,
          ledgeX: 700,
          ledgeW: 150,
          ledgeY: 465,
          x: 775,
          vx: 0,
          r: 14,
          nudgeFlash: 0
        }
      ];
      wind = {
        active: false,
        timer: 2.5,
        interval: 6.0,
        duration: 2.6,
        direction: 1,
        strength: 0
      };
    }
  }

  // --- Helpers ---
  function getWinchNodeX(w, idx) {
    const step = (w.xEnd - w.xStart) / (w.nodes - 1);
    return w.xStart + step * idx;
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 80;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        color,
        r: 2 + Math.random() * 3
      });
    }
  }

  function shiftWinch(winchIdx, dir) {
    const w = winches[winchIdx];
    if (!w || w.snapCooldown > 0) return;

    const next = w.pos + dir;
    if (next < 0 || next >= w.nodes) {
      // Over-tensioning at the end of the rail can snap the cable in Level 2
      if (currentLevel === 2) {
        w.tension += 0.55;
        if (w.tension >= 1) {
          w.snapCooldown = 1.25;
          w.tension = 0;
          spawnParticles(getWinchNodeX(w, w.pos), w.y, '#ff6b6b', 14);
        }
      }
      return;
    }

    w.pos = next;
    w.tension = Math.min(1, w.tension + (currentLevel === 2 ? 0.28 : 0.1));
    spawnParticles(getWinchNodeX(w, w.pos), w.y, '#74b9ff', 6);
  }

  function nudgeTokens(targetToken = null) {
    if (tokens.length === 0) return;
    if (targetToken) {
      const center = targetToken.ledgeX + targetToken.ledgeW / 2;
      const dir = center > targetToken.x ? 1 : -1;
      targetToken.vx += dir * 95;
      targetToken.nudgeFlash = 0.35;
      spawnParticles(targetToken.x, targetToken.ledgeY - targetToken.r, '#f6b93b', 8);
      return;
    }
    // Nudge all tokens toward their ledge centers
    tokens.forEach((t) => {
      const center = t.ledgeX + t.ledgeW / 2;
      const dir = center > t.x ? 1 : -1;
      t.vx += dir * 85;
      t.nudgeFlash = 0.35;
      spawnParticles(t.x, t.ledgeY - t.r, '#f6b93b', 7);
    });
  }

  // --- Input ---
  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
      loadLevel(currentLevel);
      state = 'playing';
      return;
    }

    if (state === 'title') {
      if (e.key === ' ' || e.key === 'Enter') {
        loadLevel(1);
        state = 'playing';
      }
      return;
    }

    if (state === 'level_clear') {
      if (e.key === ' ' || e.key === 'Enter') {
        loadLevel(2);
        state = 'playing';
      }
      return;
    }

    if (state === 'victory' || state === 'gameover') {
      if (e.key === ' ' || e.key === 'Enter') {
        loadLevel(state === 'victory' ? 1 : currentLevel);
        state = 'playing';
      }
      return;
    }

    if (state !== 'playing') return;

    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      shiftWinch(activeWinchIdx, -1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      shiftWinch(activeWinchIdx, 1);
    } else if (e.key === 'Tab' || e.key === 'w' || e.key === 'W' || e.key === 's' || e.key === 'S' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (winches.length > 1) {
        activeWinchIdx = (activeWinchIdx + 1) % winches.length;
      }
    } else if (e.key === '1') {
      activeWinchIdx = 0;
    } else if (e.key === '2' && winches.length > 1) {
      activeWinchIdx = 1;
    } else if (e.key === ' ') {
      e.preventDefault();
      nudgeTokens();
    }
  });

  function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * W) / rect.width,
      y: ((e.clientY - rect.top) * H) / rect.height
    };
  }

  canvas.addEventListener('mousedown', (e) => {
    const pos = getMousePos(e);

    if (state === 'title') {
      loadLevel(1);
      state = 'playing';
      return;
    }
    if (state === 'level_clear') {
      loadLevel(2);
      state = 'playing';
      return;
    }
    if (state === 'victory' || state === 'gameover') {
      loadLevel(state === 'victory' ? 1 : currentLevel);
      state = 'playing';
      return;
    }
    if (state !== 'playing') return;

    // Check token click
    for (const t of tokens) {
      const dx = pos.x - t.x;
      const dy = pos.y - (t.ledgeY - t.r);
      if (Math.hypot(dx, dy) <= t.r + 16) {
        nudgeTokens(t);
        return;
      }
    }

    // Check winch click / drag
    for (let i = 0; i < winches.length; i++) {
      const w = winches[i];
      if (Math.abs(pos.y - w.y) <= 26 && pos.x >= w.xStart - 24 && pos.x <= w.xEnd + 24) {
        activeWinchIdx = i;
        draggingWinch = w;
        snapWinchToX(w, pos.x);
        return;
      }
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!draggingWinch || state !== 'playing') return;
    const pos = getMousePos(e);
    snapWinchToX(draggingWinch, pos.x);
  });

  window.addEventListener('mouseup', () => {
    draggingWinch = null;
  });

  function snapWinchToX(w, mx) {
    if (w.snapCooldown > 0) return;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < w.nodes; i++) {
      const nx = getWinchNodeX(w, i);
      const d = Math.abs(mx - nx);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx !== w.pos) {
      w.pos = bestIdx;
      spawnParticles(getWinchNodeX(w, w.pos), w.y, '#74b9ff', 5);
    }
  }

  // --- Update ---
  function update(dt) {
    time += dt;

    // Clouds & whale
    clouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x - c.w > W) c.x = -c.w;
    });
    whale.x += whale.speed * dt;
    whale.bobPhase += dt * 1.1;
    if (whale.x > W + 240) whale.x = -260;

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (state !== 'playing') return;

    // Update winches
    winches.forEach((w) => {
      if (w.snapCooldown > 0) {
        w.snapCooldown = Math.max(0, w.snapCooldown - dt);
      }
      w.tension = Math.max(0, w.tension - dt * 0.35);
    });

    // Update channels & check destructive interference
    let cancelledCount = 0;
    channels.forEach((ch, idx) => {
      const w = winches[idx];
      if (currentLevel === 2) {
        ch.phaseShiftTimer -= dt;
        if (ch.phaseShiftTimer <= 0) {
          ch.targetPhase = (ch.targetPhase + 1 + Math.floor(Math.random() * 2)) % 4;
          ch.phaseShiftTimer = 9.0 + Math.random() * 3.0;
          spawnParticles(ch.xStart + 30, ch.y, '#ff7675', 8);
        }
      }
      ch.cancelled = w && w.snapCooldown <= 0 && w.pos === ch.targetPhase;
      if (ch.cancelled) cancelledCount++;
    });

    // Stability & Integrity
    if (cancelledCount === channels.length) {
      dockStability += (currentLevel === 1 ? 26 : 18) * dt;
      dockIntegrity = Math.min(100, dockIntegrity + 3 * dt);
    } else {
      const uncancelled = channels.length - cancelledCount;
      dockIntegrity -= uncancelled * (currentLevel === 1 ? 2.8 : 5.2) * dt;
    }

    if (dockStability >= 100) {
      dockStability = 100;
      if (currentLevel === 1) {
        state = 'level_clear';
      } else {
        state = 'victory';
      }
      return;
    }

    if (dockIntegrity <= 0) {
      dockIntegrity = 0;
      loseReason = 'Destructive ripples overloaded the cloud dock!';
      state = 'gameover';
      return;
    }

    // Wind gusts & lightweight tokens (Level 2)
    if (currentLevel === 2) {
      wind.timer -= dt;
      if (!wind.active && wind.timer <= 0) {
        wind.active = true;
        wind.timer = wind.duration;
        wind.direction = Math.random() < 0.5 ? -1 : 1;
        wind.strength = 1;
      } else if (wind.active) {
        if (Math.random() < 0.45) {
          windStreaks.push({
            x: wind.direction > 0 ? -40 : W + 40,
            y: 120 + Math.random() * 380,
            len: 45 + Math.random() * 65,
            speed: (320 + Math.random() * 180) * wind.direction,
            alpha: 0.25 + Math.random() * 0.35
          });
        }
        if (wind.timer <= 0) {
          wind.active = false;
          wind.timer = wind.interval;
          wind.strength = 0;
        }
      }

      for (let i = windStreaks.length - 1; i >= 0; i--) {
        const s = windStreaks[i];
        s.x += s.speed * dt;
        if ((s.speed > 0 && s.x > W + 80) || (s.speed < 0 && s.x < -80)) {
          windStreaks.splice(i, 1);
        }
      }

      // Push tokens during wind gusts
      for (const t of tokens) {
        if (t.nudgeFlash > 0) t.nudgeFlash = Math.max(0, t.nudgeFlash - dt);
        if (wind.active) {
          t.vx += wind.direction * 68 * dt;
        }
        t.x += t.vx * dt;
        t.vx *= Math.pow(0.18, dt); // friction

        // Check if token fell off unguarded ledge
        if (t.x < t.ledgeX - 6 || t.x > t.ledgeX + t.ledgeW + 6) {
          loseReason = 'A lightweight token blew off an unguarded ledge!';
          state = 'gameover';
          return;
        }
      }
    }
  }

  // --- Render ---
  function drawSkyAndWhale() {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0f2444');
    grad.addColorStop(0.6, '#183a66');
    grad.addColorStop(1, '#0b182c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant sky-whale silhouette
    ctx.save();
    const wy = whale.y + Math.sin(whale.bobPhase) * 10;
    ctx.fillStyle = 'rgba(130, 185, 240, 0.11)';
    ctx.beginPath();
    ctx.ellipse(whale.x, wy, 125, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fluke
    ctx.beginPath();
    ctx.moveTo(whale.x - 115, wy);
    ctx.lineTo(whale.x - 165, wy - 28);
    ctx.lineTo(whale.x - 150, wy);
    ctx.lineTo(whale.x - 165, wy + 24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Drifting clouds
    clouds.forEach((c) => {
      ctx.fillStyle = `rgba(210, 232, 255, ${c.alpha})`;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, c.h / 2);
      ctx.fill();
    });
  }

  function drawChannel(ch) {
    // Narrow channel housing
    ctx.fillStyle = 'rgba(10, 20, 38, 0.78)';
    ctx.strokeStyle = ch.cancelled ? '#2ed573' : '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(ch.xStart, ch.y - 22, ch.xEnd - ch.xStart, 44, 10);
    ctx.fill();
    ctx.stroke();

    // Channel label
    ctx.fillStyle = '#9ec5eb';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(ch.label, ch.xStart + 10, ch.y - 28);

    // Incoming destructive ripple wave
    ctx.save();
    ctx.beginPath();
    const amp = ch.cancelled ? 3 : 12;
    const waveColor = ch.cancelled ? '#2ed573' : '#ff6b6b';
    ctx.strokeStyle = waveColor;
    ctx.lineWidth = ch.cancelled ? 2 : 3;
    const phaseOffset = (ch.targetPhase * Math.PI) / 2;
    for (let x = ch.xStart + 14; x <= ch.xEnd - 14; x += 4) {
      const y = ch.y + Math.sin((x - ch.xStart) * 0.045 - time * 5.5 + phaseOffset) * amp;
      if (x === ch.xStart + 14) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Status pill
    ctx.fillStyle = ch.cancelled ? '#2ed573' : '#ff6b6b';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ch.cancelled ? 'CANCELLED' : 'RIPPLE ACTIVE', ch.xEnd - 10, ch.y - 28);
    ctx.textAlign = 'left';
  }

  function drawWinch(w, isActive) {
    // Rail
    ctx.strokeStyle = w.snapCooldown > 0 ? '#ff6b6b' : isActive ? '#f6b93b' : '#577590';
    ctx.lineWidth = w.snapCooldown > 0 ? 2 : 4;
    if (w.snapCooldown > 0) ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(w.xStart, w.y);
    ctx.lineTo(w.xEnd, w.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Snap nodes
    for (let i = 0; i < w.nodes; i++) {
      const nx = getWinchNodeX(w, i);
      ctx.fillStyle = i === w.pos ? '#f6b93b' : '#1e3a5f';
      ctx.strokeStyle = '#9ec5eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, w.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Harpoon Wave-Splitter
    const sx = getWinchNodeX(w, w.pos);
    ctx.save();
    ctx.translate(sx, w.y);
    ctx.fillStyle = w.snapCooldown > 0 ? '#ff6b6b' : isActive ? '#70a1ff' : '#4a69bd';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Label
    ctx.fillStyle = isActive ? '#f6b93b' : '#7f9eb8';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(
      w.snapCooldown > 0 ? `${w.label} [CABLE SNAPPED!]` : `${w.label}${isActive ? ' (ACTIVE)' : ''}`,
      w.xStart,
      w.y + 28
    );
  }

  function drawTokensAndLedges() {
    tokens.forEach((t) => {
      // Unguarded ledge
      ctx.fillStyle = '#3d2c2e';
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(t.ledgeX, t.ledgeY, t.ledgeW, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Danger edges
      ctx.fillStyle = 'rgba(255, 107, 107, 0.35)';
      ctx.fillRect(t.ledgeX, t.ledgeY, 14, 16);
      ctx.fillRect(t.ledgeX + t.ledgeW - 14, t.ledgeY, 14, 16);

      // Lightweight token
      ctx.save();
      ctx.fillStyle = t.nudgeFlash > 0 ? '#2ed573' : '#f6b93b';
      ctx.strokeStyle = '#fff3cd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(t.x, t.ledgeY - t.r, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#101820';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('T', t.x, t.ledgeY - t.r + 3.5);
      ctx.restore();
    });

    if (tokens.length > 0) {
      ctx.fillStyle = '#9ec5eb';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click tokens or press SPACE to nudge them away from unguarded ledges!', W / 2, 515);
      ctx.textAlign = 'left';
    }
  }

  function drawHUD() {
    // Top HUD bar
    ctx.fillStyle = 'rgba(8, 16, 30, 0.78)';
    ctx.fillRect(0, 0, W, 56);

    ctx.fillStyle = '#f0f6ff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`LEVEL ${currentLevel} / 2`, 20, 24);
    ctx.fillStyle = '#9ec5eb';
    ctx.font = '12px sans-serif';
    ctx.fillText(
      currentLevel === 1 ? 'Guided Dock: Cancel the channel ripple' : 'Split Lanes: Cancel both channels & guard tokens',
      20,
      43
    );

    // Stability bar (Win progress)
    ctx.fillStyle = '#9ec5eb';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`INTERFEROMETER SYNC: ${Math.floor(dockStability)}%`, 360, 20);
    ctx.fillStyle = '#1b2e4b';
    ctx.fillRect(360, 26, 220, 14);
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(360, 26, (220 * dockStability) / 100, 14);

    // Integrity bar (Health)
    ctx.fillStyle = '#9ec5eb';
    ctx.fillText(`DOCK INTEGRITY: ${Math.floor(dockIntegrity)}%`, 615, 20);
    ctx.fillStyle = '#1b2e4b';
    ctx.fillRect(615, 26, 180, 14);
    ctx.fillStyle = dockIntegrity > 35 ? '#70a1ff' : '#ff6b6b';
    ctx.fillRect(615, 26, (180 * dockIntegrity) / 100, 14);

    // Wind indicator in Level 2
    if (currentLevel === 2) {
      ctx.fillStyle = wind.active ? '#ff9f43' : '#7f9eb8';
      ctx.font = 'bold 12px sans-serif';
      const windTxt = wind.active
        ? `WIND GUST ${wind.direction > 0 ? '>>>' : '<<<'}`
        : `WIND IN ${Math.ceil(wind.timer)}s`;
      ctx.fillText(windTxt, 825, 34);
    }
  }

  function drawOverlay(title, subtitle, actionText, accent = '#f6b93b') {
    ctx.fillStyle = 'rgba(5, 10, 20, 0.78)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0f223d';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 260, H / 2 - 115, 520, 230, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(title, W / 2, H / 2 - 48);

    ctx.fillStyle = '#d8e8ff';
    ctx.font = '15px sans-serif';
    ctx.fillText(subtitle, W / 2, H / 2 - 6);

    ctx.fillStyle = '#9ec5eb';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(actionText, W / 2, H / 2 + 64);
    ctx.textAlign = 'left';
  }

  function render() {
    drawSkyAndWhale();

    // Wind streaks
    windStreaks.forEach((s) => {
      ctx.strokeStyle = `rgba(255, 210, 140, ${s.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.len, s.y);
      ctx.stroke();
    });

    if (state === 'playing' || state === 'level_clear' || state === 'victory' || state === 'gameover') {
      channels.forEach(drawChannel);
      winches.forEach((w, i) => drawWinch(w, i === activeWinchIdx));
      drawTokensAndLedges();
      drawHUD();
    }

    // Particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (state === 'title') {
      drawOverlay(
        'HARPOON INTERFEROMETER',
        'Shift wave-splitters along winch-tethers to cancel destructive ripples.',
        'Click or press SPACE / ENTER to launch Level 1',
        '#f6b93b'
      );
    } else if (state === 'level_clear') {
      drawOverlay(
        'LEVEL 1 COMPLETE!',
        'Cloud dock stabilized. Prepare for split lanes & wind gusts.',
        'Click or press SPACE / ENTER for Level 2',
        '#2ed573'
      );
    } else if (state === 'victory') {
      drawOverlay(
        'SKY-WHALE DOCKS STABILIZED!',
        'You mastered the Harpoon Interferometer across both stages.',
        'Click or press SPACE / ENTER to play again',
        '#2ed573'
      );
    } else if (state === 'gameover') {
      drawOverlay(
        'DOCK FAILURE',
        loseReason || 'The interferometer lost synchronization.',
        'Press R or Click to retry this level',
        '#ff6b6b'
      );
    }
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
