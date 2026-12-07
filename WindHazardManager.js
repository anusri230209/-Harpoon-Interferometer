window.G1456 = window.G1456 || {};

window.G1456.WindHazardManager = class WindHazardManager {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.warning = false;
    this.direction = 1; // 1 = right, -1 = left
    this.timer = 5.0; // seconds until first warning
    this.hudText = null;

    this.emitter = scene.add.particles(0, 0, 'wind_streak', {
      x: { min: 0, max: 1024 },
      y: { min: 60, max: 540 },
      speedX: { min: 320, max: 520 },
      lifespan: 1200,
      alpha: { start: 0.55, end: 0 },
      scaleX: { start: 1, end: 1.5 },
      frequency: 45,
      emitting: false
    });
    this.emitter.setScrollFactor(0);
    this.emitter.setDepth(25);
  }

  createHUD() {
    this.hudText = this.scene.add
      .text(512, 26, 'WIND: CALM', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#9ec5eb',
        backgroundColor: 'rgba(8,16,30,0.72)',
        padding: { x: 12, y: 5 }
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(31);
  }

  update(dt, playerController) {
    this.timer -= dt;

    if (!this.active && !this.warning && this.timer <= 0) {
      this.warning = true;
      this.timer = 1.6;
      this.direction = Math.random() < 0.5 ? -1 : 1;
      if (this.hudText) {
        this.hudText.setText(`WIND WARNING (${this.direction > 0 ? '>>>' : '<<<'})`);
        this.hudText.setColor('#f6b93b');
      }
    } else if (this.warning && this.timer <= 0) {
      this.warning = false;
      this.active = true;
      this.timer = 2.8;
      this.emitter.setParticleSpeed(this.direction * 360, this.direction * 540);
      this.emitter.start();
      if (this.hudText) {
        this.hudText.setText(`WIND GUST ACTIVE (${this.direction > 0 ? '>>>' : '<<<'})`);
        this.hudText.setColor('#ff9f43');
      }
    } else if (this.active && this.timer <= 0) {
      this.active = false;
      this.timer = 5.5;
      this.emitter.stop();
      if (this.hudText) {
        this.hudText.setText('WIND: CALM');
        this.hudText.setColor('#9ec5eb');
      }
    }

    if (this.active && playerController && playerController.sprite.body) {
      // Gentle push that creates a meaningful challenge without unfairness
      playerController.sprite.x += this.direction * 65 * dt;
    }
  }
};
