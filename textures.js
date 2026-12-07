import * as THREE from 'three';

export function createStoneTextures() {
  const size = 256;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dctx = diffCanvas.getContext('2d');

  // Base stone color
  dctx.fillStyle = '#475569';
  dctx.fillRect(0, 0, size, size);

  // Subtle stone grain & masonry blocks
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 55 + Math.floor(Math.random() * 45);
    dctx.fillStyle = `rgba(${v}, ${v + 10}, ${v + 24}, 0.35)`;
    dctx.fillRect(x, y, 3, 3);
  }

  dctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  dctx.lineWidth = 3;
  for (let y = 0; y < size; y += 64) {
    dctx.beginPath();
    dctx.moveTo(0, y);
    dctx.lineTo(size, y);
    dctx.stroke();
    const offset = (y / 64) % 2 === 0 ? 0 : 64;
    for (let x = offset; x < size; x += 128) {
      dctx.beginPath();
      dctx.moveTo(x, y);
      dctx.lineTo(x, y + 64);
      dctx.stroke();
    }
  }

  const diffuse = new THREE.CanvasTexture(diffCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.wrapS = THREE.RepeatWrapping;
  diffuse.wrapT = THREE.RepeatWrapping;
  diffuse.repeat.set(2, 16);

  const bump = new THREE.CanvasTexture(diffCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 16);

  return { diffuse, bump };
}
