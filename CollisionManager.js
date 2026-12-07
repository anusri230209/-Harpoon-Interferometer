window.G1456 = window.G1456 || {};

window.G1456.CollisionManager = class CollisionManager {
  constructor(scene) {
    this.scene = scene;
    this.platforms = scene.physics.add.staticGroup();
    this.movingPlatforms = [];
  }

  addPlatform(x, y, width, height = 48) {
    const plat = this.scene.add.tileSprite(x, y, width, height, 'stone_tile');
    this.scene.physics.add.existing(plat, true);
    this.platforms.add(plat);
    return plat;
  }

  addMovingPlatform(x, y, width, dx = 120, dy = 0, duration = 2600) {
    const plat = this.scene.add.tileSprite(x, y, width, 36, 'stone_tile');
    this.scene.physics.add.existing(plat, false);
    plat.body.setImmovable(true);
    plat.body.setAllowGravity(false);
    plat.setData('prevX', x);
    plat.setData('prevY', y);

    this.scene.tweens.add({
      targets: plat,
      x: x + dx,
      y: y + dy,
      duration,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.movingPlatforms.push(plat);
    return plat;
  }

  addCollapsingPlatform(x, y, width) {
    const plat = this.scene.add.tileSprite(x, y, width, 36, 'stone_tile');
    this.scene.physics.add.existing(plat, true);
    plat.setData('collapsing', false);
    plat.setData('origY', y);
    this.platforms.add(plat);
    return plat;
  }

  bindPlayer(playerSprite, onLandCallback) {
    this.scene.physics.add.collider(playerSprite, this.platforms, (p, plat) => {
      if (playerSprite.body.blocked.down && onLandCallback) {
        onLandCallback();
      }
      if (plat && plat.getData && plat.getData('origY') !== undefined && !plat.getData('collapsing') && playerSprite.body.blocked.down) {
        plat.setData('collapsing', true);
        this.scene.tweens.add({
          targets: plat,
          x: plat.x + 4,
          duration: 60,
          yoyo: true,
          repeat: 5,
          onComplete: () => {
            plat.body.enable = false;
            plat.setAlpha(0.25);
            this.scene.time.delayedCall(3200, () => {
              plat.body.enable = true;
              plat.setAlpha(1);
              plat.setData('collapsing', false);
            });
          }
        });
      }
    });

    this.movingPlatforms.forEach((mp) => {
      this.scene.physics.add.collider(playerSprite, mp, () => {
        if (playerSprite.body.blocked.down && onLandCallback) {
          onLandCallback();
        }
      });
    });
  }

  updateMoving(playerSprite) {
    this.movingPlatforms.forEach((mp) => {
      const dx = mp.x - mp.getData('prevX');
      const dy = mp.y - mp.getData('prevY');
      mp.setData('prevX', mp.x);
      mp.setData('prevY', mp.y);
      if (playerSprite.body.blocked.down && Math.abs(playerSprite.x - mp.x) < mp.width * 0.55 && Math.abs(playerSprite.y + 40 - mp.y) < 35) {
        playerSprite.x += dx;
        playerSprite.y += dy;
      }
    });
  }
};
