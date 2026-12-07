import * as THREE from 'three';
import { createStoneTextures } from './textures.js';

export function createFloatingTempleEnvironment(scene) {
  // Atmospheric sky & fog
  scene.background = new THREE.Color(0x162b4d);
  scene.fog = new THREE.FogExp2(0x1b355c, 0.0068);

  // Lighting: Hemisphere ambient + Directional sunlight
  const hemiLight = new THREE.HemisphereLight(0x8ecae6, 0x1e293b, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
  sunLight.position.set(28, 45, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 140;
  const d = 45;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const { diffuse: stoneDiffuse, bump: stoneBump } = createStoneTextures();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneDiffuse,
    bumpMap: stoneBump,
    bumpScale: 0.08,
    roughness: 0.82,
    metalness: 0.08
  });

  const darkRockMat = new THREE.MeshStandardMaterial({
    color: 0x263245,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6b93b,
    roughness: 0.32,
    metalness: 0.78
  });

  const energyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });

  // 1. Stone Running Pathway (3 lanes, z = 18 to -130)
  const pathGeo = new THREE.BoxGeometry(9.6, 0.9, 150);
  const pathMesh = new THREE.Mesh(pathGeo, stoneMat);
  pathMesh.position.set(0, -0.45, -56);
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);

  // Glowing cyan energy channels along pathway edges
  const channelGeo = new THREE.BoxGeometry(0.28, 0.14, 150);
  [-4.65, 4.65].forEach((x) => {
    const ch = new THREE.Mesh(channelGeo, energyMat);
    ch.position.set(x, 0.05, -56);
    scene.add(ch);
  });

  // Subtle lane divider strips
  const divGeo = new THREE.BoxGeometry(0.1, 0.04, 150);
  [-1.6, 1.6].forEach((x) => {
    const div = new THREE.Mesh(divGeo, goldMat);
    div.position.set(x, 0.02, -56);
    scene.add(div);
  });

  // 2. Large Floating Island beneath the temple
  const islandGroup = new THREE.Group();
  const topPlateau = new THREE.Mesh(new THREE.CylinderGeometry(34, 28, 4, 14), darkRockMat);
  topPlateau.position.set(0, -2.5, -55);
  topPlateau.receiveShadow = true;
  islandGroup.add(topPlateau);

  const underCone = new THREE.Mesh(new THREE.ConeGeometry(28, 32, 12), darkRockMat);
  underCone.rotation.x = Math.PI;
  underCone.position.set(0, -20.5, -55);
  islandGroup.add(underCone);
  scene.add(islandGroup);

  // 3. Instanced Ancient Temple Columns
  const colCount = 24;
  const colGeo = new THREE.CylinderGeometry(0.55, 0.65, 7.5, 10);
  const colInst = new THREE.InstancedMesh(colGeo, stoneMat, colCount);
  colInst.castShadow = true;
  colInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < colCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    dummy.position.set(side * 6.2, 3.75, 10 - row * 12);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  }
  scene.add(colInst);

  // 4. Ancient Temple Gate at horizon (z = -126)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -126);
  const pillarGeo = new THREE.BoxGeometry(1.8, 11, 1.8);
  [-5.2, 5.2].forEach((x) => {
    const p = new THREE.Mesh(pillarGeo, stoneMat);
    p.position.set(x, 5.5, 0);
    p.castShadow = true;
    gateGroup.add(p);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.8, 2.4), goldMat);
  lintel.position.set(0, 11.4, 0);
  lintel.castShadow = true;
  gateGroup.add(lintel);

  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 10.2),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  portal.position.set(0, 5.1, 0);
  gateGroup.add(portal);
  scene.add(gateGroup);

  // 5. Floating Platforms
  const floatingPlatforms = [];
  const platGeo = new THREE.CylinderGeometry(3.2, 1.6, 1.8, 7);
  [
    { x: -13, y: 2.5, z: -22 },
    { x: 14, y: 4.0, z: -48 },
    { x: -15, y: 3.2, z: -78 },
    { x: 13, y: 2.2, z: -102 }
  ].forEach((cfg, idx) => {
    const mesh = new THREE.Mesh(platGeo, stoneMat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    floatingPlatforms.push({ mesh, baseY: cfg.y, phase: idx * 1.4 });
  });

  // 6. Instanced Rocks & Stylized Vegetation
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
  const rockInst = new THREE.InstancedMesh(rockGeo, darkRockMat, 18);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const rad = 14 + (i % 3) * 5;
    dummy.position.set(Math.cos(angle) * rad, -0.2, -55 + Math.sin(angle) * rad);
    const sc = 0.7 + (i % 4) * 0.4;
    dummy.scale.set(sc, sc * 0.7, sc);
    dummy.rotation.set(i, i * 0.5, 0);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  scene.add(rockInst);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1e6b52, roughness: 0.85, flatShading: true });
  const treeGeo = new THREE.ConeGeometry(1.4, 4.2, 6);
  const treeInst = new THREE.InstancedMesh(treeGeo, foliageMat, 14);
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    dummy.position.set(side * (9.5 + (i % 3) * 4), 1.8, -10 - i * 8);
    dummy.scale.set(1, 0.9 + (i % 3) * 0.25, 1);
    dummy.rotation.set(0, i, 0);
    dummy.updateMatrix();
    treeInst.setMatrixAt(i, dummy.matrix);
  }
  scene.add(treeInst);

  // 7. Distant Mountains
  const mtnGeo = new THREE.ConeGeometry(28, 52, 5);
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x16243d, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const mtn = new THREE.Mesh(mtnGeo, mtnMat);
    mtn.position.set(Math.cos(angle) * 165, -8, -55 + Math.sin(angle) * 165);
    mtn.scale.set(1 + (i % 3) * 0.4, 0.8 + (i % 4) * 0.35, 1);
    scene.add(mtn);
  }

  // 8. Animated Clouds
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 1,
    transparent: true,
    opacity: 0.42
  });
  const cloudGeo = new THREE.SphereGeometry(4.5, 8, 6);
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Mesh(cloudGeo, cloudMat);
    c.scale.set(2.4, 0.65, 1.3);
    c.position.set(-90 + Math.random() * 180, 12 + Math.random() * 18, -20 - Math.random() * 140);
    scene.add(c);
    clouds.push({ mesh: c, speed: 1.5 + Math.random() * 2.5 });
  }

  // 9. Floating Sky-Whale Silhouettes
  const whales = [];
  const whaleMat = new THREE.MeshStandardMaterial({
    color: 0x3b6ea5,
    roughness: 0.6,
    transparent: true,
    opacity: 0.72
  });
  for (let i = 0; i < 2; i++) {
    const wGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), whaleMat);
    body.scale.set(3.4, 0.85, 1.1);
    wGroup.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.5, 4), whaleMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-10.5, 0, 0);
    wGroup.add(tail);

    wGroup.position.set(-80 + i * 70, 22 + i * 10, -70 - i * 40);
    scene.add(wGroup);
    whales.push({ group: wGroup, speed: 4.5 + i * 1.5, phase: i * 2 });
  }

  return {
    sunLight,
    update(time, dt) {
      floatingPlatforms.forEach((fp) => {
        fp.mesh.position.y = fp.baseY + Math.sin(time * 1.3 + fp.phase) * 0.45;
      });
      clouds.forEach((c) => {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 110) c.mesh.position.x = -110;
      });
      whales.forEach((w) => {
        w.group.position.x += w.speed * dt;
        w.group.position.y += Math.sin(time * 1.1 + w.phase) * 0.015;
        if (w.group.position.x > 115) w.group.position.x = -115;
      });
    }
  };
}
