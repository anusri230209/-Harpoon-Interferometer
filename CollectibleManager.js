window.G1456 = window.G1456 || {};

window.G1456.CollectibleManager = class CollectibleManager {
  constructor(scene, scoreManager) {
    this.scene = scene;
    this.scoreManager = scoreManager;
    this.group = scene.physics.add.group({ allowGravity: false });
    this.lightweightItems = [];

    this.burst = scene.add.particles(0, 0, 'dust_dot', {
      speed: { min: 40, max: 120 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 380,
      tint: [0x38bdf8, 0xf6b93b, 0x2ed573],
      emitting: false
    });
    this.burst.setDepth(15);
  }

  spawn(x, y, type = 'col_token', lightweight = false) {
    const item = this.group.create(x, y, type);
    item.setDepth(9);
    item.setData('type', type);
    item.setData('collected', false);
    item.setData('baseY', y);
    item.setData('phase', Math.random() * Math.PI * 2);

    if (lightweight) {
      this.lightweightItems.push(item);
    }
    return item;
  }

  bindPlayer(playerSprite) {
    this.scene.physics.add.overlap(playerSprite, this.group, (p, item) => {
      if (item.getData('collected')) return;
      item.setData('collected', true);
      const type = item.getData('type');
      this.scoreManager.addCollectible(type);
      this.burst.emitParticleAt(item.x, item.y, 10);
      if (window.Game && window.Game.Audio) {
        window.Game.Audio.token();
      }
      item.disableBody(true, true);
    });
  }

  update(time, dt, windActive, windDir) {
    this.group.children.iterate((item) => {
      if (!item || !item.active) return;
      const baseY = item.getData('baseY');
      const phase = item.getData('phase');
      item.y = baseY + Math.sin(time * 0.004 + phase) * 6;
    });

    if (windActive) {
      this.lightweightItems.forEach((item) => {
        if (item && item.active) {
          item.x += windDir * 36 * dt;
        }
      });
    }
  }
};
