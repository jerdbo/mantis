import * as THREE from 'three';
import EventEmitter from '../../../Utils/EventEmitter.class.js';
import KnowledgeSpot from './KnowledgeSpot.class.js';

const TRIGGER_RADIUS = 1.5;
const HYSTERESIS = 0.3;

const SPOT_DEFS = [
  { position: new THREE.Vector3(-5, 0, 4), color: 0xff6b35, insectId: 'monarch-butterfly' },
  { position: new THREE.Vector3(3, 0, -3), color: 0x00d4aa, insectId: 'jewel-beetle' },
  { position: new THREE.Vector3(-3, 0, -7), color: 0xff85b8, insectId: 'orchid-mantis' },
  { position: new THREE.Vector3(2.5, 0, -7.5), color: 0xffc857, insectId: 'forest-camp' },
];

export default class KnowledgeSpotManager extends EventEmitter {
  constructor() {
    super();
    this.spots = SPOT_DEFS.map((def) => {
      const spot = new KnowledgeSpot(def);
      spot.inside = false;
      return spot;
    });
  }

  checkProximity(ladybugPos) {
    const enterRadiusSq = TRIGGER_RADIUS * TRIGGER_RADIUS;
    const exitRadiusSq =
      (TRIGGER_RADIUS + HYSTERESIS) * (TRIGGER_RADIUS + HYSTERESIS);

    for (const spot of this.spots) {
      const dx = ladybugPos.x - spot.position.x;
      const dz = ladybugPos.z - spot.position.z;
      const distSq = dx * dx + dz * dz;

      if (!spot.inside && distSq < enterRadiusSq) {
        spot.inside = true;
        this.trigger('enter', [spot]);
      } else if (spot.inside && distSq > exitRadiusSq) {
        spot.inside = false;
      }
    }
  }

  update(elapsedTime) {
    for (const spot of this.spots) {
      spot.update(elapsedTime);
    }
  }

  dispose() {
    for (const spot of this.spots) {
      spot.dispose();
    }
    this.spots = [];
  }
}
