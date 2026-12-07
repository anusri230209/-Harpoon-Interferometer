window.G1456 = window.G1456 || {};

window.G1456.GuardianAI = class GuardianAI {
  constructor(scene, x, y, speed = 215) {
    this.scene = scene;
    this.speed = speed;
    this.state = 'dormant'; // 'dormant' | 'awakening' | 'pursuing' | 'recovering' | 'defeated'
    this.stateTimer = 0;

    // Stylized Ancient Stone Guardian visual
    this.sprite = scene.add.container(x, y).setDepth(9);
    const body = scene.add.rectangle(0, 0, 52, 76, 0x334155).setStrokeStyle(3, 0xf6b93b);
    const core = scene.add.circle(0, -8, 10, 0xef4444);
    this.sprite.add([body, core]);
    this.core = core;

    scene.physics.add.existing(this.sprite, false);
    this.sprite.body.setAllowGravity(false);
    this.sprite.body.setSize(48, 72);
    this.sprite.setVisible(false);
  }

  awaken(x, y) {
    if (this.state !== 'dormant') return;
    this.state = 'awakening';
    this.stateTimer = 1.0;
    this.sprite.setPosition(x, y);
    this.sprite.setVisible(true);
    this.scene.cameras.main.shake(220, 0.01);
  }

  defeat() {
    this.state = 'defeated';
    this.sprite.body.setVelocity(0, 0);
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0,
      duration: 500,
      onComplete: () => this.sprite.setVisible(false)
    });
  }

  update(dt, playerSprite, onCatchPlayer) {
    if (this.state === 'dormant' || this.state === 'defeated') return;

    if (this.state === 'awakening') {
      this.stateTimer -= dt;
      this.core.setFillStyle(0xf59e0b);
      if (this.stateTimer <= 0) {
        this.state = 'pursuing';
        this.core.setFillStyle(0xef4444);
      }
      return;
    }

    if (this.state === 'recovering') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'pursuing';
      return;
    }

    if (this.state === 'pursuing') {
      const dx = playerSprite.x - this.sprite.x;
      const dy = playerSprite.y - this.sprite.y;
      const dirX = dx >= 0 ? 1 : -1;
      this.sprite.x += dirX * this.speed * dt;
      this.sprite.y += Math.sign(dy) * Math.min(Math.abs(dy), 120 * dt);

      if (Math.hypot(dx, dy) < 48) {
        this.state = 'recovering';
        this.stateTimer = 1.6;
        if (onCatchPlayer) onCatchPlayer();
      }
    }
  }
};
