window.Game = window.Game || {};

window.Game.Levels = (() => {
  const Obs = window.Game.Obstacles;

  let currentLevel = 1;
  let totalDistance = 3600;
  let checkpoints = [];
  let nextSpawnDist = 550;
  let wind = { active: false, timer: 4.0, direction: 1 };

  function spawnPattern(levelNum, dist) {
    const z = 1150;
    if (levelNum === 1) {
      // Guided beginner patterns
      const r = Math.random();
      if (dist < 900) {
        Obs.spawnToken(0, z);
        Obs.spawnToken(1, z + 120);
      } else if (r < 0.3) {
        // Broken bridge in center, tokens on sides
        Obs.spawnObstacle('gap', 0, z);
        Obs.spawnToken(-1, z);
        Obs.spawnToken(1, z);
      } else if (r < 0.6) {
        // Hanging chains across center
        Obs.spawnObstacle('hanging', 0, z);
        Obs.spawnToken(0, z + 60);
      } else {
        // Simple barrier
        const lane = Math.floor(Math.random() * 3) - 1;
        Obs.spawnObstacle('barrier', lane, z);
        Obs.spawnToken(lane === 0 ? 1 : 0, z);
      }
      return 340;
    } else {
      // Level 2: Harder patterns, moving traps, lightweight tokens
      const r = Math.random();
      const light = Math.random() < 0.5;
      if (r < 0.25) {
        Obs.spawnObstacle('gap', -1, z);
        Obs.spawnObstacle('gap', 1, z);
        Obs.spawnToken(0, z, light);
      } else if (r < 0.5) {
        Obs.spawnObstacle('moving_trap', 0, z, { moveDir: Math.random() < 0.5 ? -1 : 1, moveSpeed: 110 });
        Obs.spawnToken(-1, z + 90, light);
      } else if (r < 0.75) {
        Obs.spawnObstacle('hanging', -1, z);
        Obs.spawnObstacle('hanging', 0, z);
        Obs.spawnToken(1, z, light);
      } else {
        const openLane = Math.floor(Math.random() * 3) - 1;
        [-1, 0, 1].forEach((l) => {
          if (l !== openLane) Obs.spawnObstacle('energy_barrier', l, z);
        });
        Obs.spawnToken(openLane, z, light);
      }
      return 275;
    }
  }

  return {
    load(lvl) {
      currentLevel = lvl;
      Obs.reset();
      wind = { active: false, timer: 4.5, direction: 1 };

      if (lvl === 1) {
        totalDistance = 3600;
        checkpoints = [{ id: 1, dist: 2100, solved: false }];
        nextSpawnDist = 520;
      } else {
        totalDistance = 5200;
        checkpoints = [
          { id: 1, dist: 1750, solved: false },
          { id: 2, dist: 3550, solved: false }
        ];
        nextSpawnDist = 480;
      }
    },

    getLevel() {
      return currentLevel;
    },

    getTotalDistance() {
      return totalDistance;
    },

    getCheckpoints() {
      return checkpoints;
    },

    getWind() {
      return wind;
    },

    getTutorialHint(dist) {
      if (currentLevel !== 1) return '';
      if (dist < 650) return 'Welcome to the Cloud Temple! Use A / D or Left / Right to switch lanes.';
      if (dist < 1200) return 'Jump over broken bridges with W / Up Arrow!';
      if (dist < 1750) return 'Slide under hanging chains with S / Down Arrow!';
      if (dist < 2200) return 'Approaching Interferometer Checkpoint — get ready to cancel the wave!';
      return 'Gate unlocked! Run through the Ancient Temple Gate!';
    },

    update(dt, distance) {
      // Spawn obstacles ahead
      if (distance + 900 >= nextSpawnDist && distance + 900 < totalDistance - 350) {
        const step = spawnPattern(currentLevel, distance);
        nextSpawnDist += step;
      }

      // Wind gusts in Level 2
      if (currentLevel === 2) {
        wind.timer -= dt;
        if (!wind.active && wind.timer <= 0) {
          wind.active = true;
          wind.timer = 2.6;
          wind.direction = Math.random() < 0.5 ? -1 : 1;
        } else if (wind.active && wind.timer <= 0) {
          wind.active = false;
          wind.timer = 5.5;
        }
      }
    }
  };
})();
