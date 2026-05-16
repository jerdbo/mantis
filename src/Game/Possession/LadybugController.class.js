import * as THREE from 'three';

const SPEED = 1.8;
const WORLD_BOUND = 15;

export default class LadybugController {
  constructor() {
    this.attached = false;
    this.paused = false;
    this.keys = { w: false, a: false, s: false, d: false };

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._move = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);

    this._onKeyDown = (e) => this.handleKey(e, true);
    this._onKeyUp = (e) => this.handleKey(e, false);
  }

  attach() {
    if (this.attached) return;
    this.attached = true;
    this.paused = false;
    this.resetKeys();
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('keyup', this._onKeyUp);
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;
    document.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('keyup', this._onKeyUp);
    this.resetKeys();
  }

  pause() {
    this.paused = true;
    this.resetKeys();
  }

  resume() {
    this.paused = false;
    this.resetKeys();
  }

  resetKeys() {
    this.keys.w = false;
    this.keys.a = false;
    this.keys.s = false;
    this.keys.d = false;
  }

  handleKey(event, down) {
    if (!this.attached) return;
    const k = event.key;
    const lk = k.toLowerCase();
    let mapped = null;
    if (lk === 'w' || lk === 'a' || lk === 's' || lk === 'd') {
      mapped = lk;
    } else if (k === 'ArrowUp') mapped = 'w';
    else if (k === 'ArrowDown') mapped = 's';
    else if (k === 'ArrowLeft') mapped = 'a';
    else if (k === 'ArrowRight') mapped = 'd';
    if (mapped) {
      this.keys[mapped] = down;
      event.preventDefault();
    }
  }

  update(delta, camera, ladybug) {
    if (!this.attached || this.paused) return;

    camera.getWorldDirection(this._forward);
    this._forward.y = 0;
    if (this._forward.lengthSq() < 1e-6) return;
    this._forward.normalize();

    this._right.crossVectors(this._forward, this._up).normalize();

    const fwdAxis =
      (this.keys.w ? 1 : 0) + (this.keys.s ? -1 : 0);
    const rightAxis =
      (this.keys.d ? 1 : 0) + (this.keys.a ? -1 : 0);

    if (fwdAxis === 0 && rightAxis === 0) return;

    this._move.set(0, 0, 0);
    this._move.addScaledVector(this._forward, fwdAxis);
    this._move.addScaledVector(this._right, rightAxis);
    this._move.normalize().multiplyScalar(SPEED * delta);

    const newX = THREE.MathUtils.clamp(
      ladybug.group.position.x + this._move.x,
      -WORLD_BOUND,
      WORLD_BOUND
    );
    const newZ = THREE.MathUtils.clamp(
      ladybug.group.position.z + this._move.z,
      -WORLD_BOUND,
      WORLD_BOUND
    );

    ladybug.setGroundPosition(newX, newZ);
  }
}
