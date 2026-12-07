window.G1456 = window.G1456 || {};

window.G1456.SpriteGenerator = {
  generateAll(scene) {
    if (!scene.textures.exists('adventurer')) {
      this.createAdventurerSheet(scene);
    }
    if (!scene.textures.exists('stone_tile')) {
      this.createStoneTile(scene);
    }
    if (!scene.textures.exists('dust_dot')) {
      this.createDustTexture(scene);
    }
    if (!scene.textures.exists('obs_barrier')) {
      this.createObstacleAndCollectibleTextures(scene);
    }
    if (!scene.textures.exists('sky_whale')) {
      this.createEnvironmentArt(scene);
    }
    if (!scene.textures.exists('moon_tex')) {
      this.createSecondPassArt(scene);
    }
  },

  createDustTexture(scene) {
    const c = scene.textures.createCanvas('dust_dot', 16, 16);
    const ctx = c.getContext();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.beginPath();
    ctx.arc(8, 8, 6, 0, Math.PI * 2);
    ctx.fill();
    c.refresh();
  },

  createStoneTile(scene) {
    const c = scene.textures.createCanvas('stone_tile', 128, 48);
    const ctx = c.getContext();

    // Per-brick color variation
    const shades = ['#334155', '#3b495e', '#2d3a4b', '#415066'];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.fillStyle = shades[(row * 2 + col) % shades.length];
        ctx.fillRect(col * 64, 8 + row * 18, 63, 17);
      }
    }

    // Weathered beveled stone top + muted teal/aged-gold carved trim
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 128, 4);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 4, 128, 2);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 6, 128, 2);

    // Subtle cracks & moss
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 10); ctx.lineTo(28, 20); ctx.lineTo(24, 26);
    ctx.moveTo(92, 26); ctx.lineTo(98, 36);
    ctx.stroke();

    ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
    ctx.fillRect(6, 7, 18, 4);
    ctx.fillRect(78, 7, 14, 3);

    // Shadowed fading underside
    const under = ctx.createLinearGradient(0, 32, 0, 48);
    under.addColorStop(0, 'rgba(7, 13, 26, 0)');
    under.addColorStop(1, 'rgba(7, 13, 26, 0.85)');
    ctx.fillStyle = under;
    ctx.fillRect(0, 32, 128, 16);
    c.refresh();
  },

  createAdventurerSheet(scene) {
    if (scene.textures.exists('evelyn_raw_img')) {
      const srcImg = scene.textures.get('evelyn_raw_img').getSourceImage();
      const fw = 150;
      const fh = 230;
      const centers = [125, 285, 440, 590, 745, 900];
      const rows = [
        { y: 110, h: 230 }, // Idle 0..5
        { y: 420, h: 210 }, // Run  6..11
        { y: 690, h: 230 }  // Jump 12..17
      ];
      const totalFrames = 18;
      const canvasTex = scene.textures.createCanvas('adventurer_evelyn', fw * totalFrames, fh);
      const ctx = canvasTex.getContext();

      let fIdx = 0;
      rows.forEach((row) => {
        centers.forEach((cx) => {
          const sx = cx - 75;
          const oc = document.createElement('canvas');
          oc.width = fw;
          oc.height = fh;
          const octx = oc.getContext('2d');
          octx.drawImage(srcImg, sx, row.y, fw, row.h, 0, fh - row.h, fw, row.h);

          // Flood-fill parchment removal from all 4 edges with Euclidean color distance
          const id = octx.getImageData(0, 0, fw, fh);
          const d = id.data;
          const bgR = d[(10 * fw + 10) * 4];
          const bgG = d[(10 * fw + 10) * 4 + 1];
          const bgB = d[(10 * fw + 10) * 4 + 2];
          const visited = new Uint8Array(fw * fh);
          const stack = [];
          for (let x = 0; x < fw; x++) {
            stack.push(x, (fh - 1) * fw + x);
          }
          for (let y = 0; y < fh; y++) {
            stack.push(y * fw, y * fw + (fw - 1));
          }
          while (stack.length > 0) {
            const idx = stack.pop();
            if (idx < 0 || idx >= fw * fh || visited[idx]) continue;
            visited[idx] = 1;
            const p = idx * 4;
            const dist = Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB);
            const isParchment = dist < 68 || (d[p] > 185 && d[p + 1] > 165 && d[p + 2] > 125 && d[p] - d[p + 2] < 60);
            if (isParchment) {
              d[p + 3] = 0;
              const x = idx % fw, y = (idx / fw) | 0;
              if (x > 0) stack.push(idx - 1);
              if (x < fw - 1) stack.push(idx + 1);
              if (y > 0) stack.push(idx - fw);
              if (y < fh - 1) stack.push(idx + fw);
            }
          }
          octx.putImageData(id, 0, 0);
          ctx.drawImage(oc, fIdx * fw, 0);
          fIdx++;
        });
      });

      canvasTex.refresh();
      scene.textures.addSpriteSheet('adventurer', canvasTex.getSourceImage(), {
        frameWidth: fw,
        frameHeight: fh
      });
      return;
    }

    // Fallback procedural sheet if evelyn_sheet.jpg is missing
    // 14 frames of 64x64
    // 0-1: Idle | 2-5: Run | 6-7: Jump | 8: Fall | 9: Land | 10-11: Slide | 12-13: Hit
    const fw = 64;
    const fh = 64;
    const frames = 14;
    const canvasTex = scene.textures.createCanvas('adventurer_raw', fw * frames, fh);
    const ctx = canvasTex.getContext();

    const drawChar = (idx, opts) => {
      const cx = idx * fw + 32;
      const cy = 58;
      ctx.save();
      ctx.translate(cx, cy);

      if (opts.slide) {
        ctx.translate(0, -10);
        ctx.rotate(-0.65);
      } else if (opts.hit) {
        ctx.rotate(-0.22);
      }

      const bob = opts.bob || 0;
      const legA = opts.legA || 0;
      const legB = opts.legB || 0;
      const armA = opts.armA || 0;

      // Backpack
      ctx.fillStyle = '#5c3a1b';
      ctx.strokeStyle = '#2d1c0d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -38 - bob, 12, 18, 3);
      ctx.fill();
      ctx.stroke();

      // Legs & Boots
      ctx.lineCap = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#3b2818';
      ctx.beginPath();
      ctx.moveTo(-4, -18 - bob);
      ctx.lineTo(-4 + legA, -3);
      ctx.stroke();

      ctx.strokeStyle = '#4a321f';
      ctx.beginPath();
      ctx.moveTo(4, -18 - bob);
      ctx.lineTo(4 + legB, -3);
      ctx.stroke();

      // Torso (brown leather adventurer coat)
      ctx.fillStyle = opts.hit ? '#ef4444' : '#8b5a2b';
      ctx.strokeStyle = '#3d2511';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-9, -38 - bob, 18, 22, 4);
      ctx.fill();
      ctx.stroke();

      // Brass belt
      ctx.fillStyle = '#f6b93b';
      ctx.fillRect(-9, -22 - bob, 18, 4);

      // Flowing cyan scarf
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-2, -38 - bob);
      ctx.quadraticCurveTo(-12, -35 - bob, -17, -28 - bob + (opts.scarf || 0));
      ctx.stroke();

      // Arm
      ctx.strokeStyle = '#754922';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(4, -34 - bob);
      ctx.lineTo(10 + armA, -20 - bob);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(0, -46 - bob, 8, 0, Math.PI * 2);
      ctx.fill();

      // Explorer Hat
      ctx.fillStyle = '#5c3a1b';
      ctx.beginPath();
      ctx.ellipse(0, -52 - bob, 12, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-7, -59 - bob, 14, 8, 3);
      ctx.fill();

      ctx.restore();
    };

    // Idle
    drawChar(0, { bob: 0, legA: -2, legB: 2, armA: 0 });
    drawChar(1, { bob: 1.5, legA: -2, legB: 2, armA: 1, scarf: 2 });
    // Run
    drawChar(2, { bob: 2, legA: -9, legB: 9, armA: 6, scarf: -2 });
    drawChar(3, { bob: 0, legA: -2, legB: 3, armA: 0, scarf: 2 });
    drawChar(4, { bob: 2, legA: 9, legB: -9, armA: -6, scarf: -1 });
    drawChar(5, { bob: 0, legA: 2, legB: -3, armA: 0, scarf: 3 });
    // Jump
    drawChar(6, { bob: 4, legA: -6, legB: 6, armA: 8, scarf: 5 });
    drawChar(7, { bob: 5, legA: -8, legB: 4, armA: 10, scarf: 6 });
    // Fall
    drawChar(8, { bob: 2, legA: -4, legB: 5, armA: -6, scarf: -6 });
    // Land
    drawChar(9, { bob: -3, legA: -5, legB: 5, armA: 4, scarf: 3 });
    // Slide
    drawChar(10, { slide: true, bob: 0, legA: 8, legB: 10, armA: -6 });
    drawChar(11, { slide: true, bob: 1, legA: 9, legB: 11, armA: -4 });
    // Hit
    drawChar(12, { hit: true, bob: 0, legA: -4, legB: 4, armA: -8 });
    drawChar(13, { hit: false, bob: 0, legA: -4, legB: 4, armA: -6 });

    canvasTex.refresh();
    scene.textures.addSpriteSheet('adventurer', canvasTex.getSourceImage(), {
      frameWidth: fw,
      frameHeight: fh
    });
  },

  createObstacleAndCollectibleTextures(scene) {
    // 1. Stone Barrier (jump over)
    let c = scene.textures.createCanvas('obs_barrier', 48, 48);
    let ctx = c.getContext();
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 6, 40, 40, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 14, 28, 4);
    c.refresh();

    // 2. Fallen/Hanging Temple Pillar (slide under)
    c = scene.textures.createCanvas('obs_pillar', 96, 44);
    ctx = c.getContext();
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(2, 4, 92, 36, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(8, 12, 80, 4);
    ctx.fillRect(8, 28, 80, 4);
    c.refresh();

    // 3. Ancient Spike/Energy Trap
    c = scene.textures.createCanvas('obs_trap', 48, 32);
    ctx = c.getContext();
    ctx.fillStyle = '#dc2626';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(4 + i * 14, 30);
      ctx.lineTo(11 + i * 14, 4);
      ctx.lineTo(18 + i * 14, 30);
      ctx.closePath();
      ctx.fill();
    }
    c.refresh();

    // 4. Energy Crystal (cyan)
    c = scene.textures.createCanvas('col_crystal', 32, 32);
    ctx = c.getContext();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 3);
    ctx.lineTo(25, 16);
    ctx.lineTo(16, 29);
    ctx.lineTo(7, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    c.refresh();

    // 5. Ancient Golden Token
    c = scene.textures.createCanvas('col_token', 32, 32);
    ctx = c.getContext();
    ctx.fillStyle = 'rgba(246, 185, 59, 0.28)';
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6b93b';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    c.refresh();

    // 6. Interferometer Energy Fragment
    c = scene.textures.createCanvas('col_fragment', 32, 32);
    ctx = c.getContext();
    ctx.fillStyle = 'rgba(46, 213, 115, 0.3)';
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2ed573';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.lineTo(27, 25);
    ctx.lineTo(5, 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    c.refresh();

    // 7. Temple Gate (Checkpoint)
    c = scene.textures.createCanvas('temple_gate', 96, 140);
    ctx = c.getContext();
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, 16, 18, 124);
    ctx.fillRect(72, 16, 18, 124);
    ctx.fillStyle = '#f6b93b';
    ctx.fillRect(2, 6, 92, 16);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(24, 22, 48, 118);
    c.refresh();

    // 8. Wind Streak
    c = scene.textures.createCanvas('wind_streak', 48, 4);
    ctx = c.getContext();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.fillRect(0, 0, 48, 3);
    c.refresh();
  },

  createEnvironmentArt(scene) {
    // Detailed Sky-Whale illustration
    let c = scene.textures.createCanvas('sky_whale', 240, 96);
    let ctx = c.getContext();
    const grad = ctx.createLinearGradient(0, 15, 0, 80);
    grad.addColorStop(0, '#4a7ab5');
    grad.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = grad;
    // Body
    ctx.beginPath();
    ctx.ellipse(130, 48, 86, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fluke
    ctx.beginPath();
    ctx.moveTo(48, 48);
    ctx.lineTo(10, 22);
    ctx.lineTo(24, 48);
    ctx.lineTo(10, 74);
    ctx.closePath();
    ctx.fill();
    // Dorsal & pectoral fins
    ctx.beginPath();
    ctx.moveTo(115, 24);
    ctx.lineTo(132, 6);
    ctx.lineTo(148, 26);
    ctx.closePath();
    ctx.fill();
    // Bioluminescent markings
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    [95, 120, 145, 170].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, 46, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    c.refresh();

    // Padded radial-gradient Cloud Bank (zero clipped rectangle edges)
    c = scene.textures.createCanvas('cloud_bank', 280, 130);
    ctx = c.getContext();
    [
      [90, 66, 44],
      [140, 56, 52],
      [190, 68, 40],
      [142, 74, 46]
    ].forEach(([x, y, r]) => {
      const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
      g.addColorStop(0, 'rgba(219, 234, 254, 0.28)');
      g.addColorStop(0.55, 'rgba(219, 234, 254, 0.10)');
      g.addColorStop(1, 'rgba(219, 234, 254, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    c.refresh();
  },

  createSecondPassArt(scene) {
    // Tunable Second-Pass Constants
    const MOON_SIZE = 120;
    const MTN_W = 512;
    const MTN_H = 260;

    // 1. Smaller Moon with craters & glow halo
    let c = scene.textures.createCanvas('moon_tex', MOON_SIZE, MOON_SIZE);
    let ctx = c.getContext();
    const halo = ctx.createRadialGradient(60, 60, 18, 60, 60, 58);
    halo.addColorStop(0, 'rgba(254, 249, 195, 0.45)');
    halo.addColorStop(0.5, 'rgba(254, 240, 138, 0.14)');
    halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(60, 60, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(60, 60, 22, 0, Math.PI * 2);
    ctx.fill();

    // Subtle craters
    ctx.fillStyle = 'rgba(202, 138, 4, 0.22)';
    ctx.beginPath(); ctx.arc(53, 54, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(67, 65, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(64, 50, 2.5, 0, Math.PI * 2); ctx.fill();
    c.refresh();

    // 2. Three layers of procedural jagged mountain ridgelines with base fog
    const makeMtn = (key, topColor, fogColor, amp, seed) => {
      const mc = scene.textures.createCanvas(key, MTN_W, MTN_H);
      const mctx = mc.getContext();
      mctx.beginPath();
      mctx.moveTo(0, MTN_H);
      for (let x = 0; x <= MTN_W; x += 32) {
        const y = MTN_H - amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.015 + seed) * Math.cos(x * 0.031 + seed)));
        mctx.lineTo(x, y);
      }
      mctx.lineTo(MTN_W, MTN_H);
      mctx.closePath();

      const grad = mctx.createLinearGradient(0, MTN_H - amp, 0, MTN_H);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.75, topColor);
      grad.addColorStop(1, fogColor);
      mctx.fillStyle = grad;
      mctx.fill();
      mc.refresh();
    };

    makeMtn('mtn_far', 'rgba(56, 89, 138, 0.45)', 'rgba(29, 67, 112, 0)', 190, 0.5);
    makeMtn('mtn_mid', 'rgba(30, 58, 95, 0.65)', 'rgba(22, 42, 74, 0)', 155, 1.9);
    makeMtn('mtn_near', 'rgba(15, 29, 54, 0.85)', 'rgba(11, 21, 40, 0)', 120, 3.4);
  }
};
