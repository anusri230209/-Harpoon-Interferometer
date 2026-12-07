window.G1456 = window.G1456 || {};

window.G1456.ScoreManager = class ScoreManager {
  constructor(scene) {
    this.scene = scene;
    this.score = 0;
    this.crystals = 0;
    this.tokens = 0;
    this.fragments = 0;
    this.hudText = null;
  }

  createHUD() {
    const bg = this.scene.add.graphics().setScrollFactor(0).setDepth(30);
    bg.fillStyle(0x08101e, 0.72);
    bg.fillRoundedRect(690, 12, 320, 52, 10);

    this.hudText = this.scene.add
      .text(996, 20, '', {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f6b93b',
        align: 'right'
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(31);

    this.refreshHUD();
  }

  addCollectible(type) {
    if (type === 'col_crystal') {
      this.crystals++;
      this.score += 100;
    } else if (type === 'col_token') {
      this.tokens++;
      this.score += 50;
    } else if (type === 'col_fragment') {
      this.fragments++;
      this.score += 200;
    }
    this.refreshHUD();
  }

  refreshHUD() {
    if (!this.hudText) return;
    const total = this.crystals + this.tokens + this.fragments;
    this.hudText.setText(
      `SCORE: ${this.score}   |   ITEMS: ${total}\nCrystals: ${this.crystals}  Tokens: ${this.tokens}  Frag: ${this.fragments}`
    );
  }
};
