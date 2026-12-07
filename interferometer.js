window.Game = window.Game || {};

window.Game.Interferometer = (() => {
  const Audio = window.Game.Audio;

  let active = false;
  let checkpointId = 0;
  let targetPhase = Math.PI; // radians
  let frequency = 0.045;
  let amplitude = 26;
  let splitterPos = 0.15; // 0..1 along winch tether
  let winchTension = 0;
  let snapCooldown = 0;
  let syncProgress = 0; // 0..100
  let cancelRatio = 0; // 0..1
  let waveTime = 0;
  let dragging = false;
  let onCompleteCb = null;

  // Panel geometry (inside 1024x620 canvas)
  const PANEL = { x: 152, y: 85, w: 720, h: 440 };
  const RAIL = { x1: 232, x2: 792, y: 395 };

  function getSplitterPhase() {
    // Maps 0..1 splitterPos to 0..2*PI
    return splitterPos * Math.PI * 2;
  }

  function computeInterference() {
    const phi1 = targetPhase;
    const phi2 = getSplitterPhase();
    // Resultant amplitude of two equal-amplitude sine waves: 2 * A * |cos((phi1 - phi2)/2)|
    const resultantRatio = Math.abs(Math.cos((phi1 - phi2) / 2));
    // Cancellation is 1 when resultantRatio is 0
    return Math.max(0, Math.min(1, 1 - resultantRatio));
  }

  return {
    isActive() {
      return active;
    },

    open(id, difficulty, onComplete) {
      active = true;
      checkpointId = id;
      onCompleteCb = onComplete;
      frequency = difficulty === 1 ? 0.042 : 0.055;
      amplitude = difficulty === 1 ? 24 : 28;
      // Pick a target phase that isn't already solved
      targetPhase = difficulty === 1 ? Math.PI * 1.35 : (id === 1 ? Math.PI * 0.65 : Math.PI * 1.6);
      splitterPos = 0.1;
      winchTension = 0;
      snapCooldown = 0;
      syncProgress = 0;
      cancelRatio = computeInterference();
    },

    close() {
      active = false;
      dragging = false;
    },

    shiftSplitter(delta) {
      if (!active || snapCooldown > 0) return;
      splitterPos = Math.max(0, Math.min(1, splitterPos + delta));
      winchTension = Math.min(1, winchTension + Math.abs(delta) * 1.35);
      Audio.winch();
      if (winchTension >= 1) {
        snapCooldown = 1.0;
        winchTension = 0;
        Audio.hit();
      }
    },

    handleMouseDown(mx, my) {
      if (!active) return false;
      if (Math.abs(my - RAIL.y) <= 32 && mx >= RAIL.x1 - 20 && mx <= RAIL.x2 + 20) {
        dragging = true;
        this.setSplitterFromX(mx);
        return true;
      }
      return false;
    },

    handleMouseMove(mx) {
      if (!active || !dragging) return;
      this.setSplitterFromX(mx);
    },

    handleMouseUp() {
      dragging = false;
    },

    setSplitterFromX(mx) {
      if (snapCooldown > 0) return;
      const next = Math.max(0, Math.min(1, (mx - RAIL.x1) / (RAIL.x2 - RAIL.x1)));
      const diff = Math.abs(next - splitterPos);
      splitterPos = next;
      winchTension = Math.min(1, winchTension + diff * 0.9);
      if (winchTension >= 1) {
        snapCooldown = 1.0;
        winchTension = 0;
        dragging = false;
        Audio.hit();
      }
    },

    update(dt) {
      if (!active) return;
      waveTime += dt;

      if (snapCooldown > 0) {
        snapCooldown = Math.max(0, snapCooldown - dt);
      }
      winchTension = Math.max(0, winchTension - dt * 0.45);

      cancelRatio = snapCooldown > 0 ? 0 : computeInterference();

      if (cancelRatio >= 0.88) {
        syncProgress = Math.min(100, syncProgress + dt * 78);
        if (syncProgress >= 100) {
          Audio.sync();
          active = false;
          dragging = false;
          if (onCompleteCb) onCompleteCb(checkpointId);
        }
      } else {
        syncProgress = Math.max(0, syncProgress - dt * 28);
      }
    },

    render(ctx) {
      if (!active) return;

      // Dim background
      ctx.fillStyle = 'rgba(5, 10, 20, 0.72)';
      ctx.fillRect(0, 0, 1024, 620);

      // Temple stone & brass frame
      ctx.fillStyle = '#11223b';
      ctx.strokeStyle = '#f6b93b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
      ctx.fill();
      ctx.stroke();

      // Header
      ctx.fillStyle = '#f6b93b';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`ANCIENT INTERFEROMETER CHECKPOINT #${checkpointId}`, 512, PANEL.y + 36);

      ctx.fillStyle = '#9ec5eb';
      ctx.font = '13px sans-serif';
      ctx.fillText('Shift the Harpoon Wave-Splitter (A/D or Drag) to cancel the temple ripple!', 512, PANEL.y + 58);

      // Wave display box
      const box = { x: PANEL.x + 36, y: PANEL.y + 78, w: PANEL.w - 72, h: 195 };
      ctx.fillStyle = '#081324';
      ctx.strokeStyle = cancelRatio >= 0.88 ? '#2ed573' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, 10);
      ctx.fill();
      ctx.stroke();

      // Draw 1) Incoming Ripple (red), 2) Splitter Counter-Wave (cyan), 3) Resultant Channel (gold/green)
      const midY = box.y + box.h / 2;
      const phi1 = targetPhase;
      const phi2 = getSplitterPhase();

      // Incoming
      ctx.strokeStyle = 'rgba(255, 107, 107, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= box.w - 20; x += 4) {
        const y = midY - 48 + Math.sin(x * frequency - waveTime * 5 + phi1) * (amplitude * 0.65);
        if (x === 0) ctx.moveTo(box.x + 10 + x, y);
        else ctx.lineTo(box.x + 10 + x, y);
      }
      ctx.stroke();

      // Counter-wave
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= box.w - 20; x += 4) {
        const y = midY + 48 + Math.sin(x * frequency - waveTime * 5 + phi2) * (amplitude * 0.65);
        if (x === 0) ctx.moveTo(box.x + 10 + x, y);
        else ctx.lineTo(box.x + 10 + x, y);
      }
      ctx.stroke();

      // Resultant interference in center channel
      ctx.strokeStyle = cancelRatio >= 0.88 ? '#2ed573' : '#f6b93b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= box.w - 20; x += 4) {
        const w1 = Math.sin(x * frequency - waveTime * 5 + phi1) * amplitude;
        const w2 = Math.sin(x * frequency - waveTime * 5 + phi2) * amplitude;
        const y = midY + (w1 + w2) * 0.5;
        if (x === 0) ctx.moveTo(box.x + 10 + x, y);
        else ctx.lineTo(box.x + 10 + x, y);
      }
      ctx.stroke();

      // Winch-Tether Rail
      ctx.strokeStyle = snapCooldown > 0 ? '#ff6b6b' : '#f6b93b';
      ctx.lineWidth = 5;
      if (snapCooldown > 0) ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(RAIL.x1, RAIL.y);
      ctx.lineTo(RAIL.x2, RAIL.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Movable Harpoon Splitter
      const sx = RAIL.x1 + splitterPos * (RAIL.x2 - RAIL.x1);
      ctx.fillStyle = snapCooldown > 0 ? '#ff6b6b' : '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, RAIL.y - 20);
      ctx.lineTo(sx + 18, RAIL.y);
      ctx.lineTo(sx, RAIL.y + 20);
      ctx.lineTo(sx - 18, RAIL.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Status metrics
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9ec5eb';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`CANCELLATION: ${Math.round(cancelRatio * 100)}%`, PANEL.x + 36, PANEL.y + 370);
      ctx.fillText(`WINCH TENSION: ${Math.round(winchTension * 100)}%`, PANEL.x + 270, PANEL.y + 370);
      ctx.fillStyle = cancelRatio >= 0.88 ? '#2ed573' : '#f6b93b';
      ctx.fillText(
        snapCooldown > 0 ? 'CABLE SNAPPED! RE-LATCHING...' : `SYNC PROGRESS: ${Math.round(syncProgress)}%`,
        PANEL.x + 500,
        PANEL.y + 370
      );

      // Sync progress bar
      ctx.fillStyle = '#1b2e4b';
      ctx.fillRect(PANEL.x + 36, PANEL.y + 408, PANEL.w - 72, 14);
      ctx.fillStyle = '#2ed573';
      ctx.fillRect(PANEL.x + 36, PANEL.y + 408, ((PANEL.w - 72) * syncProgress) / 100, 14);
    }
  };
})();
