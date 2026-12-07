window.GFX2 = (() => {
  const popups = [];

  function spawnScorePopup(scene, x, y, text = '+50', color = '#f6b93b') {
    const t = scene.add
      .text(x, y, text, {
        fontSize: '14px',
        fontStyle: 'bold',
        color
      })
      .setOrigin(0.5)
      .setDepth(25);

    scene.tweens.add({
      targets: t,
      y: y - 34,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy()
    });
  }

  function createMidgroundProps(scene, worldW) {
    // 0.6x parallax opaque temple pillars behind platforms (depth 1)
    const mg = scene.add.graphics().setScrollFactor(0.6).setDepth(1);
    for (let x = 180; x < worldW; x += 420) {
      mg.fillStyle(0x1e293b, 1);
      mg.fillRect(x, 380, 28, 240);
      mg.fillRect(x + 90, 410, 26, 210);
      // Pillar capitals & bases
      mg.fillStyle(0x334155, 1);
      mg.fillRect(x - 6, 372, 132, 16);
      mg.fillRect(x - 4, 388, 36, 8);
      mg.fillRect(x + 86, 402, 34, 8);
      // Swaying banner (rectangular cloth, no spike triangles)
      mg.fillStyle(0x92400e, 0.9);
      mg.fillRect(x + 50, 388, 16, 44);
    }
  }

  function createForegroundSilhouettes(scene, worldW) {
    // 1.3x parallax dark foreground silhouettes at bottom
    const fg = scene.add.graphics().setScrollFactor(1.3).setDepth(22);
    fg.fillStyle(0x050a14, 0.82);
    for (let x = 0; x < worldW * 1.4; x += 140) {
      fg.fillTriangle(x, 620, x + 18, 575, x + 36, 620);
      fg.fillTriangle(x + 28, 620, x + 44, 588, x + 60, 620);
    }
  }

  return {
    popups,
    spawnScorePopup,
    createMidgroundProps,
    createForegroundSilhouettes
  };
})();
