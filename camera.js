import * as THREE from 'three';

export function createThirdPersonCamera() {
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 450);

  // Target anchor (where the future player character will stand)
  const target = new THREE.Vector3(0, 1.2, 0);
  const offset = new THREE.Vector3(0, 3.6, 8.5);
  let yawOffset = 0;
  let pitchOffset = 0;

  const keys = { forward: false, backward: false, left: false, right: false };
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  window.addEventListener('keydown', (e) => {
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.forward = true;
    if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keys.backward = true;
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keys.forward = false;
    if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keys.backward = false;
    if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keys.right = false;
  });

  window.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    yawOffset = Math.max(-0.55, Math.min(0.55, yawOffset - dx * 0.004));
    pitchOffset = Math.max(-0.25, Math.min(0.35, pitchOffset - dy * 0.003));
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });

  camera.position.copy(target).add(offset);
  camera.lookAt(0, 1.8, -18);

  return {
    camera,
    target,
    update(dt) {
      const moveSpeed = 16;
      if (keys.forward) target.z -= moveSpeed * dt;
      if (keys.backward) target.z += moveSpeed * dt;
      if (keys.left) target.x -= 9 * dt;
      if (keys.right) target.x += 9 * dt;

      // Keep within temple pathway bounds for Phase 1 preview
      target.x = Math.max(-4.5, Math.min(4.5, target.x));
      target.z = Math.max(-115, Math.min(12, target.z));

      const desiredPos = new THREE.Vector3(
        target.x + offset.x + Math.sin(yawOffset) * 5,
        target.y + offset.y + pitchOffset * 4,
        target.z + offset.z
      );

      camera.position.lerp(desiredPos, Math.min(1, dt * 8));

      const lookTarget = new THREE.Vector3(
        target.x - Math.sin(yawOffset) * 8,
        target.y + 1.2 - pitchOffset * 3,
        target.z - 22
      );
      camera.lookAt(lookTarget);
    }
  };
}
