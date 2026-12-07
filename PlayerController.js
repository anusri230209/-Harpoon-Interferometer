window.G1456 = window.G1456 || {};

window.G1456.PlayerController = class PlayerController {
  constructor(scene, x, y, animManager, inputManager) {
    this.scene = scene;
    this.animManager = animManager;
    this.input = inputManager;

    const isEvelyn = scene.textures.exists('evelyn_idle');
    this.sprite = scene.physics.add.sprite(x, y, isEvelyn ? 'evelyn_idle' : 'adventurer', 0);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(10);

    if (isEvelyn) {
      this.sprite.setScale(0.45);
      this.normalBody = { w: 72, h: 165, ox: 39, oy: 55 };
      this.slideBody = { w: 80, h: 95, ox: 35, oy: 125 };
    } else {
      // Normal standing hitbox
      this.normalBody = { w: 28, h: 52, ox: 18, oy: 10 };
      this.slideBody = { w: 32, h: 28, ox: 16, oy: 34 };
    }
    this.sprite.body.setSize(this.normalBody.w, this.normalBody.h);
    this.sprite.body.setOffset(this.normalBody.ox, this.normalBody.oy);

    // Subtle ground shadow
    this.shadow = scene.add.ellipse(x, y + 26, 34, 10, 0x000000, 0.35);
    this.shadow.setDepth(5);

    // Dust emitter
    this.dust = scene.add.particles(0, 0, 'dust_dot', {
      speed: { min: 20, max: 65 },
      angle: { min: 190, max: 350 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.65, end: 0 },
      lifespan: 340,
      emitting: false
    });
    this.dust.setDepth(8);

    this.moveSpeed = 290;
    this.jumpForce = -560;
    this.wasGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.landTimer = 0;
    this.hitTimer = 0;
    this.isSliding = false;
  }

  onLand() {
    if (!this.wasGrounded && this.sprite.body.velocity.y >= 0) {
      this.landTimer = 0.12;
      this.dust.emitParticleAt(this.sprite.x, this.sprite.y + 26, 6);
      if (window.Game && window.Game.Audio) window.Game.Audio.land();
    }
  }

  triggerHit() {
    this.hitTimer = 0.45;
    this.animManager.play(this.sprite, 'hit');
  }

  update(dt) {
    const body = this.sprite.body;
    const grounded = body.blocked.down;

    if (grounded) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.input.isJumpJustPressed()) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - dt);
    if (this.hitTimer > 0) {
      this.hitTimer = Math.max(0, this.hitTimer - dt);
      return;
    }

    // Horizontal movement with ground acceleration/friction & reduced air control
    let targetVx = 0;
    if (this.input.isLeft()) {
      targetVx = -this.moveSpeed;
      this.sprite.setFlipX(true);
    } else if (this.input.isRight()) {
      targetVx = this.moveSpeed;
      this.sprite.setFlipX(false);
    }
    const accel = grounded ? 16 : 9;
    const nextVx = Phaser.Math.Linear(body.velocity.x, targetVx, Math.min(1, dt * accel));
    body.setVelocityX(nextVx);

    // Jump with coyote time & jump buffer (no infinite jump)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setVelocityY(this.jumpForce);
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.isSliding = false;
      this._applyHitbox(false);
      this.dust.emitParticleAt(this.sprite.x, this.sprite.y + 26, 5);
      if (window.Game && window.Game.Audio) window.Game.Audio.jump();
    }

    // Variable jump height + higher fall gravity
    if (!grounded && body.velocity.y < 0 && !this.input.isJumpHeld()) {
      body.setVelocityY(body.velocity.y * 0.55);
    }
    body.setGravityY(!grounded && body.velocity.y > 0 ? 450 : 0);

    // Slide (reduces collision height)
    if (grounded && this.input.isSlideDown()) {
      if (!this.isSliding) {
        this.isSliding = true;
        this._applyHitbox(true);
      }
    } else if (this.isSliding) {
      this.isSliding = false;
      this._applyHitbox(false);
    }

    // Animation state machine
    if (!grounded) {
      if (body.velocity.y < 0) {
        this.animManager.play(this.sprite, 'jump');
      } else {
        this.animManager.play(this.sprite, 'fall');
      }
    } else if (this.isSliding) {
      this.animManager.play(this.sprite, 'slide');
      if (Math.abs(body.velocity.x) > 10 && Math.random() < 0.35) {
        this.dust.emitParticleAt(this.sprite.x, this.sprite.y + 26, 1);
      }
    } else if (this.landTimer > 0) {
      this.animManager.play(this.sprite, 'land');
    } else if (Math.abs(body.velocity.x) > 10) {
      this.animManager.play(this.sprite, 'run');
      if (Math.random() < 0.25) {
        this.dust.emitParticleAt(this.sprite.x, this.sprite.y + 26, 1);
      }
    } else {
      this.animManager.play(this.sprite, 'idle');
    }

    // Smooth squash & stretch recovery (base scale 0.45 for Evelyn, 1.0 for procedural)
    const baseScale = this.scene.textures.exists('evelyn_idle') ? 0.45 : 1.0;
    const targetScaleX = this.isSliding ? baseScale * 1.12 : baseScale;
    const targetScaleY = this.isSliding ? baseScale * 0.82 : this.landTimer > 0 ? baseScale * 0.9 : baseScale;
    this.sprite.scaleX = Phaser.Math.Linear(this.sprite.scaleX, targetScaleX, Math.min(1, dt * 16));
    this.sprite.scaleY = Phaser.Math.Linear(this.sprite.scaleY, targetScaleY, Math.min(1, dt * 16));

    // Update shadow
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 27);
    this.shadow.setVisible(grounded);
    this.wasGrounded = grounded;
  }

  _applyHitbox(sliding) {
    const cfg = sliding ? this.slideBody : this.normalBody;
    this.sprite.body.setSize(cfg.w, cfg.h);
    this.sprite.body.setOffset(cfg.ox, cfg.oy);
  }
};
