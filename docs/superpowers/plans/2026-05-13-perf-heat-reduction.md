# Increment 1.6 — 减热性能优化 · 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement FPS cap (30) + DPR cap (1.5) + visibility pause per [docs/superpowers/specs/2026-05-13-perf-heat-reduction-design.md](../specs/2026-05-13-perf-heat-reduction-design.md), targeting ≥40% average frame-time reduction.

**Architecture:** Two files modified (`Time.class.js`, `Renderer.class.js`). Time.class.js gains a delta accumulator gating the existing `'animate'` event at 30fps + a visibilitychange listener that cancels/restarts RAF. Renderer's default + low/medium quality presets get DPR cap lowered from 2 to 1.5 (high/ultra unchanged).

**Tech Stack:** Three.js 0.182, Vanilla JS. No new dependencies. Reuse existing `three-perf` HUD in `?mode=debug` for benchmark.

**Testing strategy:** No automated tests. Each task ends with a small manual smoke check (the scene renders, no errors). The spec's §4 benchmark protocol is captured in Task 5 as a separate "user-run" measurement step — implementation itself doesn't gate on it.

---

## File Structure

### Modify

| File | Change |
|------|--------|
| `src/Game/Utils/Time.class.js` | Add `TARGET_FPS=30` constant + delta accumulator gating `'animate'` event; add `visibilitychange` listener that cancels/restarts RAF; reset `current` + `accumulator` on resume to avoid jump |
| `src/Game/Core/Renderer.class.js` | In `getInitialGraphicsSettings()`: change `defaults.pixelRatioCap` and `low.pixelRatioCap` and `medium.pixelRatioCap` from 2 to 1.5 (high=2, ultra=3 unchanged) |

### Create

None. No new dependencies.

---

## Task 1: FPS cap (30) in Time loop

**Files:**
- Modify: `src/Game/Utils/Time.class.js`

- [ ] **Step 1: Replace the contents of `Time.class.js` with the FPS-capped version**

Read the current file first (it should match what's in this plan). Then write the new version:

```javascript
import EventEmitter from './EventEmitter.class';

const TARGET_FPS = 30;
const TARGET_FRAME_MS = 1000 / TARGET_FPS;

export default class Time extends EventEmitter {
  #rafId = null;

  constructor() {
    super();

    this.start = performance.now();
    this.current = this.start;
    this.elapsedTime = 0;
    this.delta = 0;
    this.accumulator = 0;

    this.#rafId = window.requestAnimationFrame(() => {
      this.animate();
    });
  }

  animate() {
    const currentTime = performance.now();
    const rawDelta = currentTime - this.current;
    this.current = currentTime;
    this.accumulator += rawDelta;

    if (this.accumulator >= TARGET_FRAME_MS) {
      this.delta = Math.min(this.accumulator / 1000, 0.1);
      this.elapsedTime = (currentTime - this.start) / 1000;
      this.trigger('animate');
      this.accumulator = this.accumulator % TARGET_FRAME_MS;
    }

    this.#rafId = window.requestAnimationFrame(() => {
      this.animate();
    });
  }

  dispose() {
    if (this.#rafId) {
      window.cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
  }
}
```

- [ ] **Step 2: Smoke check**

Run: `npm run dev`
Open: http://localhost:5173/ (or 5174) → click "Explore"

Expected:
- Scene renders, looks the same
- Stutter-free at 30fps (water animates, fireflies move)
- No console errors
- Possession flow still works (click ladybug → dive → ESC → return)

- [ ] **Step 3: Commit**

```bash
git add src/Game/Utils/Time.class.js
git commit -m "perf(time): cap render rate to 30fps via delta accumulator

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: DPR cap default 2 → 1.5

**Files:**
- Modify: `src/Game/Core/Renderer.class.js`

- [ ] **Step 1: Lower DPR defaults in `getInitialGraphicsSettings()`**

Read `src/Game/Core/Renderer.class.js` lines 34-87 to confirm current shape, then make these edits:

In `defaults`:
```javascript
const defaults = {
  antialias: false,
  shadowMapType: 'PCFShadowMap',
  pixelRatioCap: 1.5,  // was 2
};
```

In `presetSettings`:
```javascript
const presetSettings = {
  low: {
    antialias: false,
    shadowMapType: 'BasicShadowMap',
    pixelRatioCap: 1.5,  // was 2
  },
  medium: {
    antialias: false,
    shadowMapType: 'PCFShadowMap',
    pixelRatioCap: 1.5,  // was 2
  },
  high: {
    antialias: true,
    shadowMapType: 'PCFSoftShadowMap',
    pixelRatioCap: 2,  // unchanged
  },
  ultra: {
    antialias: true,
    shadowMapType: 'PCFSoftShadowMap',
    pixelRatioCap: 3,  // unchanged
  },
};
```

Important:
- **Do NOT change** `high` (still 2) or `ultra` (still 3)
- **Do NOT add comments to the file** (the comments above are for the plan reader, not the source)
- The `custom` quality branch (line ~48) is unchanged

- [ ] **Step 2: Smoke check (Retina display, default settings)**

If you have an existing `gameSettings` localStorage entry, clear it first via DevTools console:
```javascript
localStorage.removeItem('gameSettings');
```

Refresh and enter scene.

Expected:
- Scene looks slightly less sharp on Retina (may be subtle)
- No console errors
- `?mode=debug` HUD still works

- [ ] **Step 3: Commit**

```bash
git add src/Game/Core/Renderer.class.js
git commit -m "perf(renderer): lower default DPR cap from 2 to 1.5

Affects defaults + low/medium presets. high (2) and ultra (3) unchanged.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Visibility pause (cancel RAF on hidden, restart on visible)

**Files:**
- Modify: `src/Game/Utils/Time.class.js`

- [ ] **Step 1: Add visibilitychange handling to `Time.class.js`**

Replace the file contents with:

```javascript
import EventEmitter from './EventEmitter.class';

const TARGET_FPS = 30;
const TARGET_FRAME_MS = 1000 / TARGET_FPS;

export default class Time extends EventEmitter {
  #rafId = null;

  constructor() {
    super();

    this.start = performance.now();
    this.current = this.start;
    this.elapsedTime = 0;
    this.delta = 0;
    this.accumulator = 0;

    this._onVisibility = () => this.handleVisibility();
    document.addEventListener('visibilitychange', this._onVisibility);

    this.#rafId = window.requestAnimationFrame(() => {
      this.animate();
    });
  }

  animate() {
    const currentTime = performance.now();
    const rawDelta = currentTime - this.current;
    this.current = currentTime;
    this.accumulator += rawDelta;

    if (this.accumulator >= TARGET_FRAME_MS) {
      this.delta = Math.min(this.accumulator / 1000, 0.1);
      this.elapsedTime = (currentTime - this.start) / 1000;
      this.trigger('animate');
      this.accumulator = this.accumulator % TARGET_FRAME_MS;
    }

    this.#rafId = window.requestAnimationFrame(() => {
      this.animate();
    });
  }

  handleVisibility() {
    if (document.visibilityState === 'visible') {
      if (!this.#rafId) {
        this.current = performance.now();
        this.accumulator = 0;
        this.#rafId = window.requestAnimationFrame(() => this.animate());
      }
    } else {
      if (this.#rafId) {
        window.cancelAnimationFrame(this.#rafId);
        this.#rafId = null;
      }
    }
  }

  dispose() {
    if (this.#rafId) {
      window.cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
    document.removeEventListener('visibilitychange', this._onVisibility);
  }
}
```

Key points (do NOT add as comments in the file):
- Only adds the `_onVisibility` binding, the `addEventListener`, the `handleVisibility()` method, and the `removeEventListener` in `dispose()`
- Resume path resets `current` and `accumulator` to prevent a multi-second delta the first frame back

- [ ] **Step 2: Smoke check — visibility pause**

Run dev server, enter scene.

Test 1 — RAF actually stops:
1. Open DevTools → Performance tab → start recording
2. Switch to another tab for ~3 seconds
3. Switch back, stop recording
4. In the recording: during the away period, there should be no main-thread `animate` activity (no `requestAnimationFrame` ticks)

Test 2 — no time jump on resume:
1. Enter scene, observe water surface and fireflies for a moment
2. Switch tab away for ~10 seconds
3. Come back
4. Animation should pick up smoothly from where it was — no fast-forward, no glitch

Test 3 — possession unaffected:
1. Click ladybug → dive → ESC → return; should still work normally
2. While possessed, switch tab away then back; FirstPersonLook still responds to mouse correctly

- [ ] **Step 3: Commit**

```bash
git add src/Game/Utils/Time.class.js
git commit -m "perf(time): pause render loop when tab hidden, restart cleanly

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Benchmark capture protocol (user-run, not gating)

**Files:** None (documentation update only at the end)

This task is the spec §4 benchmark. It cannot be automated — it requires the user to open the browser, watch the HUD, and read off numbers. The implementer's job here is to provide a clean repeatable protocol and update the spec table once numbers are in.

- [ ] **Step 1: Capture baseline (run BEFORE the optimization commits land)**

If commits from Tasks 1-3 are already in: `git stash` or test on the parent commit `git checkout HEAD~3 -- src/Game/Utils/Time.class.js src/Game/Core/Renderer.class.js`, capture, then restore.

Procedure:
1. `npm run dev`
2. Open http://localhost:5173/?mode=debug
3. Click "Explore"
4. Wait 5 seconds (warmup)
5. Move mouse out of the canvas
6. Watch the `three-perf` HUD (top-left) for 30 seconds
7. Note the **stable values** of:
   - FPS (the big number)
   - CPU (ms)
   - GPU (ms)

Record these numbers; they go in spec §4.4 as `baseline`.

- [ ] **Step 2: Capture optimized (after Tasks 1-3 are committed)**

Same procedure on current HEAD with all three optimizations applied.

Record these numbers; they go in spec §4.4 as `optimized`.

- [ ] **Step 3: Update spec §4.4 with results**

Edit `docs/superpowers/specs/2026-05-13-perf-heat-reduction-design.md`. Replace the TBD table with actual numbers:

```markdown
| 指标 | 优化前（baseline） | 优化后 | 变化 |
|------|---|---|---|
| FPS 均值 | <X> | <Y> | ... |
| CPU ms 均值 | <X> | <Y> | ... |
| GPU ms 均值 | <X> | <Y> | ... |
| 平均帧时（1000/FPS） | <X> ms | <Y> ms | **<Z>%** |
```

Compute frame time as `1000/FPS`. Compute reduction as `(baseline - optimized) / baseline * 100`.

If the reduction is **< 40%**, do NOT pretend it passed — flag it back to the user; the spec sets the bar.

- [ ] **Step 4: Commit the spec update**

```bash
git add docs/superpowers/specs/2026-05-13-perf-heat-reduction-design.md
git commit -m "docs: record Inc 1.6 benchmark results

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Final verification + tag

**Files:** None (verification only)

- [ ] **Step 1: Walk the spec §7 verification checklist**

- [ ] 平均帧时下降 ≥ 40%（Task 4 已记录）
- [ ] 附身流程顺滑：点击瓢虫 → 俯冲 → ESC 退出
- [ ] 标签页切换 5 秒回来，场景立刻恢复，无快进
- [ ] DevTools Performance 录像：标签页隐藏期间无 RAF 调用
- [ ] `?mode=debug` 下 three-perf HUD 和 stats.js 正常显示
- [ ] localStorage 设 `gameSettings.graphicsQuality='high'` 后 DPR 仍为 2
- [ ] 控制台无报错

- [ ] **Step 2: Tag the increment**

```bash
git tag -a inc1.6-perf-heat-reduction -m "Increment 1.6: render rate cap + DPR cap + visibility pause"
git log --oneline -10
```

---

## Self-Review Notes

Spec coverage check (against [2026-05-13-perf-heat-reduction-design.md](../specs/2026-05-13-perf-heat-reduction-design.md)):

- §1 Goal (40% frame time reduction) → Task 4 measures, Task 5 verifies
- §2 Decisions (FPS=30, DPR=1.5 medium only, true RAF pause) → Tasks 1, 2, 3 implement exactly
- §3.1 FPS cap → Task 1
- §3.2 DPR cap → Task 2 (only defaults + low/medium)
- §3.3 Visibility pause → Task 3 (with `current`/`accumulator` reset on resume)
- §4 Benchmark → Task 4 (with explicit non-gating note that user runs it)
- §5 Files (Time.class.js + Renderer.class.js) → Tasks 1-3 cover both
- §6 Edge cases → covered by Task 3 (resume reset), Task 2 smoke check (clear localStorage)
- §7 Verification checklist → Task 5 walks every item
- §8 Out-of-scope → enforced by NOT being in any task

Type/method consistency:
- `TARGET_FPS`, `TARGET_FRAME_MS`, `accumulator`, `_onVisibility`, `handleVisibility()` — defined Task 1 / 3, used same task
- No cross-file type dependencies (the two files are independent)

No placeholders, no TBDs in plan. The spec's `<X>/<Y>/<Z>` placeholders are filled by Task 4 (explicitly noted as user-run measurement).
