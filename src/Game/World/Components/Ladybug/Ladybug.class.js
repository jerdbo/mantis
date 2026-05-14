import * as THREE from 'three';
import Game from '../../../Game.class.js';

export default class Ladybug {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    this.diameter = 0.4;
    this.position = new THREE.Vector3(-7.0, 0.2, 1.5);
    this.forward = new THREE.Vector3(0, 0, 1);

    this.group = new THREE.Group();
    this.group.name = 'Ladybug';
    this.group.userData.type = 'insect';
    this.group.userData.insectType = 'ladybug';

    this.buildMesh();

    this.group.position.copy(this.position);
    this.group.lookAt(this.position.clone().add(this.forward));
    this.scene.add(this.group);

    this.hovered = false;
  }

  buildMesh() {
    const r = this.diameter / 2;

    const bodyGeo = new THREE.SphereGeometry(
      r, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2
    );
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0xc41e3a,
      roughness: 0.4,
      metalness: 0.05,
      emissive: 0x000000,
    });
    this.bodyMesh = new THREE.Mesh(bodyGeo, this.bodyMat);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;
    this.group.add(this.bodyMesh);

    const lineGeo = new THREE.BoxGeometry(r * 0.04, r * 0.5, this.diameter);
    const blackMat = new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.6,
    });
    const line = new THREE.Mesh(lineGeo, blackMat);
    line.position.y = r * 0.25;
    this.group.add(line);

    const spotGeo = new THREE.SphereGeometry(r * 0.12, 12, 8);
    const spotPositions = [
      [ 0.45,  0.55, -0.20],
      [-0.45,  0.55, -0.20],
      [ 0.55,  0.30,  0.30],
      [-0.55,  0.30,  0.30],
      [ 0.20,  0.65,  0.35],
      [-0.20,  0.65,  0.35],
    ];
    spotPositions.forEach(([x, y, z]) => {
      const spot = new THREE.Mesh(spotGeo, blackMat);
      spot.position.set(x * r, y * r, z * r);
      this.group.add(spot);
    });

    const headGeo = new THREE.SphereGeometry(r * 0.42, 16, 12);
    const head = new THREE.Mesh(headGeo, blackMat);
    head.position.set(0, r * 0.20, r * 0.95);
    this.group.add(head);
  }

  setHovered(value) {
    if (this.hovered === value) return;
    this.hovered = value;
    this.bodyMat.emissive.setHex(value ? 0x441100 : 0x000000);
  }

  getEyePosition() {
    const offset = new THREE.Vector3(0, this.diameter * 0.45, this.diameter * 0.55);
    offset.applyQuaternion(this.group.quaternion);
    return this.group.position.clone().add(offset);
  }

  getLookTarget() {
    const offset = new THREE.Vector3(0, this.diameter * 0.3, this.diameter * 4);
    offset.applyQuaternion(this.group.quaternion);
    return this.group.position.clone().add(offset);
  }

  getRaycastTarget() {
    return this.bodyMesh;
  }

  setGroundPosition(x, z) {
    this.group.position.set(x, this.position.y, z);
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
  }
}
