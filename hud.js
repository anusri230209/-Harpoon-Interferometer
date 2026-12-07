window.Game = window.Game || {};

window.Game.HUD = (() => {
  const W = 1024;
  const H = 620;

  function drawOverlayCard(ctx, title, subtitle, hint, accent = '#f6b93b', extraLine = '') {
    ctx.fillStyle = 'rgba(5, 10, 20, 0.76)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0f223d';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 280, H / 2 - 130, 560, 260, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(title, W / 2, H / 2 - 58);

    ctx.fillStyle = '#e6f1ff';
    ctx.font = '16px sans-serif';
    ctx.fillText(subtitle, W / 2, H / 2 - 12);

    if (extraLine) {
      ctx.fillStyle = '#9ec5eb';
      ctx.font = '14px sans-serif';
      ctx.fillText(extraLine, W / 2, H / 2 + 22);
    }

    ctx.fillStyle = '#f6b93b';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(hint, W / 2, H / 2 + 82);
    ctx.textAlign = 'left';
  }

  return {
    render(ctx, data) {
      const {
        state,
        levelNum,
        tokens,
        distance,
        totalDistance,
        puzzlesSolved,
        puzzlesTotal,
        warning,
        tutorialHint,
        wind,
        loseReason
      } = data;

      if (state === 'playing' || state === 'paused' || state === 'puzzle') {
        // Top-left panel
        ctx.fillStyle = 'rgba(8, 16, 30, 0.72)';
        ctx.beginPath();
        ctx.roundRect(14, 12, 310, 54, 10);
        ctx.fill();

        ctx.fillStyle = '#f6b93b';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('G1456: HARPOON INTERFEROMETER', 26, 33);
        ctx.fillStyle = '#9ec5eb';
        ctx.font = '12px sans-serif';
        ctx.fillText(
          levelNum === 1 ? 'Level 1: The Cloud Temple' : 'Level 2: The Sky-Whale Temple',
          26,
          52
        );

        // Top-right panel
        ctx.fillStyle = 'rgba(8, 16, 30, 0.72)';
        ctx.beginPath();
        ctx.roundRect(W - 334, 12, 320, 54, 10);
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.fillStyle = '#f6b93b';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(`TOKENS: ${tokens}`, W - 26, 33);

        const pct = Math.min(100, Math.floor((distance / totalDistance) * 100));
        ctx.fillStyle = '#38bdf8';
        ctx.font = '12px sans-serif';
        ctx.fillText(`DISTANCE: ${pct}%   |   PUZZLES: ${puzzlesSolved}/${puzzlesTotal}`, W - 26, 52);
        ctx.textAlign = 'left';

        // Warnings & tutorial hints
        if (wind && wind.active) {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ff9f43';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText(`WIND GUST ${wind.direction > 0 ? '>>>' : '<<<'}`, W / 2, 42);
          ctx.textAlign = 'left';
        } else if (warning) {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ff6b6b';
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText(warning, W / 2, 42);
          ctx.textAlign = 'left';
        } else if (tutorialHint) {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#74b9ff';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(tutorialHint, W / 2, 42);
          ctx.textAlign = 'left';
        }

        // Bottom control hints
        ctx.fillStyle = 'rgba(8, 16, 30, 0.72)';
        ctx.fillRect(0, H - 30, W, 30);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9ec5eb';
        ctx.font = '12px sans-serif';
        ctx.fillText(
          'A/D or Left/Right: Lane   |   W/Up: Jump   |   S/Down: Slide   |   Esc: Pause   |   R: Restart',
          W / 2,
          H - 10
        );
        ctx.textAlign = 'left';
      }

      if (state === 'title') {
        drawOverlayCard(
          ctx,
          'HARPOON INTERFEROMETER',
          'Dash across floating sky-whale temples, dodge traps & cancel waves.',
          'Click or press SPACE / ENTER to begin Level 1',
          '#f6b93b',
          '2.5D Adventure Runner + Wave-Splitter Puzzle'
        );
      } else if (state === 'paused') {
        drawOverlayCard(
          ctx,
          'PAUSED',
          'Take a breath above the clouds.',
          'Press ESC to Resume   |   R to Restart',
          '#38bdf8'
        );
      } else if (state === 'level_clear') {
        drawOverlayCard(
          ctx,
          'CLOUD TEMPLE CLEARED!',
          `Tokens Collected: ${tokens}   |   Interferometers Solved: ${puzzlesSolved}/${puzzlesTotal}`,
          'Click or press SPACE / ENTER for Level 2: The Sky-Whale Temple',
          '#2ed573'
        );
      } else if (state === 'victory') {
        drawOverlayCard(
          ctx,
          'TEMPLE MASTERED!',
          `Final Tokens: ${tokens}   |   All Interferometers Synchronized!`,
          'Click or press SPACE / ENTER to Play Again',
          '#2ed573'
        );
      } else if (state === 'gameover') {
        drawOverlayCard(
          ctx,
          'EXPEDITION FAILED',
          loseReason || 'You fell from the sky-temple pathway.',
          'Press R or Click to Retry   |   M for Main Menu',
          '#ff6b6b'
        );
      }
    }
  };
})();
