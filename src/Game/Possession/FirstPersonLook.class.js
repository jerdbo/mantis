import * as THREE from 'three';

export default class FirstPersonLook {
  constructor() {
    this.camera = null;
    this.attached = false;
    this.usePointerLock = true;
    this.locked = false;

    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.minPitch = (-80 * Math.PI) / 180;
    this.maxPitch = (80 * Math.PI) / 180;
    this.sensitivity = 0.0022;

    this._onMouseMove = (e) => this.handleMouseMove(e);
    this._onPointerLockChange = () => {
      this.locked = document.pointerLockElement === document.body;
    };
    this._onPointerLockError = () => {
      this.usePointerLock = false;
      this.locked = false;
    };
  }

  attach(camera) {
    if (this.attached) return;
    this.camera = camera;
    this.euler.setFromQuaternion(camera.quaternion);
    this.attached = true;

    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('pointerlockerror', this._onPointerLockError);

    if (this.usePointerLock) {
      try {
        document.body.requestPointerLock();
      } catch (e) {
        this.usePointerLock = false;
      }
    }
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;

    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    document.removeEventListener('pointerlockerror', this._onPointerLockError);

    if (this.locked) {
      try {
        document.exitPointerLock();
      } catch (e) {
        // ignore
      }
    }
    this.locked = false;
  }

  handleMouseMove(event) {
    if (!this.attached || !this.camera) return;
    if (this.usePointerLock && !this.locked) return;

    const dx = event.movementX || 0;
    const dy = event.movementY || 0;

    this.euler.y -= dx * this.sensitivity;
    this.euler.x -= dy * this.sensitivity;
    this.euler.x = Math.max(this.minPitch, Math.min(this.maxPitch, this.euler.x));

    this.camera.quaternion.setFromEuler(this.euler);
  }

  setYaw(value) {
    this.euler.y = value;
    this.euler.x = 0;
    if (this.camera) {
      this.camera.quaternion.setFromEuler(this.euler);
    }
  }

  syncFromCamera() {
    if (this.camera) {
      this.euler.setFromQuaternion(this.camera.quaternion);
    }
  }

  pause() {
    document.removeEventListener('mousemove', this._onMouseMove);
    if (this.locked) {
      try {
        document.exitPointerLock();
      } catch (e) {
        // ignore
      }
    }
  }

  resume() {
    if (!this.attached) return;
    document.addEventListener('mousemove', this._onMouseMove);
    if (this.usePointerLock && !this.locked) {
      try {
        document.body.requestPointerLock();
      } catch (e) {
        // ignore
      }
    }
  }
}
