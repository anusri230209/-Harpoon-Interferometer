window.Game = window.Game || {};

window.Game.Obstacles = (() => {
  const Cam = window.Game.Camera;
  const Audio = window.Game.Audio;

  let obstacles = [];
  let tokens = [];
  let animTime = 0;

  return {
    reset() {
      obstacles = [];
      tokens = [];
      animTime = 0;
    },

    spawnObstacle(type, lane, z, extra = {}) {
      obstacles.push({
        type, // 'gap' | 'barrier' | 'hanging' | 'moving_trap' | 'energy_barrier'
        lane,
        worldX: lane * Cam.LANE_WIDTH,
        z,
        hit: false,
        moveDir: extra.moveDir || 1,
        moveSpeed: extra.moveSpeed || 95,
        label: extra.label || ''
      });
    },

    spawnToken(lane, z, lightweight = false) {
      tokens.push({
        lane,
        worldX: lane * Cam.LANE_WIDTH,
        z,
        collected: false,
        lightweight,
        bobOffset: Math.random() * Math.PI * 2
      });
    },

    update(dt, speed, playerState, windActive, windDir) {
      animTime += dt;
      const pz = window.Game.Character.PLAYER_Z;
      let hitResult = null; // { fatal: bool, reason: string }
      let collectedCount = 0;
      let activeWarning = '';

      // Update & check obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.z -= speed * dt;

        if (o.type === 'moving_trap') {
          o.worldX += o.moveDir * o.moveSpeed * dt;
          if (o.worldX > Cam.LANE_WIDTH * 1.15) {
            o.worldX = Cam.LANE_WIDTH * 1.15;
            o.moveDir = -1;
          } else if (o.worldX < -Cam.LANE_WIDTH * 1.15) {
            o.worldX = -Cam.LANE_WIDTH * 1.15;
            o.moveDir = 1;
          }
        }

        // Warning indicator
        if (!o.hit && o.z > pz + 40 && o.z < pz + 420) {
          if (o.type === 'gap') activeWarning = 'BROKEN BRIDGE AHEAD — JUMP (W / UP)!';
          else if (o.type === 'hanging') activeWarning = 'HANGING CHAINS — SLIDE (S / DOWN)!';
          else if (o.type === 'moving_trap') activeWarning = 'MOVING TRAP — DODGE!';
        }

        // Collision check near player Z
        if (!o.hit && Math.abs(o.z - pz) < 28) {
          const dx = Math.abs(playerState.worldX - o.worldX);
          const inLane = o.type === 'gap' ? dx < Cam.LANE_WIDTH * 0.55 : dx < 42;

          if (inLane) {
            if (o.type === 'gap') {
              if (playerState.y < 18) {
                o.hit = true;
                hitResult = { fatal: true, reason: 'You fell through a broken sky-bridge!' };
              }
            } else if (o.type === 'hanging') {
              if (!playerState.isSliding && playerState.y < 45) {
                o.hit = true;
                hitResult = { fatal: true, reason: 'You collided with hanging temple chains!' };
              }
            } else {
              // barrier, moving_trap, energy_barrier
              if (playerState.y < 42) {
                o.hit = true;
                hitResult = { fatal: true, reason: 'You struck an ancient temple obstacle!' };
              }
            }
          }
        }

        if (o.z < -90) obstacles.splice(i, 1);
      }

      // Update & check tokens
      for (let i = tokens.length - 1; i >= 0; i--) {
        const t = tokens[i];
        t.z -= speed * dt;

        if (t.lightweight && windActive) {
          t.worldX += windDir * 55 * dt;
        }

        if (!t.collected && Math.abs(t.z - pz) < 34) {
          const dx = Math.abs(playerState.worldX - t.worldX);
          if (dx < 46 && playerState.y < 95) {
            t.collected = true;
            collectedCount++;
            Audio.token();
          }
        }

        if (t.collected || t.z < -80) tokens.splice(i, 1);
      }

      return { hitResult, collectedCount, activeWarning };
    },

    render(ctx) {
      // Sort far-to-near
      const drawList = [];
      obstacles.forEach((o) => {
        if (o.z > -40 && o.z < Cam.MAX_Z) drawList.push({ kind: 'obs', item: o, z: o.z });
      });
      tokens.forEach((t) => {
        if (!t.collected && t.z > -40 && t.z < Cam.MAX_Z) drawList.push({ kind: 'tok', item: t, z: t.z });
      });
      drawList.sort((a, b) => b.z - a.z);

      drawList.forEach((entry) => {
        if (entry.kind === 'obs') {
          const o = entry.item;
          const p = Cam.project(o.worldX, 0, o.z);
          const s = p.scale;

          if (o.type === 'gap') {
            // Broken bridge void
            ctx.fillStyle = '#060d1a';
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = Math.max(1.5, 3 * s);
            const w = 96 * s;
            const h = 38 * s;
            ctx.fillRect(p.x - w / 2, p.y - h / 2, w, h);
            ctx.strokeRect(p.x - w / 2, p.y - h / 2, w, h);
          } else if (o.type === 'hanging') {
            // Hanging chains + beam
            const topP = Cam.project(o.worldX, 130, o.z);
            const lowP = Cam.project(o.worldX, 46, o.z);
            const w = 90 * s;
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = Math.max(2, 4 * s);
            ctx.beginPath();
            ctx.moveTo(p.x - w * 0.35, topP.y);
            ctx.lineTo(p.x - w * 0.35, lowP.y);
            ctx.moveTo(p.x + w * 0.35, topP.y);
            ctx.lineTo(p.x + w * 0.35, lowP.y);
            ctx.stroke();

            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = Math.max(1, 2 * s);
            ctx.fillRect(p.x - w / 2, lowP.y - 16 * s, w, 20 * s);
            ctx.strokeRect(p.x - w / 2, lowP.y - 16 * s, w, 20 * s);
          } else if (o.type === 'moving_trap') {
            const w = 68 * s;
            const h = 58 * s;
            ctx.fillStyle = '#991b1b';
            ctx.strokeStyle = '#f87171';
            ctx.lineWidth = Math.max(1.5, 3 * s);
            ctx.beginPath();
            ctx.roundRect(p.x - w / 2, p.y - h, w, h, 6 * s);
            ctx.fill();
            ctx.stroke();
          } else {
            // Stone/wooden barrier
            const w = 82 * s;
            const h = 48 * s;
            ctx.fillStyle = o.type === 'energy_barrier' ? 'rgba(56, 189, 248, 0.45)' : '#78350f';
            ctx.strokeStyle = o.type === 'energy_barrier' ? '#38bdf8' : '#f6b93b';
            ctx.lineWidth = Math.max(1.5, 3 * s);
            ctx.beginPath();
            ctx.roundRect(p.x - w / 2, p.y - h, w, h, 6 * s);
            ctx.fill();
            ctx.stroke();
          }
        } else {
          const t = entry.item;
          const bobY = 28 + Math.sin(animTime * 4.5 + t.bobOffset) * 8;
          const p = Cam.project(t.worldX, bobY, t.z);
          const s = p.scale;
          const r = Math.max(4, 15 * s);

          ctx.save();
          ctx.translate(p.x, p.y);
          // Outer glow
          ctx.fillStyle = t.lightweight ? 'rgba(56, 189, 248, 0.28)' : 'rgba(246, 185, 59, 0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
          ctx.fill();

          // Rotating coin/token
          const spin = Math.abs(Math.cos(animTime * 3.5 + t.bobOffset));
          ctx.scale(Math.max(0.25, spin), 1);
          ctx.fillStyle = t.lightweight ? '#38bdf8' : '#f6b93b';
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = Math.max(1, 2 * s);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      });
    }
  };
})();
