# Increment 1.6 — 减热性能优化 · 设计文档

> 创建日期：2026-05-13
> 状态：已批准（待实施计划）
> 上游：[Inc 1 完成 tag `inc1-ladybug-possession`](../plans/2026-05-11-ladybug-possession-prototype.md)
> 实施基底：elemental-serenity（Vite 6 + Three.js 0.182 + GSAP）

---

## 1. 目标

把 elemental 场景在用户机器（特别是 Retina 笔记本）上的持续 CPU/GPU 占用降下来，解决"客户电脑发烫"的硬伤。

**量化成功标准**（基于 benchmark）：
- 平均帧时下降 ≥ 40%
- 标签页隐藏时 RAF 完全停止（验证可在 DevTools Performance 看到无 frame）
- 附身/退出 tween 在 30 fps 下依然顺滑无卡顿
- 标签页切换回来后场景立即恢复，无快进或大跳

## 2. 决策记录

| 议题 | 决策 | 缘由 |
|------|------|------|
| 优先级 | 减热优先 | 用户主选；探索类游戏对 60fps 不刚需 |
| FPS cap | 30 fps | 渲染调用减半，最大单点收益；30fps 对静谧探索场景视觉足够 |
| DPR cap | 2 → 1.5（仅 medium 默认） | Retina 像素数减 1.78x；high/ultra 用户保留原设置 |
| Visibility pause | 真停 RAF（cancelAnimationFrame） | 不依赖浏览器节流；明确控制；与已有附身 visibility 监听独立 |
| Render-on-demand | 不做 | 场景 shader 全部 time-based（水/风/萤火虫），按需渲染不可行 |
| 自适应 DPR | 不做（YAGNI） | 当前没有数据证明需要；保留为未来 backlog |
| 用户可调 FPS/DPR slider | 不做（YAGNI） | medium 默认改完已能解决发烫；UI 改动留给未来 |
| Benchmark 方式 | 复用 `three-perf` + `stats.js` HUD 手动采样 | 已有基础设施；不引入新依赖 |

## 3. 三项优化

### 3.1 FPS cap 30

**位置**：`src/Game/Utils/Time.class.js`

**当前行为**：`animate()` 每个 RAF 直接 `trigger('animate')`，无节流。

**改动**：
```
animate():
  currentTime = performance.now()
  rawDelta = currentTime - this.current
  accumulator += rawDelta
  this.current = currentTime

  if accumulator >= TARGET_FRAME_MS:   // 1000 / 30 ≈ 33.33 ms
    this.delta = min(accumulator / 1000, 0.1)
    this.elapsedTime = (currentTime - this.start) / 1000
    this.trigger('animate')
    accumulator = accumulator % TARGET_FRAME_MS  // 残余留给下一帧

  this.#rafId = requestAnimationFrame(animate)
```

**关键点**：
- RAF 仍然每帧触发（让浏览器自行节流到屏幕刷新率）
- 但 `'animate'` 事件按 30fps 节流——所以 `world.update()` / `renderer.update()` 实际只跑 30 次/秒
- delta 用累积值（不是 raw frame delta），保证 shader 时间推进与挂钟一致
- 残余 delta 余数继承（`accumulator % TARGET_FRAME_MS`），避免长期漂移

**目标常量**：
```javascript
const TARGET_FPS = 30;
const TARGET_FRAME_MS = 1000 / TARGET_FPS;  // 33.33
```

### 3.2 DPR cap 2 → 1.5（medium 默认）

**位置**：`src/Game/Core/Renderer.class.js` 中 `getInitialGraphicsSettings()`

**改动**：
```javascript
const defaults = {
  antialias: false,
  shadowMapType: 'PCFShadowMap',
  pixelRatioCap: 1.5,  // was 2
};

const presetSettings = {
  low:    { ..., pixelRatioCap: 1.5 },  // was 2
  medium: { ..., pixelRatioCap: 1.5 },  // was 2
  high:   { ..., pixelRatioCap: 2 },    // unchanged
  ultra:  { ..., pixelRatioCap: 3 },    // unchanged
};
```

**影响范围**：
- 新用户（无 localStorage）：1.5（medium 默认）
- low 预设用户：从 2 降到 1.5
- medium 预设用户：从 2 降到 1.5
- high/ultra 预设用户：不变

**Retina 收益（DPR 2→1.5）**：像素数从 4x 降到 2.25x（相对逻辑分辨率），fragment shader 工作量同比例下降，约 **44% 减少**。

### 3.3 Visibility pause

**位置**：`src/Game/Utils/Time.class.js`

**当前行为**：标签页隐藏时浏览器自动把 RAF 节流到 ~1 Hz，但仍在跑（见 [Page Visibility / RAF spec](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)）。

**改动**：
```
constructor:
  this._onVisibility = () => this.handleVisibility()
  document.addEventListener('visibilitychange', this._onVisibility)

handleVisibility():
  if document.visibilityState === 'visible':
    if !this.#rafId:
      this.current = performance.now()  // 防止巨大 delta
      this.accumulator = 0
      this.#rafId = requestAnimationFrame(() => this.animate())
  else:
    if this.#rafId:
      cancelAnimationFrame(this.#rafId)
      this.#rafId = null

dispose:
  document.removeEventListener('visibilitychange', this._onVisibility)
  // 现有 cancelAnimationFrame 保留
```

**关键点**：
- 重启时 reset `current` 和 `accumulator`，否则恢复瞬间 `delta` 会是几秒甚至几分钟，shader 会瞬移
- 与 PossessionManager 已有的 visibility 监听**独立工作**：PossessionManager 暂停的是 FirstPersonLook 鼠标采集；这里暂停的是整个 RAF 循环
- 标签页隐藏时附身 tween 会被 RAF 暂停，但 GSAP 内部的 timeline 不会暂停（GSAP 用自己的 ticker）——可能造成 tween 完成时场景只更新了一帧。**这是可接受的边界情况**（用户切走再回来本就期望状态变化）

## 4. Benchmark（CLAUDE.md 硬要求）

### 4.1 测量方法

复用现有 `?mode=debug` 下的 `three-perf` 和 `stats.js`：
- `three-perf` 显示：FPS / CPU / GPU / Calls / Triangles / Memory
- `stats.js` 显示：FPS / MS / MB

### 4.2 采样流程

每次测量都用相同的场景状态：
1. 打开 http://localhost:5173/?mode=debug
2. 点击 "Explore" 进入场景
3. 等待 5 秒（让场景 warmup，shader 编译完成）
4. 把鼠标移出 canvas（避免 hover raycast 干扰）
5. 观察 30 秒
6. 记录稳定阶段的 **FPS 均值** + **CPU ms 均值** + **GPU ms 均值**

### 4.3 测量条件矩阵

| 条件 | 浏览器 | 显示器 | 备注 |
|------|--------|--------|------|
| 主测 | Chrome 最新 | Retina（DPR=2） | 用户实际场景 |
| 副测（可选） | 同上 | 非 Retina（DPR=1） | 验证非 Retina 用户也有收益 |

### 4.4 结果记录位置

测量完成后，把数据填入下表（在 spec 实施完成时由实施方填回）：

| 指标 | 优化前（baseline） | 优化后 | 变化 |
|------|---|---|---|
| FPS 均值 | TBD | TBD | TBD |
| CPU ms 均值 | TBD | TBD | TBD |
| GPU ms 均值 | TBD | TBD | TBD |
| 平均帧时（1000/FPS） | TBD | TBD | **TBD%** |

**验收门槛**：平均帧时下降 ≥ 40%，否则需排查并补充优化。

## 5. 文件清单

### 修改（2 个）

| 文件 | 改动 |
|------|------|
| `src/Game/Utils/Time.class.js` | (a) 加 `TARGET_FPS=30` 常量 + delta 累积器；(b) 加 `visibilitychange` 监听 + `handleVisibility()`；(c) `dispose()` 增加 visibility 监听清理 |
| `src/Game/Core/Renderer.class.js` | `getInitialGraphicsSettings()` 中 `defaults.pixelRatioCap` 和 `low/medium` 预设 `pixelRatioCap` 都从 2 改为 1.5 |

### 新建（0 个）

无新文件。无新依赖。

## 6. 边界情况

| 情况 | 处理 |
|------|------|
| 标签页隐藏时 GSAP tween 仍在跑 | 接受。标签页恢复时 tween 已完成或推进了相应时间，对附身体验无影响 |
| 标签页隐藏 → 恢复瞬间 delta 巨大 | `handleVisibility()` 恢复时 reset `current` + `accumulator`，下一帧 delta 从 0 开始 |
| 用户已设 `graphicsQuality=high/ultra` | 不受 DPR 默认值改动影响（high=2, ultra=3 不变） |
| 30fps 下 FirstPersonLook 鼠标灵敏度感觉变慢 | 鼠标 deltas 是按 mousemove 事件累积，不依赖渲染帧率，灵敏度不变 |
| GSAP tween 在 30fps 下卡顿 | GSAP 用自己的 ticker（独立于 RAF cap），仍按 60fps 推进；只是渲染按 30fps 出帧 |
| 自定义 `customPixelRatio` 用户 | 不受影响（走 `quality === 'custom'` 分支） |

## 7. 验证清单（手动）

提交前手动跑一遍：

- [ ] **基线测量**：在 main 分支当前状态记录 FPS/CPU/GPU 均值（30s 采样）
- [ ] **应用优化**：在新分支跑同样的采样，记录新数据
- [ ] **平均帧时对比**：≥ 40% 下降
- [ ] **附身流程**：30fps 下点击瓢虫 → 俯冲 → ESC 退出，全程顺滑无卡顿
- [ ] **标签页切换**：附身/观察都试，切走 5 秒回来后场景立刻恢复正常，无快进
- [ ] **DevTools Performance 录像**：标签页隐藏时 main 线程的 RAF 调用消失（用 Performance tab 验证）
- [ ] **`?mode=debug` 仍工作**：three-perf HUD 和 stats.js 都能正常显示
- [ ] **localStorage 用户**（手动设 `gameSettings.graphicsQuality='high'`）：DPR 仍为 2，不被默认值改动影响
- [ ] **控制台无报错**

## 8. 范围边界（明确不做）

- ❌ 自适应 DPR（FPS 跌了自动降）
- ❌ 用户可调 FPS slider / DPR slider 在设置 UI 里
- ❌ 阴影优化（shadow map size / cascade）
- ❌ 粒子/萤火虫数量调整
- ❌ 渲染管线重构
- ❌ 移动端适配
- ❌ 修改 high/ultra 预设的 DPR 值

## 9. 后续衔接

Inc 1.6 完工 + benchmark 验收通过后，按用户路线推进：
- **Inc 1.5**：瓢虫地面行走 + 知识问答（在 elemental 场景里继续打磨附身机制）
- **Inc 2**：开始搭 VILLAGE_MAP 多区域，验证场景质感

性能 backlog（如果未来发现需要）：
- 自适应 DPR
- 阴影优化
- 远景 LOD
