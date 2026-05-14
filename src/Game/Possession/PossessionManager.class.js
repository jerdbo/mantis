import * as THREE from 'three';
import Game from '../Game.class.js';
import FirstPersonLook from './FirstPersonLook.class.js';
import LadybugController from './LadybugController.class.js';
import insectsData from '../../../docs/insects.json';

export const PossessionState = {
  OBSERVER: 'observer',
  TRANSITIONING_IN: 'transitioning_in',
  POSSESSED: 'possessed',
  TRANSITIONING_OUT: 'transitioning_out',
};

export const PossessionSubState = {
  WALKING: 'walking',
  READING_CARD: 'reading_card',
};

export default class PossessionManager {
  constructor(ladybug, hint, knowledgeSpotManager, infoCard) {
    this.game = Game.getInstance();
    this.canvas = this.game.canvas;
    this.camera = this.game.camera;
    this.ladybug = ladybug;
    this.hint = hint;
    this.knowledgeSpotManager = knowledgeSpotManager;
    this.infoCard = infoCard;

    this.state = PossessionState.OBSERVER;
    this.subState = PossessionSubState.WALKING;
    this.savedObserverPosition = new THREE.Vector3();
    this.savedObserverTarget = new THREE.Vector3();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.firstPersonLook = new FirstPersonLook();
    this.ladybugController = new LadybugController();
    this.disposed = false;
    this.savedFov = this.camera.cameraInstance.fov;

    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerDown = (e) => this.handlePointerDown(e);
    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onVisibility = () => this.handleVisibility();
    this._onSpotEnter = (spot) => this.handleSpotEnter(spot);
    this._onCardClose = () => this.handleCardClose();

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('visibilitychange', this._onVisibility);
    this.knowledgeSpotManager.on('enter', this._onSpotEnter);
    this.infoCard.on('close', this._onCardClose);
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
    this.subState = PossessionSubState.WALKING;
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
        this.ladybugController.attach();
        this.hint.showExitBanner();
      },
    });
  }

  handleKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (this.state !== PossessionState.POSSESSED) return;
    if (this.subState === PossessionSubState.READING_CARD) {
      this.infoCard.hide();
      this.handleCardClose();
      return;
    }
    this.endPossession();
  }

  handleSpotEnter(spot) {
    if (this.state !== PossessionState.POSSESSED) return;
    if (this.subState !== PossessionSubState.WALKING) return;
    const insect = insectsData.insects.find((i) => i.id === spot.insectId);
    if (!insect) return;
    this.subState = PossessionSubState.READING_CARD;
    this.ladybugController.pause();
    this.firstPersonLook.pause();
    this.infoCard.show(insect);
  }

  handleCardClose() {
    if (this.subState !== PossessionSubState.READING_CARD) return;
    this.subState = PossessionSubState.WALKING;
    this.ladybugController.resume();
    this.firstPersonLook.resume();
  }

  handleVisibility() {
    if (this.state !== PossessionState.POSSESSED) return;
    if (document.visibilityState === 'visible') {
      if (this.subState === PossessionSubState.WALKING) {
        this.firstPersonLook.resume();
        this.ladybugController.resume();
      }
    } else {
      this.firstPersonLook.pause();
      this.ladybugController.pause();
    }
  }

  endPossession() {
    this.setState(PossessionState.TRANSITIONING_OUT);
    this.firstPersonLook.detach();
    this.ladybugController.detach();
    if (this.subState === PossessionSubState.READING_CARD) {
      this.infoCard.hide();
    }
    this.subState = PossessionSubState.WALKING;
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

  update(delta) {
    if (this.state !== PossessionState.POSSESSED) return;
    if (this.subState === PossessionSubState.WALKING) {
      this.ladybugController.update(
        delta,
        this.camera.cameraInstance,
        this.ladybug
      );
      this.camera.cameraInstance.position.copy(this.ladybug.getEyePosition());
    }
  }

  dispose() {
    this.disposed = true;
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    document.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.knowledgeSpotManager.off('enter');
    this.infoCard.off('close');
    this.firstPersonLook.detach();
    this.ladybugController.detach();
    this.camera.cancelTween?.();
    this.camera.controls.enabled = true;
  }
}
