# Increment 1 — 附身瓢虫原型 · 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the click-to-possess ladybug prototype on the elemental-serenity codebase per [docs/superpowers/specs/2026-05-11-ladybug-possession-prototype-design.md](../specs/2026-05-11-ladybug-possession-prototype-design.md).

**Architecture:** Single PerspectiveCamera (existing). PossessionManager state machine swaps OrbitControls (observer mode) ↔ FirstPersonLook (possessed mode), with GSAP camera-position tween bridging the two. Ladybug is a programmatic geometry component placed near the bridge.

**Tech Stack:** Three.js 0.182 (existing), GSAP 3.14 (existing). No new dependencies.

**Testing strategy:** Per spec §7, no automated tests this increment. Each task ends with a manual verification step run against the dev server (`npm run dev` → http://localhost:5173/). Commit after every task.

---

## File Structure

### Create

| File | Responsibility |
|------|----------------|
| `src/Game/World/Components/Ladybug/Ladybug.class.js` | Programmatic ladybug mesh, fixed placement near bridge, hover-emissive toggle, world-space accessors for eye position / look target |
| `src/Game/Possession/PossessionManager.class.js` | State machine (OBSERVER / TRANSITIONING_IN / POSSESSED / TRANSITIONING_OUT). Owns mouse raycast, click handler, ESC handler, visibility handler. Coordinates Camera, FirstPersonLook, Ladybug, PossessionHint. |
| `src/Game/Possession/FirstPersonLook.class.js` | Mouse-look control. PointerLock attempt + mousemove deltas → camera Euler (YXZ). Pitch clamped ±80°. |
| `src/Game/UI/PossessionHint.class.js` | Two DOM overlays: hover tooltip ("点击附身") + exit banner ("ESC 退出附身"). Self-contained, no Three.js. |

### Modify

| File | Change |
|------|--------|
| `src/Game/Core/Camera.class.js` | (a) `controls` field already public — no change needed for exposure. (b) Add `tweenTo({position, lookAt, fov, duration, onComplete})` method using GSAP timeline. (c) Add `_tween` field for timeline kill on re-trigger. |
| `src/Game/World/World.class.js` | Add `import Ladybug ...` and `this.ladybug = new Ladybug();` in constructor. Add `this.ladybug.dispose?.()` in dispose if present. |
| `src/Game/Game.class.js` | Add `import PossessionManager ...` and `import PossessionHint ...`. Instantiate after World: `this.possessionHint = new PossessionHint(); this.possessionManager = new PossessionManager(this.world.ladybug, this.possessionHint);`. Add destroy calls. |

---

## Task 1: Ladybug component (visual + placement)

**Files:**
- Create: `src/Game/World/Components/Ladybug/Ladybug.class.js`
- Modify: `src/Game/World/World.class.js`

- [ ] **Step 1: Create Ladybug class**

Write the full file:

```javascript
import * as THREE from 'three';
import Game from '../../../Game.class.js';

export default class Ladybug {
  constructor() {
    this.game = Game.getInstance();
    this.scene = this.game.scene;

    this.diameter = 0.4;
    this.position = new THREE.Vector3(-7.0, 2.0, 1.5);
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

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
  }
}
```

- [ ] **Step 2: Wire Ladybug into World**

Modify `src/Game/World/World.class.js`. Add import near the top with the other component imports:

```javascript
import Ladybug from './Components/Ladybug/Ladybug.class';
```

Inside the `World` constructor, after `this.fog = new Fog(worldSize);` and any debug GUI block, add:

```javascript
    this.ladybug = new Ladybug();
```

In the existing `dispose()` method (alongside the `this.fireFlies.dispose()` etc. calls), add:

```javascript
    this.ladybug?.dispose?.();
```

- [ ] **Step 3: Manual verification**

Run: `npm run dev`
Open: http://localhost:5173/
Click "Explore" to enter the scene.

Expected:
- Scene loads as before (no console errors)
- A small red ladybug with black spots is visible near the bridge area at world position roughly (-7, 2, 1.5)
- Use orbit controls (mouse drag) to rotate the camera and confirm the ladybug stays put
- Camera zoom (mouse wheel) reveals the spots and head detail

If the ladybug is hidden behind geometry or hard to spot, adjust `this.position` in `Ladybug.class.js` and reload.

- [ ] **Step 4: Commit**

```bash
git add src/Game/World/Components/Ladybug/Ladybug.class.js src/Game/World/World.class.js
git commit -m "feat(ladybug): add programmatic ladybug component near bridge

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: PossessionHint UI overlay

**Files:**
- Create: `src/Game/UI/PossessionHint.class.js`

- [ ] **Step 1: Create PossessionHint class**

Write the full file:

```javascript
export default class PossessionHint {
  constructor() {
    this.tooltip = document.createElement('div');
    this.tooltip.style.cssText = `
      position: fixed;
      pointer-events: none;
      padding: 6px 12px;
      background: rgba(0, 0, 0, 0.72);
      color: #fff;
      font-size: 13px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 6px;
      z-index: 1000;
      transform: translate(14px, 14px);
      opacity: 0;
      transition: opacity 0.15s ease-out;
      letter-spacing: 0.5px;
    `;
    this.tooltip.textContent = '点击附身';
    document.body.appendChild(this.tooltip);

    this.exitBanner = document.createElement('div');
    this.exitBanner.style.cssText = `
      position: fixed;
      bottom: 28px;
      right: 28px;
      padding: 10px 18px;
      background: rgba(0, 0, 0, 0.72);
      color: #fff;
      font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 8px;
      z-index: 1000;
      opacity: 0;
      transition: opacity 0.3s ease-out;
      pointer-events: none;
      backdrop-filter: blur(6px);
    `;
    this.exitBanner.innerHTML =
      '按 <kbd style="background:rgba(255,255,255,0.18);padding:2px 6px;border-radius:4px;font-family:inherit;">ESC</kbd> 退出附身';
    document.body.appendChild(this.exitBanner);
  }

  showHoverTooltip(clientX, clientY) {
    this.tooltip.style.left = `${clientX}px`;
    this.tooltip.style.top = `${clientY}px`;
    this.tooltip.style.opacity = '1';
  }

  hideHoverTooltip() {
    this.tooltip.style.opacity = '0';
  }

  showExitBanner() {
    this.exitBanner.style.opacity = '1';
  }

  hideExitBanner() {
    this.exitBanner.style.opacity = '0';
  }

  dispose() {
    this.tooltip.remove();
    this.exitBanner.remove();
  }
}
```

- [ ] **Step 2: Manual verification (via browser console)**

Run: `npm run dev` (if not running)
Open: http://localhost:5173/ and enter the scene.
Open browser DevTools console.

```javascript
// Mount a hint instance temporarily
const PossessionHint = (await import('/src/Game/UI/PossessionHint.class.js')).default;
const hint = new PossessionHint();

hint.showHoverTooltip(window.innerWidth / 2, window.innerHeight / 2);
// Expected: dark tooltip "点击附身" appears centered on screen with offset

setTimeout(() => hint.hideHoverTooltip(), 1500);

hint.showExitBanner();
// Expected: bottom-right banner "按 ESC 退出附身" appears

setTimeout(() => { hint.hideExitBanner(); hint.dispose(); }, 3000);
```

If the overlays appear with smooth opacity transitions, the class works.

- [ ] **Step 3: Commit**

```bash
git add src/Game/UI/PossessionHint.class.js
git commit -m "feat(ui): add PossessionHint overlay (tooltip + exit banner)

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Camera tweenTo method

**Files:**
- Modify: `src/Game/Core/Camera.class.js`

- [ ] **Step 1: Add gsap import and tweenTo method to Camera**

In `src/Game/Core/Camera.class.js`, add the gsap import alongside the existing imports:

```javascript
import gsap from 'gsap';
```

Inside the `Camera` class, add the following method (place it right before `resize()`):

```javascript
  tweenTo({ position, lookAt, fov, duration, onComplete } = {}) {
    if (this._tween) {
      this._tween.kill();
      this._tween = null;
    }

    const cam = this.cameraInstance;
    const startTarget = this.controls.target.clone();
    const endTarget = lookAt ? lookAt.clone() : startTarget.clone();
    const intermediateTarget = new THREE.Vector3();
    const lookProxy = { t: 0 };

    this._tween = gsap.timeline({
      onComplete: () => {
        this._tween = null;
        if (typeof onComplete === 'function') onComplete();
      },
    });

    if (position) {
      this._tween.to(cam.position, {
        x: position.x,
        y: position.y,
        z: position.z,
        duration,
        ease: 'power2.inOut',
      }, 0);
    }

    if (typeof fov === 'number') {
      this._tween.to(cam, {
        fov,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => cam.updateProjectionMatrix(),
      }, 0);
    }

    if (lookAt) {
      this._tween.to(lookProxy, {
        t: 1,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          intermediateTarget.lerpVectors(startTarget, endTarget, lookProxy.t);
          cam.lookAt(intermediateTarget);
        },
      }, 0);
    }
  }
```

Also expose a `cancelTween()` helper for callers (place after `tweenTo`):

```javascript
  cancelTween() {
    if (this._tween) {
      this._tween.kill();
      this._tween = null;
    }
  }
```

- [ ] **Step 2: Manual verification (via browser console)**

Run: `npm run dev` (if not already; HMR should reload)
Open: http://localhost:5173/ and enter the scene.

```javascript
// Tween camera to look at the ladybug position from above
const game = window.gameInstance;
const ladybug = game.world.ladybug;

game.camera.tweenTo({
  position: new THREE.Vector3(-3, 6, 6),
  lookAt: ladybug.position,
  fov: 35,
  duration: 1.5,
  onComplete: () => console.log('tween done'),
});
```

(THREE is not always global; if the line above errors with `THREE is not defined`, use `(await import('three'))` instead.)

Expected:
- Camera smoothly slides to position (-3, 6, 6) over 1.5s while keeping the ladybug roughly centered
- FOV narrows from 25 to 35 over the same duration
- Console logs "tween done"
- After tween completes, OrbitControls is still draggable (we did not disable it for this test)

If the camera teleports instantly or jitters mid-tween, inspect the GSAP timeline behavior and revisit `tweenTo`.

- [ ] **Step 3: Commit**

```bash
git add src/Game/Core/Camera.class.js
git commit -m "feat(camera): add GSAP-driven tweenTo for position/lookAt/fov

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: PossessionManager — state machine + hover detection + click-to-dive

**Files:**
- Create: `src/Game/Possession/PossessionManager.class.js`
- Modify: `src/Game/Game.class.js`

This task implements OBSERVER → TRANSITIONING_IN → "frozen at bug position". FirstPersonLook attaches in Task 5; ESC handling lands in Task 6.

- [ ] **Step 1: Create PossessionManager class**

Write the full file:

```javascript
import * as THREE from 'three';
import Game from '../Game.class.js';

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
    this.savedFov = this.camera.cameraInstance.fov;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.firstPersonLook = null;

    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerDown = (e) => this.handlePointerDown(e);

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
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
        // Task 5 will attach FirstPersonLook here
        // Task 6 will show exit banner here
        this.setState(PossessionState.POSSESSED);
        console.log('[possession] entered POSSESSED state');
      },
    });
  }

  dispose() {
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.camera.cancelTween?.();
    this.camera.controls.enabled = true;
  }
}
```

- [ ] **Step 2: Wire PossessionManager + PossessionHint into Game**

Modify `src/Game/Game.class.js`. Add imports near the top alongside existing imports:

```javascript
import PossessionManager from './Possession/PossessionManager.class';
import PossessionHint from './UI/PossessionHint.class';
```

Inside the `Game` constructor, after `this.world = new World();` and the `LightningButtonUI` line, add:

```javascript
    this.possessionHint = new PossessionHint();
    this.possessionManager = new PossessionManager(
      this.world.ladybug,
      this.possessionHint
    );
```

In the `destroy()` method, near the other UI destroys (e.g. after `this.lightningButtonUI.destroy()`), add:

```javascript
    if (this.possessionManager) {
      this.possessionManager.dispose();
    }
    if (this.possessionHint) {
      this.possessionHint.dispose();
    }
```

- [ ] **Step 3: Manual verification**

Run: `npm run dev` (HMR should reload)
Open: http://localhost:5173/ and enter the scene.

Expected:
- Move mouse over the ladybug → ladybug body becomes brighter (emissive boost) + cursor changes to pointer + "点击附身" tooltip follows the cursor
- Move mouse away → highlight removed, tooltip hidden, cursor restored
- Click the ladybug → OrbitControls stop responding, camera smoothly dives toward the ladybug over ~1.2s, FOV widens
- After dive, console logs "[possession] entered POSSESSED state"
- Camera is now frozen at the ladybug's eye position. (Mouse-look comes in Task 5; ESC return in Task 6.)

The camera being stuck is expected for this task — it's the milestone for "dive works". To recover for further testing, refresh the page.

- [ ] **Step 4: Commit**

```bash
git add src/Game/Possession/PossessionManager.class.js src/Game/Game.class.js
git commit -m "feat(possession): state machine + hover detect + click-to-dive

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: FirstPersonLook control + attach after dive

**Files:**
- Create: `src/Game/Possession/FirstPersonLook.class.js`
- Modify: `src/Game/Possession/PossessionManager.class.js`

- [ ] **Step 1: Create FirstPersonLook class**

Write the full file:

```javascript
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

  pause() {
    document.removeEventListener('mousemove', this._onMouseMove);
  }

  resume() {
    if (this.attached) {
      document.addEventListener('mousemove', this._onMouseMove);
    }
  }
}
```

- [ ] **Step 2: Instantiate and attach FirstPersonLook in PossessionManager**

In `src/Game/Possession/PossessionManager.class.js`:

Add the import near the top:

```javascript
import FirstPersonLook from './FirstPersonLook.class.js';
```

In the constructor, replace the line `this.firstPersonLook = null;` with:

```javascript
    this.firstPersonLook = new FirstPersonLook();
```

In `beginPossession()`, replace the `onComplete` callback contents with:

```javascript
      onComplete: () => {
        this.setState(PossessionState.POSSESSED);
        this.firstPersonLook.attach(this.camera.cameraInstance);
      },
```

(Removes the console.log; we now do real work.)

In `dispose()`, before `this.camera.cancelTween?.()`, add:

```javascript
    this.firstPersonLook.detach();
```

- [ ] **Step 3: Manual verification**

Run: `npm run dev`
Open: http://localhost:5173/ and enter the scene.

Expected:
- Click the ladybug → camera dives → upon arrival, browser asks to lock the cursor (or silently locks it on subsequent visits)
- Move the mouse → camera rotates smoothly (yaw with horizontal motion, pitch with vertical motion)
- Try looking straight up: camera stops at ~80° from horizon (does not flip over)
- Try looking straight down: camera stops at ~-80°
- Yaw is unbounded (you can spin in circles)
- If you press ESC the cursor unlocks (browser default behavior) but the camera stays at bug position — full ESC handling lands in Task 6

To recover, refresh the page.

If pointer lock is denied (e.g., browser blocked it), the FP look should still work as long as the cursor is over the canvas, just without the lock. Verify by clicking the ladybug a second time and rejecting the pointer lock prompt — mouse motion should still rotate the camera.

- [ ] **Step 4: Commit**

```bash
git add src/Game/Possession/FirstPersonLook.class.js src/Game/Possession/PossessionManager.class.js
git commit -m "feat(possession): FirstPersonLook control + attach after dive

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: ESC to exit + return dive + exit banner UI

**Files:**
- Modify: `src/Game/Possession/PossessionManager.class.js`

- [ ] **Step 1: Add keyboard listener and exit logic**

In `src/Game/Possession/PossessionManager.class.js`:

In the constructor, alongside the other event handler bindings (after `this._onPointerDown = ...`), add:

```javascript
    this._onKeyDown = (e) => this.handleKeyDown(e);
```

After the existing `this.canvas.addEventListener` calls, add:

```javascript
    document.addEventListener('keydown', this._onKeyDown);
```

In the `beginPossession()` `onComplete` callback (after `this.firstPersonLook.attach(...)`), add:

```javascript
        this.hint.showExitBanner();
```

Add the new method below `beginPossession()`:

```javascript
  handleKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (this.state !== PossessionState.POSSESSED) return;
    this.endPossession();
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
        this.setState(PossessionState.OBSERVER);
        this.camera.controls.target.copy(this.savedObserverTarget);
        this.camera.controls.enabled = true;
        this.camera.controls.update();
      },
    });
  }
```

In `dispose()`, after the existing `removeEventListener` calls, add:

```javascript
    document.removeEventListener('keydown', this._onKeyDown);
```

- [ ] **Step 2: Manual verification — full possession loop**

Run: `npm run dev`
Open: http://localhost:5173/ and enter the scene.

Expected full loop:
1. Default state: orbit controls work normally
2. Hover ladybug → highlight + tooltip
3. Click ladybug → camera dives (~1.2s)
4. Pointer lock prompt appears, accept it (or first-time chrome may auto-lock)
5. Bottom-right banner appears: "按 ESC 退出附身"
6. Mouse moves rotate the camera
7. Press ESC → pointer lock releases AND camera smoothly returns to original observer position (~0.8s) AND banner fades out
8. After return, orbit controls work normally again — drag rotates, scroll zooms
9. Hover ladybug again → loop repeats

Failure modes to watch for:
- Pressing ESC during the dive (TRANSITIONING_IN) should do nothing — the state guard ignores it
- Pressing ESC twice rapidly should not cause a double-tween or weird state — first ESC triggers TRANSITIONING_OUT, second ESC is ignored by state guard
- After return, if you can't drag the camera, OrbitControls.enabled wasn't restored

- [ ] **Step 3: Commit**

```bash
git add src/Game/Possession/PossessionManager.class.js
git commit -m "feat(possession): ESC exit + return dive + exit banner

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: Edge case polish (visibility, GSAP kill on dispose)

**Files:**
- Modify: `src/Game/Possession/PossessionManager.class.js`

This task addresses spec §6's edge cases that aren't already covered.

- [ ] **Step 1: Add visibilitychange handler (pause look when window blurs)**

In the constructor, add to the bindings (after `this._onKeyDown`):

```javascript
    this._onVisibility = () => this.handleVisibility();
```

After the existing `document.addEventListener('keydown', ...)`, add:

```javascript
    document.addEventListener('visibilitychange', this._onVisibility);
```

Add the handler method (place it after `handleKeyDown`):

```javascript
  handleVisibility() {
    if (this.state !== PossessionState.POSSESSED) return;
    if (document.visibilityState === 'visible') {
      this.firstPersonLook.resume();
    } else {
      this.firstPersonLook.pause();
    }
  }
```

In `dispose()`, after the keydown removal, add:

```javascript
    document.removeEventListener('visibilitychange', this._onVisibility);
```

- [ ] **Step 2: Verify dispose cleans up an in-flight tween**

The Camera class already kills `_tween` on a fresh `tweenTo` call. We also call `this.camera.cancelTween?.()` in PossessionManager.dispose(). Verify by reading both lines exist.

Confirm `src/Game/Possession/PossessionManager.class.js` `dispose()` includes:

```javascript
    this.firstPersonLook.detach();
    this.camera.cancelTween?.();
    this.camera.controls.enabled = true;
```

If any line is missing, add it.

- [ ] **Step 3: Manual verification — edge cases**

Run: `npm run dev`
Open: http://localhost:5173/ and enter the scene.

**Visibility test:**
1. Click ladybug → enter possession
2. Switch to another browser tab (do NOT close)
3. Move mouse around for a few seconds
4. Switch back
5. Camera should NOT have rotated while you were away (the look was paused)
6. Mouse movement now resumes rotating the camera
7. ESC returns normally

**Repeated entry test:**
1. Possess → ESC → possess again → ESC again → possess a third time
2. Each cycle should behave identically; no state leakage, no zoom drift, no console errors

**Pointer lock denial fallback:**
1. Refresh page, enter scene
2. Click ladybug
3. When the pointer lock prompt appears, click "Block" (or press the dismiss button)
4. Mouse motion should still rotate the camera (cursor visible) — degraded but functional
5. ESC still exits cleanly

**Console clean:**
- No errors or warnings throughout any of the above

- [ ] **Step 4: Commit**

```bash
git add src/Game/Possession/PossessionManager.class.js
git commit -m "feat(possession): visibility pause + dispose cleanup

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Final verification against spec §7 checklist

This task is the spec's manual acceptance test, performed in one focused pass.

**Files:** None (verification only)

- [ ] **Step 1: Walk the spec's verification checklist**

Run: `npm run dev`
Open: http://localhost:5173/ and click "Explore" to enter the scene.

Tick each item from spec §7. All must pass:

- [ ] 默认进入是 elemental 原貌（轨道相机能拖能缩放）
- [ ] 桥附近石头上有一只可见的瓢虫 (placement may be near bridge area, not literally on a rock)
- [ ] 鼠标移到瓢虫上有高亮 + tooltip "点击附身"
- [ ] 点击瓢虫 → 相机平滑俯冲约 1.2s 到瓢虫视角，期间 OrbitControls 不响应
- [ ] 附身后鼠标移动 = 相机旋转，pitch 不会翻过头
- [ ] 右下角看到 "ESC 退出附身" 提示
- [ ] 按 ESC → 相机平滑退回原观察位约 0.8s
- [ ] 退出后轨道相机恢复正常
- [ ] 整个过程控制台无报错
- [ ] FPS 不低于 elemental 原版 90% (open `?mode=debug` and check the perf monitor; if FPS is significantly down, profile)

If any item fails, file the issue and revisit the relevant task. Do not commit a "fix" at this stage — open the spec/plan for an explicit follow-up task.

- [ ] **Step 2: If all green, tag the prototype**

```bash
git tag -a inc1-ladybug-possession -m "Increment 1: ladybug possession prototype complete"
git log --oneline -10
```

This creates a recoverable checkpoint before Increment 1.5 / 2 begins.

---

## Self-Review Notes

Spec coverage check (against [2026-05-11-ladybug-possession-prototype-design.md](../specs/2026-05-11-ladybug-possession-prototype-design.md)):

- §1 Goal → fully covered by full task chain
- §2 Decisions → embedded throughout (desktop-only, ladybug, OrbitControls retained, click+dive, look-only, single-camera/swap-controls)
- §3 State machine → Tasks 4 / 6 implement all 4 states + transitions
- §4 File clean-up → all 4 new files + 3 modifications produced across Tasks 1-6
- §5 Data flow → matches implementation in Tasks 4-6
- §6 Edge cases → Task 7 handles visibility + GSAP kill; pointer-lock fallback already inside FirstPersonLook (Task 5)
- §7 Verification checklist → Task 8 walks every item
- §8 Out-of-scope items → enforced by NOT being in any task

Type/method consistency check:
- `Ladybug.getEyePosition()`, `getLookTarget()`, `getRaycastTarget()`, `setHovered()` → all defined Task 1, used Task 4
- `PossessionHint.showHoverTooltip(x, y)`, `hideHoverTooltip()`, `showExitBanner()`, `hideExitBanner()` → defined Task 2, used Task 4 / Task 6
- `Camera.tweenTo({position, lookAt, fov, duration, onComplete})` + `cancelTween()` → defined Task 3, used Task 4 / Task 6 / Task 7
- `FirstPersonLook.attach(camera)`, `detach()`, `pause()`, `resume()` → defined Task 5, used Task 5 (attach), Task 6 (detach), Task 7 (pause/resume)
- `PossessionState` enum → defined Task 4, referenced Task 4 / Task 6 / Task 7

No placeholders, no TBDs, no "similar to Task N" references.
