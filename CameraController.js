window.G1456 = window.G1456 || {};

window.G1456.CameraController = class CameraController {
  constructor(scene, worldWidth, worldHeight) {
    this.cam = scene.cameras.main;
    this.cam.setBounds(0, 0, worldWidth, worldHeight);
  }

  follow(target) {
    // Smooth follow with slight lookahead offset
    this.cam.startFollow(target, true, 0.09, 0.09, -120, 40);
  }
};
