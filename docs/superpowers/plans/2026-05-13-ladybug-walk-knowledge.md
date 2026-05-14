# Increment 1.5 — 瓢虫行走 + 知识信息卡 · 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Implement WASD ladybug movement + 3 knowledge spots that auto-trigger info cards from `insects.json`, per [docs/superpowers/specs/2026-05-13-ladybug-walk-knowledge-design.md](../specs/2026-05-13-ladybug-walk-knowledge-design.md).

**Architecture:** Inc 1's PossessionManager gains a sub-state machine (WALKING / READING_CARD) under POSSESSED. New `LadybugController` collects WASD into a per-frame xz move vector relative to camera yaw. New `KnowledgeSpotManager` owns 3 hardcoded spots + per-frame proximity check (Area pattern from bruno-simon's folio-2019). New `InsectInfoCard` is a DOM overlay shown on enter, dismissed by ESC or close button. Camera position follows ladybug eye position each frame while WALKING.

**Tech Stack:** Three.js 0.182 (existing), Vite 6 (existing). Vite supports JSON import — no fetch needed for `insects.json`. No new dependencies.

**Reference:** bruno-simon [folio-2019](https://github.com/brunosimon/folio-2019) — Areas pattern (`src/javascript/World/Areas/Area.js`) directly inspires KnowledgeSpot proximity state machine.

**Testing strategy:** No automated tests this increment. Each task ends with a manual smoke check in the browser. Commit per task.

---

## File Structure

### Create

| File | Responsibility |
|------|----------------|
| `src/Game/World/Components/KnowledgeSpot/KnowledgeSpot.class.js` | Single visual marker: glowing ring + point light + slow rotation/float. Holds `insectId`. Exposes `getPosition()` and `dispose()`. |
| `src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js` | Owns 3 hardcoded spots. `update(ladybugPos)` runs proximity check (Area pattern). Emits `'enter'` events with the entering spot. |
| `src/Game/UI/InsectInfoCard.class.js` | DOM overlay: image + name + scientific name + description + funFact + close button. `show(insectData)` / `hide()` / `dispose()`. Emits `'close'`. |
| `src/Game/Possession/LadybugController.class.js` | Captures WASD via `keydown`/`keyup`. `update(delta, camera, ladybug)` computes camera-relative move, clamps to ±15, calls `ladybug.setGroundPosition(x, z)`. `pause()` / `resume()` clears keysDown. |

### Modify

| File | Change |
|------|--------|
| `docs/insects.json` | Add `ladybug` entry to `insects[]` and matching category |
| `src/Game/World/Components/Ladybug/Ladybug.class.js` | Add `setGroundPosition(x, z)` updating `this.group.position` (y stays at 0.2); make `getEyePosition()` and `getLookTarget()` read from `this.group.position` (currently read from `this.position` cached value) |
| `src/Game/Possession/PossessionManager.class.js` | Add `subState` (WALKING / READING_CARD), `update(delta)` method, LadybugController + KnowledgeSpotManager + InsectInfoCard refs, ESC dispatch logic |
| `src/Game/Game.class.js` | Instantiate KnowledgeSpotManager + InsectInfoCard; pass to PossessionManager; call `possessionManager.update(this.time.delta)` in `update()`; dispose calls |

---

## Task 1: Add ladybug to insects.json

**Files:**
- Modify: `docs/insects.json`

- [ ] **Step 1: Insert ladybug entry**

Read `docs/insects.json` first. Then insert a new entry as the LAST object in the `insects` array (between the closing `}` of the bombardier-beetle entry and the closing `]` of the array). Keep the same shape:

```json
    {
      "id": "ladybug",
      "name": "瓢虫",
      "nameScientific": "Coccinellidae",
      "category": "甲虫",
      "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Coccinella_magnifica01.jpg/440px-Coccinella_magnifica01.jpg",
      "description": "鞘翅目瓢虫科昆虫，全球约 6000 种。多数种类是益虫，捕食蚜虫和介壳虫。",
      "habitat": "全球温带至热带，草地、森林、农田",
      "diet": "肉食性，主食蚜虫；少数植食或菌食",
      "wingspan": "0.8—1 厘米",
      "lifespan": "成虫期 1-2 年",
      "funFact": "瓢虫鲜艳的颜色是警戒色，遇到威胁时会从腿关节渗出黄色苦味液体，让捕食者放弃。"
    }
```

Note the leading `,` after the bombardier-beetle's `}` to keep the array valid.

In `categories[]`, increment `count` for the `beetle` category from 3 to 4 (since ladybug.category is "甲虫" which maps to the beetle id).

- [ ] **Step 2: Smoke check**

```bash
node -e "console.log(require('./docs/insects.json').insects.find(i => i.id === 'ladybug').name)"
```

Expected output: `瓢虫`

- [ ] **Step 3: Commit**

```bash
git add docs/insects.json
git commit -m "data: add ladybug entry to insects.json

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Make Ladybug position dynamic

**Files:**
- Modify: `src/Game/World/Components/Ladybug/Ladybug.class.js`

- [ ] **Step 1: Read the current file**

Read `src/Game/World/Components/Ladybug/Ladybug.class.js` (full).

- [ ] **Step 2: Add setGroundPosition + make getEyePosition / getLookTarget read from group.position**

Find the existing `getEyePosition()`:

```javascript
  getEyePosition() {
    const offset = new THREE.Vector3(0, this.diameter * 0.45, this.diameter * 0.55);
    offset.applyQuaternion(this.group.quaternion);
    return this.group.position.clone().add(offset);
  }
```

This already uses `this.group.position` — no change needed.

Find the existing `getLookTarget()`:

```javascript
  getLookTarget() {
    const offset = new THREE.Vector3(0, this.diameter * 0.3, this.diameter * 4);
    offset.applyQuaternion(this.group.quaternion);
    return this.group.position.clone().add(offset);
  }
```

Same — already uses `this.group.position`. No change.

So both methods are already dynamic. Good. The single change needed is **add `setGroundPosition`**.

Also: the current `position` field at construction is `(-7.0, 2.0, 1.5)`. For walking we want the bug at y=0.2 (low to ground). Change the constructor's `this.position` initialization to `(-7.0, 0.2, 1.5)` so the bug starts on the ground from possession entry.

Make these two edits:

**Edit A — change spawn y from 2.0 to 0.2:**
```javascript
    this.position = new THREE.Vector3(-7.0, 2.0, 1.5);
```
becomes:
```javascript
    this.position = new THREE.Vector3(-7.0, 0.2, 1.5);
```

**Edit B — add `setGroundPosition` method.** Place it after `getRaycastTarget()` and before `dispose()`:

```javascript
  setGroundPosition(x, z) {
    this.group.position.set(x, this.position.y, z);
  }
```

(`this.position.y` stays 0.2 — same constant for the duration of the prototype.)

- [ ] **Step 3: Smoke check**

`npm run dev`. Open scene. Confirm:
- Ladybug appears low on the ground (much lower than before)
- Hovering still highlights, click still triggers possession
- After possession, looking around — view is now near ground (Inc 1's eye-position offset is small, so camera will be near floor)

This is expected. The aesthetic is "bug's eye view" — ground-level. If it feels too cramped, the eye offset can be tuned later.

- [ ] **Step 4: Commit**

```bash
git add src/Game/World/Components/Ladybug/Ladybug.class.js
git commit -m "feat(ladybug): spawn at ground level + setGroundPosition helper

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: KnowledgeSpot component (visual marker)

**Files:**
- Create: `src/Game/World/Components/KnowledgeSpot/KnowledgeSpot.class.js`

- [ ] **Step 1: Create the file**

Write the full file:

```javascript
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

    this.scene.add(this.group);

    this.phase = Math.random() * Math.PI * 2;
  }

  getPosition() {
    return this.position;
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
```

- [ ] **Step 2: Smoke check (via console)**

`npm run dev` (HMR). In browser console:

```javascript
const KnowledgeSpot = (await import('/src/Game/World/Components/KnowledgeSpot/KnowledgeSpot.class.js')).default;
const THREE = await import('three');
const test = new KnowledgeSpot({
  position: new THREE.Vector3(-3, 0, 0),
  color: 0xff6b35,
  insectId: 'test',
});
// drive update once per render via game's animate event:
window._spotTestId = setInterval(() => test.update(performance.now() / 1000), 33);
```

Expected: orange glowing ring visible at world (-3, 0, 0), slowly rotating and bobbing.

Cleanup:
```javascript
clearInterval(window._spotTestId);
test.dispose();
```

- [ ] **Step 3: Commit**

```bash
git add src/Game/World/Components/KnowledgeSpot/KnowledgeSpot.class.js
git commit -m "feat(world): add KnowledgeSpot visual marker component

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: KnowledgeSpotManager (3 spots + proximity)

**Files:**
- Create: `src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js`

- [ ] **Step 1: Create the file**

Write the full file:

```javascript
import * as THREE from 'three';
import EventEmitter from '../../../Utils/EventEmitter.class.js';
import KnowledgeSpot from './KnowledgeSpot.class.js';

const TRIGGER_RADIUS = 1.5;
const HYSTERESIS = 0.3;

const SPOT_DEFS = [
  { position: new THREE.Vector3(-5, 0, 4), color: 0xff6b35, insectId: 'monarch-butterfly' },
  { position: new THREE.Vector3(3, 0, -3), color: 0x00d4aa, insectId: 'jewel-beetle' },
  { position: new THREE.Vector3(-3, 0, -7), color: 0xff85b8, insectId: 'orchid-mantis' },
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
```

- [ ] **Step 2: Smoke check (via console)**

`npm run dev`. In browser console:

```javascript
const Mgr = (await import('/src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js')).default;
const THREE = await import('three');
const m = new Mgr();
m.on('enter', (spot) => console.log('ENTER spot:', spot.insectId));

// simulate moving past spot 1 (-5, 4)
m.checkProximity(new THREE.Vector3(-5, 0.2, 4));   // expect: ENTER monarch-butterfly
m.checkProximity(new THREE.Vector3(-5, 0.2, 4));   // no log (already inside)
m.checkProximity(new THREE.Vector3(-5, 0.2, 7));   // outside + hysteresis, exits
m.checkProximity(new THREE.Vector3(-5, 0.2, 4));   // ENTER again

m.dispose();
```

Expected: see `ENTER monarch-butterfly` twice; rings should be visible in scene during the test.

- [ ] **Step 3: Commit**

```bash
git add src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js
git commit -m "feat(world): add KnowledgeSpotManager with 3 hardcoded spots

Hardcodes 3 spots near monarch butterfly, jewel beetle, orchid mantis.
Per-spot enter/leave state with hysteresis.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: InsectInfoCard UI overlay

**Files:**
- Create: `src/Game/UI/InsectInfoCard.class.js`

- [ ] **Step 1: Create the file**

Write the full file:

```javascript
import EventEmitter from '../Utils/EventEmitter.class.js';

export default class InsectInfoCard extends EventEmitter {
  constructor() {
    super();
    this.visible = false;

    this.backdrop = document.createElement('div');
    this.backdrop.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s ease-out;
      backdrop-filter: blur(4px);
    `;

    this.card = document.createElement('div');
    this.card.style.cssText = `
      width: min(420px, 88vw);
      max-height: 86vh;
      overflow-y: auto;
      background: #fefcf6;
      color: #2a2722;
      border-radius: 14px;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 22px 60px rgba(0, 0, 0, 0.45);
      transform: translateY(8px) scale(0.97);
      transition: transform 0.24s ease-out;
    `;

    this.image = document.createElement('img');
    this.image.style.cssText = `
      width: 100%;
      height: 220px;
      object-fit: cover;
      display: block;
      border-radius: 14px 14px 0 0;
      background: #ddd;
    `;
    this.card.appendChild(this.image);

    const body = document.createElement('div');
    body.style.cssText = 'padding: 20px 22px 16px;';
    this.card.appendChild(body);

    this.name = document.createElement('h2');
    this.name.style.cssText = 'margin: 0 0 4px; font-size: 22px; font-weight: 600;';
    body.appendChild(this.name);

    this.sciName = document.createElement('div');
    this.sciName.style.cssText = `
      font-style: italic;
      color: #888;
      font-size: 13px;
      margin-bottom: 14px;
    `;
    body.appendChild(this.sciName);

    this.description = document.createElement('p');
    this.description.style.cssText = `
      margin: 0 0 14px;
      font-size: 14px;
      line-height: 1.55;
      color: #4a4640;
    `;
    body.appendChild(this.description);

    this.funFactBox = document.createElement('div');
    this.funFactBox.style.cssText = `
      background: #fff5d9;
      border-left: 3px solid #f4b73f;
      padding: 10px 14px;
      border-radius: 6px;
      font-size: 13px;
      line-height: 1.55;
      color: #5b4a1f;
      margin-bottom: 16px;
    `;
    body.appendChild(this.funFactBox);

    this.closeBtn = document.createElement('button');
    this.closeBtn.textContent = '关闭 (ESC)';
    this.closeBtn.style.cssText = `
      width: 100%;
      padding: 10px;
      border: none;
      background: #2a2722;
      color: #fefcf6;
      font-family: inherit;
      font-size: 14px;
      border-radius: 8px;
      cursor: pointer;
      letter-spacing: 1px;
    `;
    this.closeBtn.addEventListener('click', () => this.handleClose());
    body.appendChild(this.closeBtn);

    this.backdrop.appendChild(this.card);
    this.appendToBody(this.backdrop);
  }

  appendToBody(element) {
    if (document.body) {
      document.body.appendChild(element);
    } else {
      document.addEventListener(
        'DOMContentLoaded',
        () => document.body.appendChild(element),
        { once: true }
      );
    }
  }

  show(insectData) {
    if (!insectData) return;
    this.image.src = insectData.image || '';
    this.image.alt = insectData.name || '';
    this.name.textContent = insectData.name || '';
    this.sciName.textContent = insectData.nameScientific || '';
    this.description.textContent = insectData.description || '';
    this.funFactBox.innerHTML =
      '<strong>趣闻：</strong>' + (insectData.funFact || '');

    this.visible = true;
    this.backdrop.style.pointerEvents = 'auto';
    requestAnimationFrame(() => {
      this.backdrop.style.opacity = '1';
      this.card.style.transform = 'translateY(0) scale(1)';
    });
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.backdrop.style.opacity = '0';
    this.backdrop.style.pointerEvents = 'none';
    this.card.style.transform = 'translateY(8px) scale(0.97)';
  }

  handleClose() {
    this.hide();
    this.trigger('close');
  }

  dispose() {
    this.backdrop.remove();
  }
}
```

- [ ] **Step 2: Smoke check (via console)**

```javascript
const Card = (await import('/src/Game/UI/InsectInfoCard.class.js')).default;
const data = (await import('/docs/insects.json', { assert: { type: 'json' } })).default;
const c = new Card();
c.on('close', () => console.log('CLOSED'));
c.show(data.insects.find(i => i.id === 'monarch-butterfly'));

// click 关闭 button or:
setTimeout(() => c.hide(), 3000);
setTimeout(() => c.dispose(), 4000);
```

Expected: card slides in with monarch butterfly info. Close button triggers `CLOSED` log and hides.

- [ ] **Step 3: Commit**

```bash
git add src/Game/UI/InsectInfoCard.class.js
git commit -m "feat(ui): add InsectInfoCard overlay (image + facts + close)

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: LadybugController (WASD)

**Files:**
- Create: `src/Game/Possession/LadybugController.class.js`

- [ ] **Step 1: Create the file**

Write the full file:

```javascript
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
    const k = event.key.toLowerCase();
    if (k === 'w' || k === 'a' || k === 's' || k === 'd') {
      this.keys[k] = down;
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
```

- [ ] **Step 2: Smoke check (no integration yet)**

```javascript
const Ctrl = (await import('/src/Game/Possession/LadybugController.class.js')).default;
const c = new Ctrl();
c.attach();
// press w/a/s/d — c.keys should toggle
console.log(c.keys);  // after pressing w: { w: true, ... }
c.detach();
```

- [ ] **Step 3: Commit**

```bash
git add src/Game/Possession/LadybugController.class.js
git commit -m "feat(possession): add LadybugController (WASD ground movement)

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: PossessionManager — sub-state, update loop, ESC dispatch

**Files:**
- Modify: `src/Game/Possession/PossessionManager.class.js`

This is the big integration task. PossessionManager gains:
- A `subState` field (`WALKING` / `READING_CARD`) under POSSESSED
- Refs to `ladybugController`, `knowledgeSpotManager`, `infoCard` (passed via constructor)
- An `update(delta, elapsedTime)` method called from `Game.update()`
- ESC dispatch: closes card if reading, else exits possession
- `'enter'` listener on `knowledgeSpotManager` that opens the card and pauses controller/look
- `'close'` listener on `infoCard` that resumes controller/look

- [ ] **Step 1: Read current file and design the diff**

Read `src/Game/Possession/PossessionManager.class.js` to refresh on current state.

- [ ] **Step 2: Replace the file**

Write the full new content:

```javascript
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
    this.knowledgeSpotManager.off?.('enter', this._onSpotEnter);
    this.infoCard.off?.('close', this._onCardClose);
    this.firstPersonLook.detach();
    this.ladybugController.detach();
    this.camera.cancelTween?.();
    this.camera.controls.enabled = true;
  }
}
```

Important notes:
- `import insectsData from '../../../docs/insects.json'` works because Vite supports JSON imports natively. Path is relative from `src/Game/Possession/` to `docs/insects.json` (`../../..` = repo root, then `docs/insects.json`).
- The `EventEmitter.off` method may or may not exist in `EventEmitter.class.js`. Use optional chaining (`?.`) to no-op if absent — manager being recreated is rare and the listener leak is bounded.
- Camera follow happens in `update()` via `position.copy()` — only while WALKING. While READING_CARD, camera stays put.

- [ ] **Step 3: Smoke check (will fail until Task 8 wires it up)**

This task can't be smoke-tested standalone — Game.class.js doesn't yet pass `knowledgeSpotManager` and `infoCard` arguments. Constructor will throw because PossessionManager's old signature was `(ladybug, hint)` and it's now `(ladybug, hint, knowledgeSpotManager, infoCard)`.

This is **expected**. Task 8 will wire it up.

- [ ] **Step 4: Commit**

```bash
git add src/Game/Possession/PossessionManager.class.js
git commit -m "feat(possession): sub-state machine + walk update loop + spot/card wiring

Adds WALKING / READING_CARD sub-states under POSSESSED. Camera follows
ladybug each frame while walking. ESC closes card or exits possession
based on sub-state. Knowledge spots trigger card via event.

Note: requires Game.class.js wiring (next task) to instantiate.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Wire KnowledgeSpotManager + InsectInfoCard into Game

**Files:**
- Modify: `src/Game/Game.class.js`

- [ ] **Step 1: Read the current file**

Read `src/Game/Game.class.js`. Look at:
- The imports at the top (find PossessionManager + PossessionHint)
- The constructor (find where PossessionManager is instantiated)
- The `update()` method (find where camera/world/renderer.update get called)
- The `destroy()` method (find where PossessionManager.dispose is called)

- [ ] **Step 2: Add imports**

Near the existing PossessionManager + PossessionHint imports, add:

```javascript
import KnowledgeSpotManager from './World/Components/KnowledgeSpot/KnowledgeSpotManager.class';
import InsectInfoCard from './UI/InsectInfoCard.class';
```

- [ ] **Step 3: Update PossessionManager instantiation**

Find:

```javascript
    this.possessionHint = new PossessionHint();
    this.possessionManager = new PossessionManager(
      this.world.ladybug,
      this.possessionHint
    );
```

Replace with:

```javascript
    this.possessionHint = new PossessionHint();
    this.knowledgeSpotManager = new KnowledgeSpotManager();
    this.insectInfoCard = new InsectInfoCard();
    this.possessionManager = new PossessionManager(
      this.world.ladybug,
      this.possessionHint,
      this.knowledgeSpotManager,
      this.insectInfoCard
    );
```

- [ ] **Step 4: Add update calls**

Find the `update()` method:

```javascript
  update() {
    this.camera.update();
    this.world.update(this.time.delta, this.time.elapsedTime);
    this.renderer.update();

    if (this.ambientSoundManager) {
      this.ambientSoundManager.update();
    }
  }
```

Replace with (insertion of two lines before `this.renderer.update();`):

```javascript
  update() {
    this.camera.update();
    this.world.update(this.time.delta, this.time.elapsedTime);
    this.knowledgeSpotManager.update(this.time.elapsedTime);
    if (this.possessionManager.state === 'possessed') {
      this.knowledgeSpotManager.checkProximity(this.world.ladybug.group.position);
    }
    this.possessionManager.update(this.time.delta);
    this.renderer.update();

    if (this.ambientSoundManager) {
      this.ambientSoundManager.update();
    }
  }
```

Note: the string literal `'possessed'` should match `PossessionState.POSSESSED`. We're using the string here to avoid a circular import; if a circular import is fine, prefer importing the enum. Verify by checking whether `Game.class.js` already imports anything from `Possession/`. It does (PossessionManager) — so the string approach is safer to avoid pulling in PossessionState too.

- [ ] **Step 5: Update destroy()**

Find the existing dispose block for possession-related things:

```javascript
    if (this.possessionManager) {
      this.possessionManager.dispose();
    }
    if (this.possessionHint) {
      this.possessionHint.dispose();
    }
```

Add after the `possessionHint.dispose()` line:

```javascript
    if (this.insectInfoCard) {
      this.insectInfoCard.dispose();
    }
    if (this.knowledgeSpotManager) {
      this.knowledgeSpotManager.dispose();
    }
```

- [ ] **Step 6: Smoke check — full integration**

`npm run dev`. Open scene.

Expected:
- 3 colored glowing rings appear in the world (orange near (-5, 0, 4), teal near (3, 0, -3), pink near (-3, 0, -7))
- Ladybug visible at low position
- Click ladybug → dive (FOV widens) → camera arrives at ground level
- Press W → camera moves forward (and ladybug walks under you)
- A/D strafe; S backward
- Walk toward orange ring → card appears with monarch butterfly info
- WASD doesn't work while card is open
- Click "关闭" or press ESC → card hides, WASD works again
- Walk away from spot, walk back → card opens again
- Walk to teal → 吉丁虫 card; walk to pink → 兰花螳螂 card
- ESC outside card → smooth tween back to observer view
- After return, OrbitControls work normally; rings still visible

If anything errors, check browser console first.

- [ ] **Step 7: Commit**

```bash
git add src/Game/Game.class.js
git commit -m "feat(game): wire KnowledgeSpotManager + InsectInfoCard into possession

Per-frame: spot rotation/bob + proximity check while possessed.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 9: Final verification + tag

**Files:** None (verification only)

- [ ] **Step 1: Walk the spec §8 verification checklist**

`npm run dev`. Open http://localhost:5173/. Click Explore. Tick each:

- [ ] OBSERVER: WASD doesn't move anything
- [ ] Click ladybug → dive → ground-level view
- [ ] WASD: W forward (camera direction), S back, A left, D right
- [ ] Walk to (-5, 0, 4) (orange ring) → 帝王蝶 card
- [ ] Card shows image / name / scientific / description / funFact / close button
- [ ] WASD inert while card open; mouse-look frozen
- [ ] ESC closes card; WASD + look resume
- [ ] Walk away ≥1.8 unit, walk back → card re-triggers
- [ ] Bounded at ±15 (try walking past, ladybug stops)
- [ ] All 3 spots fire different cards
- [ ] ESC after card closed → exits possession
- [ ] Tab away 5s, come back → not stuck-walking from lost keyup
- [ ] No console errors
- [ ] Smooth at 30fps

- [ ] **Step 2: Tag the increment**

```bash
git tag -a inc1.5-walk-knowledge -m "Increment 1.5: WASD walking + knowledge info cards"
git log --oneline -15
```

---

## Self-Review Notes

Spec coverage check (against [2026-05-13-ladybug-walk-knowledge-design.md](../specs/2026-05-13-ladybug-walk-knowledge-design.md)):

- §1 Goal (WASD walk + 3 spots auto-trigger card) → Tasks 6, 4, 5, 7, 8
- §2 Decisions (WASD camera-relative, y=0.2, no collision, ±15 clamp, 1.5 radius, 0.3 hysteresis, info card not MCQ, 3 spots) → embedded in Tasks 2, 4, 6
- §3 Sub-state machine (WALKING / READING_CARD) → Task 7
- §4 File clean-up (4 new + 4 modify) → all covered
- §5 Data flow → matches Tasks 6, 7
- §6 Spot layout (3 hardcoded coords + ladybug entry) → Tasks 4, 1
- §7 Edge cases (border clamp, key reset on visibility, ESC dispatch, hysteresis) → Tasks 6, 7
- §8 Verification → Task 9
- §9 Out-of-scope → enforced by NOT being in any task
- §10 bruno-simon reference → Area pattern adopted in Task 4

Type/method consistency:
- `Ladybug.setGroundPosition(x, z)` defined Task 2, used Task 6 (controller)
- `Ladybug.getEyePosition()` already dynamic, used Task 7 (camera follow)
- `KnowledgeSpot.getPosition()` defined Task 3, not currently used externally (manager uses `spot.position` directly — both fine)
- `KnowledgeSpot.update(elapsedTime)` defined Task 3, called Task 4 (manager) and indirectly Task 8 (game)
- `KnowledgeSpotManager.checkProximity(pos)` defined Task 4, called Task 8
- `KnowledgeSpotManager.update(elapsedTime)` defined Task 4, called Task 8
- `InsectInfoCard.show(data)` / `hide()` defined Task 5, used Task 7
- `InsectInfoCard.on('close', ...)` from EventEmitter base, used Task 7
- `LadybugController.attach()` / `detach()` / `pause()` / `resume()` / `update(delta, camera, ladybug)` defined Task 6, used Task 7
- `PossessionManager.update(delta)` defined Task 7, called Task 8
- `PossessionState.POSSESSED` is `'possessed'` — string literal in Task 8 matches enum value defined Task 7

No placeholders, no TBDs.
