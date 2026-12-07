window.G1456 = window.G1456 || {};

window.G1456.InputManager = class InputManager {
  constructor(scene) {
    this.scene = scene;
    this.keys = scene.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      r: Phaser.Input.Keyboard.KeyCodes.R,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC
    });

    this.touchState = { left: false, right: false, jump: false, slide: false };
    this._bindTouch();
  }

  _bindTouch() {
    const bindBtn = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.touchState[prop] = true;
      });
      el.addEventListener('touchend', (e) => {
        e.preventDefault();
        this.touchState[prop] = false;
      });
    };
    bindBtn('btn-left', 'left');
    bindBtn('btn-right', 'right');
    bindBtn('btn-jump', 'jump');
    bindBtn('btn-slide', 'slide');
  }

  _getPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    return pads && pads[0] ? pads[0] : null;
  }

  isLeft() {
    const pad = this._getPad();
    const padLeft = pad && (pad.axes[0] < -0.3 || (pad.buttons[14] && pad.buttons[14].pressed));
    return this.keys.left.isDown || this.keys.a.isDown || this.touchState.left || !!padLeft;
  }

  isRight() {
    const pad = this._getPad();
    const padRight = pad && (pad.axes[0] > 0.3 || (pad.buttons[15] && pad.buttons[15].pressed));
    return this.keys.right.isDown || this.keys.d.isDown || this.touchState.right || !!padRight;
  }

  isJumpJustPressed() {
    const pad = this._getPad();
    const padJump = pad && pad.buttons[0] && pad.buttons[0].pressed;
    return (
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      this.touchState.jump ||
      !!padJump
    );
  }

  isJumpHeld() {
    const pad = this._getPad();
    const padJump = pad && pad.buttons[0] && pad.buttons[0].pressed;
    return (
      this.keys.w.isDown ||
      this.keys.up.isDown ||
      this.keys.space.isDown ||
      this.touchState.jump ||
      !!padJump
    );
  }

  isSlideDown() {
    return this.keys.s.isDown || this.keys.down.isDown || this.touchState.slide;
  }

  isRestartJustPressed() {
    return Phaser.Input.Keyboard.JustDown(this.keys.r);
  }

  isPauseJustPressed() {
    return Phaser.Input.Keyboard.JustDown(this.keys.esc);
  }
};
