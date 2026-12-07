window.Game = window.Game || {};

window.Game.Audio = (() => {
  let ctx = null;
  let muted = false;
  let masterVol = 0.8;
  let musicVol = 0.45;
  let sfxVol = 0.85;
  let musicTimer = null;
  let musicStep = 0;

  const SCALE = [220, 261.63, 293.66, 329.63, 392.0, 440.0];

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', baseGain = 0.12, slideTo = null, isMusic = false) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const vol = baseGain * masterVol * (isMusic ? musicVol : sfxVol);
    if (vol <= 0.001) return;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + duration);
    }
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  }

  function startMusic() {
    if (musicTimer) return;
    ensureCtx();
    musicTimer = setInterval(() => {
      if (muted || masterVol * musicVol <= 0.01) return;
      const note = SCALE[musicStep % SCALE.length];
      musicStep++;
      playTone(note, 0.85, 'sine', 0.06, null, true);
    }, 950);
  }

  return {
    startMusic,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    getSettings: () => ({ muted, masterVol, musicVol, sfxVol }),
    setMasterVolume: (v) => { masterVol = Math.max(0, Math.min(1, v)); },
    setMusicVolume: (v) => { musicVol = Math.max(0, Math.min(1, v)); },
    setSfxVolume: (v) => { sfxVol = Math.max(0, Math.min(1, v)); },
    uiClick: () => { startMusic(); playTone(520, 0.05, 'sine', 0.08); },
    jump: () => { startMusic(); playTone(240, 0.18, 'triangle', 0.14, 520); },
    land: () => playTone(120, 0.08, 'sine', 0.09, 75),
    slide: () => playTone(180, 0.16, 'sawtooth', 0.08, 95),
    token: () => playTone(660, 0.11, 'sine', 0.11, 990),
    hit: () => playTone(130, 0.28, 'sawtooth', 0.18, 45),
    winch: () => playTone(320, 0.07, 'square', 0.07, 420),
    sync: () => playTone(440, 0.22, 'triangle', 0.12, 880),
    gate: () => playTone(220, 0.45, 'triangle', 0.15, 660)
  };
})();
