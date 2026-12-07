window.G1456 = window.G1456 || {};

window.G1456.StationManager = class StationManager {
  constructor(scene, x, y, levelNum) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.levelNum = levelNum;
    this.operating = false;
    this.solved = false;
    this.failedReason = '';
    this.stableTimer = 0;
    this.reqDuration = levelNum === 1 ? 3.0 : 5.0;

    this.sim = new window.G1456.WaveSimulation();
    this.sim.setupLevel(levelNum);
    this.winch = new window.G1456.WinchController();
    this.braked = [false, false];

    // Physical station prop in world (behind player, depth 6)
    this.prop = scene.add.container(x, y).setDepth(6);
    const base = scene.add.rectangle(0, -16, 68, 32, 0x334155).setStrokeStyle(2, 0x92400e);
    this.drum = scene.add.circle(-16, -24, 10, 0x78350f).setStrokeStyle(2, 0xf6b93b);
    this.beacon = scene.add.circle(20, -34, 7, 0x475569).setStrokeStyle(2, 0x38bdf8);
    this.prop.add([base, this.drum, this.beacon]);

    // Contextual prompt
    this.prompt = scene.add
      .text(x, y - 62, 'E — Operate winch', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef3c7',
        backgroundColor: 'rgba(8,16,30,0.85)',
        padding: { x: 8, y: 4 }
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setVisible(false);
  }

  isNear(playerSprite) {
    return (
      playerSprite.body.blocked.down &&
      Math.abs(playerSprite.x - this.x) < 60 &&
      Math.abs(playerSprite.y - this.y) < 70
    );
  }

  enter() {
    this.operating = true;
    this.prompt.setVisible(false);
  }

  leave() {
    this.operating = false;
  }

  resetStation() {
    this.solved = false;
    this.failedReason = '';
    this.stableTimer = 0;
    this.braked = [false, false];
    this.sim.setupLevel(this.levelNum);
    this.beacon.setFillStyle(0x475569);
  }

  update(dt, playerSprite, inputMgr) {
    const near = this.isNear(playerSprite);
    this.prompt.setVisible(near && !this.operating && !this.solved);

    if (!this.operating) return;

    const idx = this.winch.activeSplitterIdx;
    const ch = this.sim.channels[idx];
    if (ch && !this.braked[idx]) {
      if (inputMgr.isLeft()) {
        this.winch.moveSplitter(ch.splitter, -0.35 * dt);
        this.drum.rotation -= 4 * dt;
      } else if (inputMgr.isRight()) {
        this.winch.moveSplitter(ch.splitter, 0.35 * dt);
        this.drum.rotation += 4 * dt;
      }
    }

    const evalRes = this.sim.evaluateAll();
    const allBraked = this.sim.channels.every((_, i) => this.braked[i]);
    if (evalRes.allCancelled && allBraked) {
      this.stableTimer += dt;
      if (this.stableTimer >= this.reqDuration) {
        this.solved = true;
        this.operating = false;
        this.beacon.setFillStyle(0x2ed573);
        if (window.Game && window.Game.Audio) window.Game.Audio.sync();
      }
    } else {
      this.stableTimer = Math.max(0, this.stableTimer - dt * 0.4);
    }
  }
};
