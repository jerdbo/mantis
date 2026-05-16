import Game from '../Game.class';
import Lighting from './Components/Lighting/Lighting.class';
import Skydome from './Components/Skydome/Skydome.class';
import Ground from './Components/Ground/Ground.class';
import Tent from './Components/Tent/Tent.class';
import Bridge from './Components/Bridge/Bridge.class';
import WindLines from './Components/WindLines/Windlines.class';
import Rocks from './Components/Rocks/Rocks.class';
import Bush from './Components/Bush/Bush.class';
import Trees from './Components/TreeTrunks/TreeTrunks.class';
import Camp from './Components/Camp/Camp.class';
import Fire from './Components/Fire/Fire.class';
import FireFlies from './Components/FireFlies/FireFlies.class';
import FallingLeaves from './Components/FallingLeaves/FallingLeaves.class';
import Rain from './Components/Rain/Rain.class';
import SnowFall from './Components/SnowFall/SnowFall.class';
import { ParticleSystem } from './Systems/ParticleSystem.class';
import Lightning from './Systems/Lightning.class';
import Fog from './Components/Fog/Fog.class';
import Ladybug from './Components/Ladybug/Ladybug.class';
import House from './Components/House/House.class';
import Interior from './Components/Interior/Interior.class';
import * as THREE from 'three';

export default class World {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;
    this.lighting = new Lighting({
      helperEnabled: false,
    });
    this.skydome = new Skydome();
    this.debugGUI = this.game.debug;
    this.ground = new Ground();
    this.tent = new Tent();
    this.bridge = new Bridge();
    this.windLines = new WindLines();
    this.rocks = new Rocks();
    this.bush = new Bush();
    this.trees = new Trees();
    this.fallingLeaves = new FallingLeaves();
    this.camp = new Camp();
    this.fire = new Fire();
    this.fireFlies = new FireFlies();
    this.rain = new Rain();
    this.snowFall = new SnowFall();

    this.particleSystem = new ParticleSystem();

    const worldSize = this.ground.WORLD_SIZE;
    const halfSize = worldSize / 2 - 3;

    const groundBounds = {
      minX: -halfSize,
      maxX: halfSize,
      minZ: -halfSize,
      maxZ: halfSize,
    };

    this.lightning = new Lightning(this.particleSystem, groundBounds);

    this.fog = new Fog(worldSize);

    this.ladybug = new Ladybug();

    this.woodenCottage = new House({
      position: new THREE.Vector3(-10, 0, -3),
      rotation: Math.PI / 6,
      bodyColor: 0x8b6f47,
      roofColor: 0x5c3e2a,
      doorColor: 0x3d2817,
      windowColor: 0xffd966,
      bodySize: { w: 1.6, h: 1.3, d: 1.4 },
      roofHeight: 0.9,
    });

    this.stoneHut = new House({
      position: new THREE.Vector3(8, 0, 3),
      rotation: -Math.PI / 4,
      bodyColor: 0x9a9a9a,
      roofColor: 0x4a4a4a,
      doorColor: 0x2c2c2c,
      windowColor: 0xa8d8ea,
      bodySize: { w: 1.5, h: 1.1, d: 1.5 },
      roofHeight: 0.75,
    });

    this.woodenInterior = new Interior({
      id: 'wooden-cottage',
      position: new THREE.Vector3(50, 0, 0),
      wallColor: 0xa68762,
      floorColor: 0x6f5538,
      lightColor: 0xffcc88,
      lightIntensity: 1.8,
      propType: 'shelf',
    });

    this.stoneInterior = new Interior({
      id: 'stone-hut',
      position: new THREE.Vector3(50, 0, 20),
      wallColor: 0x6b6b6b,
      floorColor: 0x4a4a4a,
      lightColor: 0xa8b8c0,
      lightIntensity: 0.9,
      propType: 'barrel',
    });

    this.interiorsById = {
      'wooden-cottage': this.woodenInterior,
      'stone-hut': this.stoneInterior,
    };

    if (this.debugGUI) {
      this.setupDebugUI();
    }
  }

  setupDebugUI() {
    const lightningControls = {
      strikeNow: () => this.lightning.manualStrike(),
    };

    this.debugGUI.add(
      lightningControls,
      'strikeNow',
      { label: 'Strike Lightning' },
      'Lightning'
    );
  }

  update(delta, elapsedTime) {
    this.ground.update();
    this.bush.update();
    this.skydome.update(delta, elapsedTime);
    this.fire.update(delta, elapsedTime);
    this.fallingLeaves.update(delta);
    this.fireFlies.update(elapsedTime);
    this.rain.update(delta, elapsedTime);
    this.snowFall.update(delta, elapsedTime);

    this.particleSystem.update(delta, elapsedTime);
    this.lightning.update(delta);
  }

  dispose() {
    this.lighting.dispose();
    this.skydome.dispose();
    this.ground.dispose();
    this.tent.dispose();
    this.windLines.dispose();
    this.fallingLeaves.dispose();
    this.fire.dispose();
    this.fireFlies.dispose();
    this.rain.dispose();
    this.snowFall.dispose();
    this.fog.dispose();
    this.ladybug.dispose();
    this.woodenCottage.dispose();
    this.stoneHut.dispose();
    this.woodenInterior.dispose();
    this.stoneInterior.dispose();
    this.lightning.dispose();
    this.particleSystem.dispose();
  }
}
