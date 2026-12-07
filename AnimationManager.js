window.G1456 = window.G1456 || {};

window.G1456.AnimationManager = class AnimationManager {
  constructor(scene) {
    this.scene = scene;
    this.current = '';
    this._createAnimations();
  }

  _createAnimations() {
    const anims = this.scene.anims;
    if (anims.exists('idle')) return;

    const isEvelyn = this.scene.textures.exists('evelyn_idle');
    if (isEvelyn) {
      anims.create({ key: 'idle', frames: anims.generateFrameNumbers('evelyn_idle', { start: 0, end: 5 }), frameRate: 6, repeat: -1 });
      anims.create({ key: 'run', frames: anims.generateFrameNumbers('evelyn_run', { start: 0, end: 5 }), frameRate: 11, repeat: -1 });
      anims.create({ key: 'jump', frames: anims.generateFrameNumbers('evelyn_jump', { start: 0, end: 2 }), frameRate: 8, repeat: 0 });
      anims.create({ key: 'fall', frames: [{ key: 'evelyn_jump', frame: 3 }], frameRate: 6, repeat: -1 });
      anims.create({ key: 'land', frames: anims.generateFrameNumbers('evelyn_jump', { start: 4, end: 5 }), frameRate: 10, repeat: 0 });
      anims.create({ key: 'slide', frames: [{ key: 'evelyn_jump', frame: 5 }], frameRate: 8, repeat: -1 });
      anims.create({ key: 'hit', frames: [{ key: 'evelyn_jump', frame: 0 }], frameRate: 8, repeat: 2 });
      return;
    }

    anims.create({
      key: 'idle',
      frames: anims.generateFrameNumbers('adventurer', { start: 0, end: 1 }),
      frameRate: 4,
      repeat: -1
    });
    anims.create({
      key: 'run',
      frames: anims.generateFrameNumbers('adventurer', { start: 2, end: 5 }),
      frameRate: 11,
      repeat: -1
    });
    anims.create({
      key: 'jump',
      frames: anims.generateFrameNumbers('adventurer', { start: 6, end: 7 }),
      frameRate: 8,
      repeat: 0
    });
    anims.create({
      key: 'fall',
      frames: [{ key: 'adventurer', frame: 8 }],
      frameRate: 6,
      repeat: -1
    });
    anims.create({
      key: 'land',
      frames: [{ key: 'adventurer', frame: 9 }],
      frameRate: 10,
      repeat: 0
    });
    anims.create({
      key: 'slide',
      frames: anims.generateFrameNumbers('adventurer', { start: 10, end: 11 }),
      frameRate: 8,
      repeat: -1
    });
    anims.create({
      key: 'hit',
      frames: anims.generateFrameNumbers('adventurer', { start: 12, end: 13 }),
      frameRate: 10,
      repeat: 2
    });
  }

  play(sprite, key) {
    if (this.current === key) return;
    this.current = key;
    sprite.play(key, true);
  }
};
