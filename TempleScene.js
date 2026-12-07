window.G1456 = window.G1456 || {};

window.G1456.TempleScene = class TempleScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TempleScene' });
    this.isPaused = false;
  }

  create() {
    const WORLD_W = 2800;
    const WORLD_H = 620;

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);

    // 1. Generate local procedural sprite sheet & textures
    window.G1456.SpriteGenerator.generateAll(this);

    // 2. Parallax Floating Temple Background
    this._createParallaxBackground(WORLD_W, WORLD_H);

    // 3. Systems
    this.inputMgr = new window.G1456.InputManager(this);
    this.animMgr = new window.G1456.AnimationManager(this);
    this.collisionMgr = new window.G1456.CollisionManager(this);
    this.cameraCtrl = new window.G1456.CameraController(this, WORLD_W, WORLD_H);
    this.scoreMgr = new window.G1456.ScoreManager(this);
    this.obstacleMgr = new window.G1456.ObstacleManager(this);
    this.collectibleMgr = new window.G1456.CollectibleManager(this, this.scoreMgr);
    this.windMgr = new window.G1456.WindHazardManager(this);
    this.puzzleMgr = new window.G1456.PuzzleManager(this);
    this.currentLevel = this.currentLevel || 1;

    // 4. Floating Temple Platforms (progressive gaps & heights)
    this.collisionMgr.addPlatform(350, 540, 700, 48);
    this.collisionMgr.addPlatform(920, 470, 320, 48);
    this.collisionMgr.addPlatform(1360, 410, 340, 48);
    this.collisionMgr.addPlatform(1850, 490, 420, 48);
    this.collisionMgr.addPlatform(2440, 440, 620, 48);

    // 5. Obstacles (barriers to jump, hanging pillars to slide under, ancient traps)
    this.obstacleMgr.addBarrier(520, 492);
    this.obstacleMgr.addHangingPillar(930, 405);
    this.obstacleMgr.addTrap(1380, 372);
    this.obstacleMgr.addBarrier(1780, 442);
    this.obstacleMgr.addHangingPillar(1960, 425);
    this.obstacleMgr.addTrap(2320, 402);

    // 6. Collectibles (crystals, golden tokens, interferometer fragments)
    this.collectibleMgr.spawn(280, 480, 'col_token');
    this.collectibleMgr.spawn(520, 420, 'col_crystal');
    this.collectibleMgr.spawn(880, 420, 'col_token', true);
    this.collectibleMgr.spawn(1140, 360, 'col_fragment');
    this.collectibleMgr.spawn(1360, 320, 'col_crystal', true);
    this.collectibleMgr.spawn(1850, 430, 'col_token', true);
    this.collectibleMgr.spawn(2180, 360, 'col_fragment');

    // 7. Ancient Temple Gate Checkpoint at end of level
    this.gate = this.physics.add.staticSprite(2650, 346, 'temple_gate').setDepth(7);
    this.checkpointReached = false;

    // 8. Player
    this.player = new window.G1456.PlayerController(this, 140, 460, this.animMgr, this.inputMgr);
    this.collisionMgr.bindPlayer(this.player.sprite, () => this.player.onLand());
    this.obstacleMgr.bindPlayer(this.player);
    this.collectibleMgr.bindPlayer(this.player.sprite);
    this.cameraCtrl.follow(this.player.sprite);

    this.physics.add.overlap(this.player.sprite, this.gate, () => {
      if (this.checkpointReached || this.puzzleMgr.active) return;
      this.checkpointReached = true;
      this.physics.world.isPaused = true;
      this.puzzleMgr.open(this.currentLevel, () => {
        this.physics.world.isPaused = false;
        if (window.Game && window.Game.Audio) window.Game.Audio.gate();
        if (this.currentLevel === 1) {
          this.currentLevel = 2;
          this.add
            .text(512, 260, 'LEVEL 1 COMPLETE!\nEntering Level 2: Dual-Target Challenge...', {
              fontSize: '22px',
              fontStyle: 'bold',
              color: '#2ed573',
              align: 'center',
              backgroundColor: 'rgba(5,10,20,0.88)',
              padding: { x: 24, y: 18 }
            })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(50);
          this.time.delayedCall(1800, () => this.scene.restart());
        } else {
          this.add
            .text(512, 260, 'SKY-WHALE TEMPLE MASTERED!\nAll Interferometers Synchronized! (Press R to Replay)', {
              fontSize: '22px',
              fontStyle: 'bold',
              color: '#2ed573',
              align: 'center',
              backgroundColor: 'rgba(5,10,20,0.88)',
              padding: { x: 24, y: 18 }
            })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(50);
        }
      });
    });

    // 9. HUD & Pause Overlay
    this._createHUD();
    this.scoreMgr.createHUD();
    this.windMgr.createHUD();
  }

  _createParallaxBackground(worldW, worldH) {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0f2444, 0x0f2444, 0x1d4370, 0x1d4370, 1);
    bg.fillRect(0, 0, worldW, worldH);
    bg.setScrollFactor(0);

    // Distant mountains (slow parallax)
    const mtns = this.add.graphics();
    mtns.fillStyle(0x132a4a, 0.7);
    for (let x = 0; x < worldW; x += 260) {
      mtns.fillTriangle(x, worldH, x + 130, 260 + (x % 3) * 30, x + 260, worldH);
    }
    mtns.setScrollFactor(0.25);

    // Sky-whale silhouette
    const whale = this.add.ellipse(520, 170, 180, 46, 0x82b9f0, 0.16);
    whale.setScrollFactor(0.15);
    this.tweens.add({
      targets: whale,
      y: 185,
      x: 580,
      duration: 6000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Drifting clouds
    this.clouds = [];
    for (let i = 0; i < 10; i++) {
      const c = this.add.ellipse(i * 280, 90 + (i % 4) * 55, 140, 34, 0xdbeafe, 0.12);
      c.setScrollFactor(0.35);
      this.clouds.push(c);
    }
  }

  _createHUD() {
    const topBar = this.add.graphics().setScrollFactor(0).setDepth(30);
    topBar.fillStyle(0x08101e, 0.72);
    topBar.fillRoundedRect(14, 12, 340, 52, 10);

    this.add
      .text(26, 20, 'G1456: HARPOON INTERFEROMETER', {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f6b93b'
      })
      .setScrollFactor(0)
      .setDepth(31);

    this.add
      .text(26, 40, 'Level 1: The Cloud Temple (Phase 2)', {
        fontSize: '12px',
        color: '#9ec5eb'
      })
      .setScrollFactor(0)
      .setDepth(31);

    // Control guide
    this.add
      .text(
        512,
        595,
        'A/D or Left/Right: Move   |   W/Up/Space: Jump   |   S/Down: Slide   |   Esc: Pause   |   R: Restart',
        {
          fontSize: '12px',
          color: '#cbd5e1',
          backgroundColor: 'rgba(8,16,30,0.72)',
          padding: { x: 12, y: 5 }
        }
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31);

    // Pause overlay
    this.pauseOverlay = this.add
      .text(512, 310, 'PAUSED\nPress ESC to Resume', {
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#38bdf8',
        align: 'center',
        backgroundColor: 'rgba(5,10,20,0.85)',
        padding: { x: 32, y: 24 }
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(50)
      .setVisible(false);
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);

    if (this.inputMgr.isRestartJustPressed()) {
      this.scene.restart();
      return;
    }

    if (this.inputMgr.isPauseJustPressed()) {
      this.isPaused = !this.isPaused;
      this.physics.world.isPaused = this.isPaused;
      this.pauseOverlay.setVisible(this.isPaused);
    }

    if (this.puzzleMgr.active) {
      this.puzzleMgr.update(time);
      return;
    }

    if (this.isPaused) return;

    // Gentle cloud drift
    this.clouds.forEach((c) => {
      c.x += 12 * dt;
      if (c.x > 2900) c.x = -150;
    });

    this.obstacleMgr.update(dt);
    this.windMgr.update(dt, this.player);
    this.collectibleMgr.update(time, dt, this.windMgr.active, this.windMgr.direction);
    this.player.update(dt);
  }
};
