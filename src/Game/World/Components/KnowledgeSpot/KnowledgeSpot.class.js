import * as THREE from 'three';
import Game from '../../../Game.class.js';

export default class KnowledgeSpot {
  constructor({ position, color, insectId }) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    this.position = position.clone();
    this.color = color;
    this.insectId = insectId;
    this.radius = 0.6;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this.group.userData.type = 'knowledge-spot';
    this.group.userData.insectId = insectId;

    const ringGeo = new THREE.RingGeometry(this.radius * 0.8, this.radius, 48);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: this.color,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.05;
    this.group.add(this.ring);

    const innerGeo = new THREE.CircleGeometry(this.radius * 0.78, 32);
    this.innerMat = new THREE.MeshBasicMaterial({
      color: this.color,
      transparent: true,
      opacity: 0.18,
    });
    this.inner = new THREE.Mesh(innerGeo, this.innerMat);
    this.inner.rotation.x = -Math.PI / 2;
    this.inner.position.y = 0.04;
    this.group.add(this.inner);

    this.light = new THREE.PointLight(this.color, 1.5, 3);
    this.light.position.y = 0.5;
    this.group.add(this.light);

    this.baselineRingOpacity = 0.55;
    this.baselineInnerOpacity = 0.18;
    this.baselineLightIntensity = 1.5;
    this.unlocked = false;

    this.scene.add(this.group);

    this.phase = Math.random() * Math.PI * 2;
  }

  getPosition() {
    return this.position;
  }

  setUnlocked(value) {
    if (this.unlocked === value) return;
    this.unlocked = value;
    if (value) {
      this.ringMat.opacity = 0.22;
      this.innerMat.opacity = 0.08;
      this.light.intensity = 0.7;
    } else {
      this.ringMat.opacity = this.baselineRingOpacity;
      this.innerMat.opacity = this.baselineInnerOpacity;
      this.light.intensity = this.baselineLightIntensity;
    }
  }

  update(elapsedTime) {
    this.ring.rotation.z = elapsedTime * 0.6;
    const bob = Math.sin(elapsedTime * 1.5 + this.phase) * 0.06;
    this.ring.position.y = 0.05 + bob;
    this.inner.position.y = 0.04 + bob;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
  }
}
