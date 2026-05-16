import * as THREE from 'three';
import Game from '../../../Game.class.js';

export default class Interior {
  constructor({
    id,
    position,
    size = { w: 3, h: 2.5, d: 3 },
    wallColor = 0xa68762,
    floorColor = 0x6f5538,
    lightColor = 0xffcc88,
    lightIntensity = 1.8,
    propType = 'shelf',
  } = {}) {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    this.id = id;
    this.position = position.clone();
    this.size = size;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this.group.userData.type = 'interior';
    this.group.userData.interiorId = id;

    const { w, h, d } = size;

    const wallMat = new THREE.MeshStandardMaterial({
      color: wallColor,
      roughness: 0.85,
      side: THREE.BackSide,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorColor,
      roughness: 0.95,
    });

    const roomGeo = new THREE.BoxGeometry(w, h, d);
    const room = new THREE.Mesh(roomGeo, wallMat);
    room.position.y = h / 2;
    room.receiveShadow = true;
    this.group.add(room);

    const floorGeo = new THREE.PlaneGeometry(w, d);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    floor.receiveShadow = true;
    this.group.add(floor);

    const light = new THREE.PointLight(lightColor, lightIntensity, w * 2);
    light.position.set(0, h - 0.4, 0);
    light.castShadow = false;
    this.group.add(light);

    this.buildProp(propType, w, d);

    this.scene.add(this.group);
  }

  buildProp(type, w, d) {
    if (type === 'shelf') {
      const shelfMat = new THREE.MeshStandardMaterial({ color: 0x6a4d2c, roughness: 0.7 });
      const jarMat = new THREE.MeshStandardMaterial({ color: 0x88a8b8, roughness: 0.2, transparent: true, opacity: 0.6 });
      for (let i = 0; i < 3; i++) {
        const shelf = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.05, 0.3),
          shelfMat
        );
        shelf.position.set(-w / 2 + 0.18, 0.6 + i * 0.55, -d / 2 + 0.18);
        shelf.castShadow = true;
        shelf.receiveShadow = true;
        this.group.add(shelf);

        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16),
          jarMat
        );
        jar.position.set(shelf.position.x, shelf.position.y + 0.13, shelf.position.z);
        jar.castShadow = true;
        this.group.add(jar);
      }
    } else if (type === 'barrel') {
      const barrelMat = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.8 });
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.4, 0.7, 14),
        barrelMat
      );
      barrel.position.set(w / 2 - 0.5, 0.35, -d / 2 + 0.5);
      barrel.castShadow = true;
      barrel.receiveShadow = true;
      this.group.add(barrel);
    }
  }

  getSpawnPosition() {
    return new THREE.Vector3(this.position.x, 0.6, this.position.z);
  }

  getId() {
    return this.id;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
  }
}
