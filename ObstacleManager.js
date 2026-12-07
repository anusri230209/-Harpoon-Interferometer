window.G1456 = window.G1456 || {};

window.G1456.ObstacleManager = class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = scene.physics.add.staticGroup();
    this.hitCooldown = 0;
  }

  addBarrier(x, y) {
    const obs = this.obstacles.create(x, y, 'obs_barrier');
    obs.setDepth(8);
    obs.refreshBody();
    return obs;
  }

  addHangingPillar(x, y) {
    // Placed slightly above ground so player must slide under
    const obs = this.obstacles.create(x, y, 'obs_pillar');
    obs.setDepth(8);
    obs.refreshBody();
    return obs;
  }

  addTrap(x, y) {
    const obs = this.obstacles.create(x, y, 'obs_trap');
    obs.setDepth(8);
    obs.refreshBody();
    return obs;
  }

  bindPlayer(playerController) {
    this.scene.physics.add.overlap(playerController.sprite, this.obstacles, () => {
      if (this.hitCooldown > 0) return;
      this.hitCooldown = 0.85;
      playerController.triggerHit();
      this.scene.cameras.main.shake(180, 0.012);
      this.scene.cameras.main.flash(140, 220, 60, 60);
      if (window.Game && window.Game.Audio) {
        window.Game.Audio.hit();
      }
    });
  }

  update(dt) {
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }
  }
};
