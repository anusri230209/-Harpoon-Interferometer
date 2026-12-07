window.G1456 = window.G1456 || {};

window.G1456.GameState = {
  unlockedLevels: [true, false],
  completedLevels: [false, false],
  currentLevel: 1,
  lives: 3,
  maxLives: 3,
  checkpoint: null,
  puzzleCompleted: false,
  score: 0,
  effects: {
    particles: true,
    glow: true,
    parallax: true
  },

  resetForLevel(levelNum, startX, startY) {
    this.currentLevel = levelNum;
    this.lives = this.maxLives;
    this.checkpoint = { x: startX, y: startY };
    this.puzzleCompleted = false;
    this.score = 0;
  },

  unlockLevel(levelNum) {
    if (levelNum >= 1 && levelNum <= 2) {
      this.unlockedLevels[levelNum - 1] = true;
    }
  },

  markCompleted(levelNum) {
    if (levelNum >= 1 && levelNum <= 2) {
      this.completedLevels[levelNum - 1] = true;
      if (levelNum === 1) this.unlockLevel(2);
    }
  }
};
