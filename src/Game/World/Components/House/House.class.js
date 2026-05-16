import * as THREE from 'three';
import Game from '../../../Game.class.js';

export default class House {
  constructor({
    position,
    rotation = 0,
    bodyColor = 0x8b6f47,
    roofColor = 0x5c3e2a,
    doorColor = 0x3d2817,
    windowColor = 0xffd966,
    bodySize = { w: 1.5, h: 1.2, d: 1.4 },
    roofHeight = 0.8,
  } = {}) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    this.position = position.clone();
    this.rotation = rotation;
    this.bodySize = bodySize;
    this.roofHeight = roofHeight;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotation;
    this.group.userData.type = 'house';

    this.bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.75,
      metalness: 0.0,
    });
    this.roofMat = new THREE.MeshStandardMaterial({
      color: roofColor,
      roughness: 0.6,
      metalness: 0.0,
    });
    this.doorMat = new THREE.MeshStandardMaterial({
      color: doorColor,
      roughness: 0.8,
    });
    this.windowMat = new THREE.MeshStandardMaterial({
      color: windowColor,
      roughness: 0.3,
      emissive: windowColor,
      emissiveIntensity: 0.35,
    });

    const { w, h, d } = bodySize;

    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    this.body = new THREE.Mesh(bodyGeo, this.bodyMat);
    this.body.position.y = h / 2;
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    this.group.add(this.body);

    const roofRadius = Math.max(w, d) * 0.72;
    const roofGeo = new THREE.ConeGeometry(roofRadius, roofHeight, 4);
    this.roof = new THREE.Mesh(roofGeo, this.roofMat);
    this.roof.position.y = h + roofHeight / 2;
    this.roof.rotation.y = Math.PI / 4;
    this.roof.castShadow = true;
    this.roof.receiveShadow = true;
    this.group.add(this.roof);

    const doorW = 0.32;
    const doorH = 0.65;
    const doorGeo = new THREE.BoxGeometry(doorW, doorH, 0.06);
    this.door = new THREE.Mesh(doorGeo, this.doorMat);
    this.door.position.set(0, doorH / 2, d / 2 + 0.03);
    this.door.castShadow = true;
    this.group.add(this.door);

    const winSize = 0.34;
    const winGeo = new THREE.BoxGeometry(0.05, winSize, winSize);
    this.window = new THREE.Mesh(winGeo, this.windowMat);
    this.window.position.set(w / 2 + 0.025, h * 0.6, 0);
    this.group.add(this.window);

    this.scene.add(this.group);
  }

  getPosition() {
    return this.position;
  }

  getDoorWorldPosition() {
    const local = new THREE.Vector3(0, 0.3, this.bodySize.d / 2 + 0.5);
    return local.applyMatrix4(this.group.matrixWorld);
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
  }
}
