import * as THREE from 'three';
import Game from '../Game.class.js';
import FirstPersonLook from './FirstPersonLook.class.js';

export const PossessionState = {
  OBSERVER: 'observer',
  TRANSITIONING_IN: 'transitioning_in',
  POSSESSED: 'possessed',
  TRANSITIONING_OUT: 'transitioning_out',
};

export default class PossessionManager {
  constructor(ladybug, hint) {
    this.game = Game.getInstance();
    this.canvas = this.game.canvas;
    this.camera = this.game.camera;
    this.ladybug = ladybug;
    this.hint = hint;

    this.state = PossessionState.OBSERVER;
    this.savedObserverPosition = new THREE.Vector3();
    this.savedObserverTarget = new THREE.Vector3();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.firstPersonLook = new FirstPersonLook();
    this.disposed = false;
    this.savedFov = this.camera.cameraInstance.fov;

    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerDown = (e) => this.handlePointerDown(e);
    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onVisibility = () => this.handleVisibility();

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  setState(s) {
    this.state = s;
  }

  updatePointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  raycastLadybug() {
    this.raycaster.setFromCamera(this.pointer, this.camera.cameraInstance);
    const target = this.ladybug.getRaycastTarget();
    const hits = this.raycaster.intersectObject(target, false);
    return hits.length > 0;
  }

  handlePointerMove(event) {
    if (this.state !== PossessionState.OBSERVER) return;
    this.updatePointer(event);
    const hit = this.raycastLadybug();
    this.ladybug.setHovered(hit);
    if (hit) {
      this.hint.showHoverTooltip(event.clientX, event.clientY);
      this.canvas.style.cursor = 'pointer';
    } else {
      this.hint.hideHoverTooltip();
      this.canvas.style.cursor = '';
    }
  }

  handlePointerDown(event) {
    if (this.state !== PossessionState.OBSERVER) return;
    this.updatePointer(event);
    if (!this.raycastLadybug()) return;
    this.beginPossession();
  }

  beginPossession() {
    this.savedObserverPosition.copy(this.camera.cameraInstance.position);
    this.savedObserverTarget.copy(this.camera.controls.target);
    this.savedFov = this.camera.cameraInstance.fov;

    this.setState(PossessionState.TRANSITIONING_IN);
    this.camera.controls.enabled = false;
    this.hint.hideHoverTooltip();
    this.ladybug.setHovered(false);
    this.canvas.style.cursor = '';

    this.camera.tweenTo({
      position: this.ladybug.getEyePosition(),
      lookAt: this.ladybug.getLookTarget(),
      fov: 60,
      duration: 1.2,
      onComplete: () => {
        if (this.disposed) return;
        this.setState(PossessionState.POSSESSED);
        this.firstPersonLook.attach(this.camera.cameraInstance);
        this.hint.showExitBanner();
      },
    });
  }

  handleKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (this.state !== PossessionState.POSSESSED) return;
    this.endPossession();
  }

  handleVisibility() {
    if (this.state !== PossessionState.POSSESSED) return;
    if (document.visibilityState === 'visible') {
      this.firstPersonLook.resume();
    } else {
      this.firstPersonLook.pause();
    }
  }

  endPossession() {
    this.setState(PossessionState.TRANSITIONING_OUT);
    this.firstPersonLook.detach();
    this.hint.hideExitBanner();

    this.camera.tweenTo({
      position: this.savedObserverPosition,
      lookAt: this.savedObserverTarget,
      fov: this.savedFov,
      duration: 0.8,
      onComplete: () => {
        if (this.disposed) return;
        this.setState(PossessionState.OBSERVER);
        this.camera.controls.target.copy(this.savedObserverTarget);
        this.camera.controls.enabled = true;
        this.camera.controls.update();
      },
    });
  }

  dispose() {
    this.disposed = true;
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    document.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.firstPersonLook.detach();
    this.camera.cancelTween?.();
    this.camera.controls.enabled = true;
  }
}
