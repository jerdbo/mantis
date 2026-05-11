# Increment 1 — 附身瓢虫原型 · 设计文档

> 创建日期：2026-05-11
> 状态：已批准（待实施计划）
> 上游设计依据：[GAME-DESIGN.md](../../GAME-DESIGN.md), [PROTOTYPE.md](../../PROTOTYPE.md)
> 实施基底：elemental-serenity（Vite 6 + Three.js 0.182 + GSAP）

---

## 1. 目标

在 elemental 现有的池塘场景里验证「观察者 ↔ 虫眼」附身机制的核心手感。这是分增量路线的第一步——先确认机制本身好玩，再去铺多区域地图和其他昆虫。

**成功标准**：玩家能从 elemental 原始视角看到一只瓢虫，点击它后相机平滑俯冲到虫眼第一人称，鼠标转头观察周围，按 ESC 平滑退回观察者视角，整个过程顺滑无感。

## 2. 决策记录

| 议题 | 决策 | 缘由 |
|------|------|------|
| 平台优先级 | 桌面先 | 原型迭代最快；移动端在 Increment 后续补 |
| 原型昆虫 | 瓢虫 | 形态简单可程序化生成；可走可飞两态都符合产品意图，但 MVP 只验证"看" |
| 观察者模式 | 沿用 elemental 原生 OrbitControls | 不动诗意基底；玩家通过转动相机寻找可交互的虫 |
| 附身触发 | 鼠标点击瓢虫 | 桌面端最直接；hover 提示告知可点 |
| 过渡动效 | 相机俯冲约 1.2s（GSAP） | 沉浸感最强；退出 0.8s |
| 虫眼玩法 | 仅环顾四周（鼠标转头） | 验证机制即可，移动留给 Increment 后续 |
| 架构 | 方案 B：单相机交换控件 | 代码量最少、状态最简、Camera 不至于变 god class |

## 3. 状态机

```
                  click ladybug                           ESC
   OBSERVER  ──────────────────►  TRANSITIONING_IN  ──────────►  POSSESSED
      ▲                                                              │
      │                                                              │ ESC
      │                          TRANSITIONING_OUT  ◄────────────────┘
      └──────────────────────────────────
                  ~0.8s GSAP tween
                                                       ~1.2s GSAP tween
```

四个状态。过渡期间所有交互输入被状态守卫忽略，避免插值被打断。

## 4. 文件清单

### 新建（4 个）

| 文件 | 职责 |
|------|------|
| `src/Game/Possession/PossessionManager.class.js` | 状态机；切换 OrbitControls / FirstPersonLook 启用；调度 GSAP 过渡；鼠标 raycast 检测命中瓢虫 |
| `src/Game/Possession/FirstPersonLook.class.js` | 极简鼠标看四周控件：PointerLock + mousemove deltas → camera euler 旋转，pitch 限 ±80°，yaw 自由 |
| `src/Game/World/Components/Ladybug/Ladybug.class.js` | 程序化几何瓢虫（红半球 + 黑点）。位置固定在桥附近一块石头上方。暴露 `setHovered(bool)` 切换 emissive 高亮 |
| `src/Game/UI/PossessionHint.class.js` | 鼠标 hover 瓢虫时浮现 tooltip "点击附身"；附身后右下角显示提示条 "ESC 退出附身" |

### 修改（3 个）

| 文件 | 改动 |
|------|------|
| `src/Game/Game.class.js` | 实例化 PossessionManager，传入 camera + world.ladybug 引用 |
| `src/Game/Core/Camera.class.js` | 把 `controls`（OrbitControls 实例）字段对外可见；新增 `tweenTo({position, lookAt, fov, duration, onComplete})` 封装 GSAP timeline，过渡期间禁用 controls |
| `src/Game/World/World.class.js` | 在构造函数末尾加 `this.ladybug = new Ladybug();` |

无新依赖。GSAP 已在 elemental 依赖中。

## 5. 数据流

### Hover 检测
```
canvas mousemove
  ─► PossessionManager.onPointerMove(event)
       ├── 仅在 OBSERVER 状态下执行
       ├── 用 THREE.Raycaster 测 ladybug 的 mesh
       └── 命中 → ladybug.setHovered(true) + PossessionHint.showTooltip(screenPos)
           没命中 → ladybug.setHovered(false) + PossessionHint.hideTooltip()
```

### 附身触发
```
canvas click
  ─► PossessionManager.onPointerDown(event)
       ├── 仅在 OBSERVER 状态执行
       ├── raycast 命中 ladybug?
       └── setState(TRANSITIONING_IN)
           camera.controls.enabled = false
           PossessionHint.hideTooltip()
           camera.tweenTo({
             position: ladybug.getEyePosition(),  // 瓢虫头顶+前方一点点
             lookAt: ladybug.getLookTarget(),     // 瓢虫前进方向上的点
             fov: 60,
             duration: 1.2,
             onComplete: () => {
               setState(POSSESSED)
               firstPersonLook.attach(camera)
               document.body.requestPointerLock()  // 失败降级见 §6
               PossessionHint.showExitHint()
             }
           })
```

> 注：`getEyePosition()` / `getLookTarget()` 的具体偏移值在实施阶段根据瓢虫实际尺寸（程序化几何，预计直径 ~0.4 单位）现场标定。设计阶段只定接口和语义。

### 退出附身
```
keydown ESC
  ─► PossessionManager.onKeyDown(event)
       ├── 仅在 POSSESSED 状态执行
       └── setState(TRANSITIONING_OUT)
           firstPersonLook.detach()
           document.exitPointerLock()
           PossessionHint.hideExitHint()
           camera.tweenTo({
             position: savedObserverPosition,
             lookAt: scene.origin,
             fov: 25,
             duration: 0.8,
             onComplete: () => {
               setState(OBSERVER)
               camera.controls.enabled = true
             }
           })
```

`savedObserverPosition` 在进入 TRANSITIONING_IN 前由 PossessionManager 缓存。

## 6. 边界情况

| 情况 | 处理 |
|------|------|
| 过渡中点击 / 按 ESC | 状态守卫早返；不响应 |
| 浏览器拒绝 PointerLock | 降级：保留鼠标可见，FirstPersonLook 改用 mousemove deltas（非锁定时鼠标越界则停止旋转）；功能不打折 |
| 附身时窗口失焦 | 监听 `visibilitychange`，可见性 false → 暂停 firstPersonLook 输入采集 |
| 窗口 resize | 复用 elemental 现有 Sizes 事件；camera.aspect/projection 自动更新；不触发状态变更 |
| GSAP 已运行时再次触发 | 不可能（状态守卫保证），但代码层为了健壮性会先 kill 旧 tween |
| ladybug 被场景物遮挡时 raycast | hover/click 失败属预期，不需特殊处理（玩家可旋转视角找到） |

## 7. 验证清单（手动）

原型阶段不写自动化测试。提交前手动跑：

- [ ] 默认进入是 elemental 原貌（轨道相机能拖能缩放）
- [ ] 桥附近石头上方有一只可见的瓢虫
- [ ] 鼠标移到瓢虫上有高亮 + tooltip "点击附身"
- [ ] 点击瓢虫 → 相机平滑俯冲约 1.2s 到瓢虫视角，期间 OrbitControls 不响应
- [ ] 附身后鼠标移动 = 相机旋转，pitch 不会翻过头
- [ ] 右下角看到 "ESC 退出附身" 提示
- [ ] 按 ESC → 相机平滑退回原观察位约 0.8s
- [ ] 退出后轨道相机恢复正常
- [ ] 整个过程控制台无报错
- [ ] FPS 不低于 elemental 原版 90%（视情况）

## 8. 范围边界（明确不做）

- ❌ 瓢虫移动（虫眼仅转头）
- ❌ 知识问答 UI / 答题
- ❌ 成就系统 / 解锁动画
- ❌ 多只瓢虫 / 其他 4 种昆虫
- ❌ 移动端触屏适配
- ❌ 新音效（保留 elemental 原音乐）
- ❌ 真实 GLB 模型（用程序化几何）
- ❌ VILLAGE_MAP 多区域场景

以上每一项都是后续 Increment 的内容。

## 9. 后续衔接

Increment 1 完工后，下一步选择（待 Inc 1 验收完才决定）：
- **Increment 1.5**：仍在 elemental 场景里，加瓢虫地面行走 + 知识问答
- **Increment 2**：开始用 elemental 技术栈搭 VILLAGE_MAP 的一小角

哪个先行取决于 Inc 1 的反馈：如果"附身"机制好玩但"光看"不够过瘾，1.5 优先；如果机制本身已经成立，2 优先验证场景质感。
