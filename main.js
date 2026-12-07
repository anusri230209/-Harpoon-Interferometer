import * as THREE from 'three';
import { createThirdPersonCamera } from './camera.js';
import { createRendererSystem } from './renderer.js';
import { createFloatingTempleEnvironment } from './environment.js';

const container = document.getElementById('viewport-3d');
const qualitySelect = document.getElementById('quality-select');
const fpsEl = document.getElementById('fps-counter');

const scene = new THREE.Scene();
const camSystem = createThirdPersonCamera();
const rendererSystem = createRendererSystem(container, scene, camSystem.camera);
const envSystem = createFloatingTempleEnvironment(scene);

// Quality toggle for RTX 2050 / 8GB RAM optimization
qualitySelect.addEventListener('change', (e) => {
  rendererSystem.applyQuality(e.target.value);
});

window.addEventListener('resize', () => {
  rendererSystem.resize();
});

let lastTime = performance.now();
let elapsed = 0;
let frameCount = 0;
let fpsTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  // FPS counter
  frameCount++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    const fps = Math.round(frameCount / fpsTimer);
    fpsEl.textContent = `${fps} FPS`;
    fpsEl.style.color = fps >= 50 ? '#2ed573' : fps >= 30 ? '#f6b93b' : '#ff6b6b';
    frameCount = 0;
    fpsTimer = 0;
  }

  camSystem.update(dt);
  envSystem.update(elapsed, dt);
  rendererSystem.render();
}

requestAnimationFrame(animate);
