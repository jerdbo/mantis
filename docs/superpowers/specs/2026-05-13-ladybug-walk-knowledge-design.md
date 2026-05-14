# Increment 1.5 — 瓢虫行走 + 知识信息卡 · 设计文档

> 创建日期：2026-05-13
> 状态：已批准（待实施计划）
> 上游：[Inc 1.6 perf](2026-05-13-perf-heat-reduction-design.md), [Inc 1 spec](2026-05-11-ladybug-possession-prototype-design.md)
> 实施基底：elemental-serenity（Vite 6 + Three.js 0.182 + GSAP）

---

## 1. 目标

在 Inc 1 附身机制基础上，加入两个能形成闭环的玩法：

1. **WASD 控制瓢虫地面行走**——附身后玩家用键盘移动瓢虫，相机跟随
2. **走近知识点自动弹信息卡**——场景里 3 个发光标记，瓢虫走入触发范围弹出昆虫信息卡（来自 `docs/insects.json`）

形成"探索 → 发现 → 阅读 → 继续探索"的小型循环。

**成功标准**：附身后能流畅 WASD 走动，走到任一知识点会无感知弹卡，关掉卡片继续走，整个 loop 顺滑无 bug。

## 2. 决策记录

| 议题 | 决策 | 缘由 |
|------|------|------|
| 行走控制 | WASD 玩家控制 | 用户主选；探索感最强 |
| WASD 方向参考 | 相机朝向（yaw 投影到 xz 平面） | FPS 标准做法，符合直觉 |
| Y 轴高度 | 固定 y=0.2（近地面浮空） | 地形是 flat-ish，先不查地形高度，留作未来 |
| 碰撞检测 | 不做 | 原型阶段 YAGNI；瓢虫极小，碰撞不显眼 |
| 走出场景边界 | clamp xz 到 ±15 | 软边界，避免瓢虫飞到天涯海角 |
| 知识点触发 | 走近自动弹（半径 ~1.5 单位） | 用户主选，探索体验最强 |
| 知识内容 | 信息卡（无 MCQ） | 用户主选，最小实施验证机制 |
| 知识点数量 | 3 个 | 足够形成探索感，不淹没场景 |
| 知识点 → 昆虫映射 | 硬编码 3 对 | 不做配置文件；坐标和 insectId 直接写在 KnowledgeSpotManager |
| 重复触发 | 走出后再回来才能再次触发 | 简单的"已访问→需要重新进入"状态机 |
| 卡片关闭 | ESC 或点击关闭按钮 | ESC 多义性需在 PossessionManager 里分流 |
| ESC 优先级 | 卡片打开时 ESC 关卡片，否则 ESC 退附身 | 卡片状态高于附身状态 |
| 卡片打开时是否暂停 WASD 和 look | 暂停 | 阅读时不希望角色乱动 |
| 多卡片重叠 | 不可能（一次只可能在一个 spot 范围） | 设计上保证 spot 半径不重叠 |
| 数据来源 | `docs/insects.json` 直接 import | Vite 支持 JSON import，无需 fetch |

## 3. 状态机扩展

Inc 1 的 PossessionState 不变（OBSERVER / TRANSITIONING_IN / POSSESSED / TRANSITIONING_OUT）。

POSSESSED 状态下新增子状态：

```
POSSESSED
   ├── WALKING       (默认；WASD 接受输入；FirstPersonLook 接受鼠标；KnowledgeSpotManager 检测 proximity)
   └── READING_CARD  (信息卡打开；WASD 暂停；FirstPersonLook 暂停；ESC 关卡片回到 WALKING)
```

转移：
- WALKING → READING_CARD: 走近未访问 spot
- READING_CARD → WALKING: 关闭卡片（ESC / 按钮）
- POSSESSED → TRANSITIONING_OUT: ESC（仅当 sub-state == WALKING）

## 4. 文件清单

### 新建（4 个）

| 文件 | 职责 |
|------|------|
| `src/Game/Possession/LadybugController.class.js` | WASD 输入采集；每帧把方向矢量转为相机相对位移；clamp 边界；输出新的 ladybug.position |
| `src/Game/World/Components/KnowledgeSpot/KnowledgeSpot.class.js` | 单个知识点的视觉表现（点光源 + 旋转环 + 浮粒子）；持有 `insectId`；暴露 `getPosition()` |
| `src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js` | 实例化 3 个 spots（硬编码坐标+insectId）；每帧检测瓢虫距离最近 spot；状态机：未访问 → 进入半径触发 onEnter → 离开半径回到未访问 |
| `src/Game/UI/InsectInfoCard.class.js` | DOM 卡片：图片 + 名字 + 学名 + 描述 + funFact + 关闭按钮；`show(insectData)` / `hide()` |

### 修改（3 个）

| 文件 | 改动 |
|------|------|
| `src/Game/World/Components/Ladybug/Ladybug.class.js` | 新增 `setGroundPosition(x, z)` 方法；`getEyePosition()` 改为从 `this.group.position` 实时算（之前用 `this.position` 缓存值，但 Inc 1 没改 group.position 所以无差异；这里要确保实时性） |
| `src/Game/Possession/PossessionManager.class.js` | (a) 引入 LadybugController + InsectInfoCard 引用；(b) 新增 sub-state（WALKING / READING_CARD）；(c) `update(delta)` 方法：POSSESSED + WALKING 时调用 LadybugController.update + 同步 camera.position 到 bug.getEyePosition() + 触发 KnowledgeSpotManager.checkProximity；(d) `handleKeyDown` 分流：READING_CARD 时 ESC 关卡片，WALKING 时 ESC 退附身 |
| `src/Game/Game.class.js` | 实例化 KnowledgeSpotManager + InsectInfoCard，传入 PossessionManager；在 `update()` 里调用 `possessionManager.update(this.time.delta)` |

### 修改（数据，1 个）

| 文件 | 改动 |
|------|------|
| `docs/insects.json` | 新增 1 条 `ladybug` 条目（瓢虫 / Coccinellidae）。其他 5 条不变 |

无新依赖。

## 5. 数据流

### WASD 行走

```
keydown w/a/s/d   → LadybugController.keysDown[key] = true
keyup   w/a/s/d   → LadybugController.keysDown[key] = false

PossessionManager.update(delta)  (每帧；只在 POSSESSED + WALKING 触发)
  ├── LadybugController.update(delta, camera)
  │     ├── 计算 forward = camera.forward 投影到 xz 平面（归一化）
  │     ├── 计算 right = forward × worldUp
  │     ├── moveDir = forward * (W?+1:0 + S?-1:0) + right * (D?+1:0 + A?-1:0)
  │     ├── normalize moveDir if length > 0
  │     ├── newPos = ladybug.position + moveDir * SPEED * delta
  │     ├── clamp newPos.x/z 到 [-15, 15]
  │     └── ladybug.setGroundPosition(newPos.x, newPos.z)
  ├── camera.position.copy(ladybug.getEyePosition())
  └── KnowledgeSpotManager.checkProximity(ladybug.position)
```

`SPEED` = 1.8 unit/sec（瓢虫小步快跑感）

### 知识点 proximity 检测

```
KnowledgeSpotManager.checkProximity(ladybugPos)
  for each spot:
    distXZ = ladybugPos.distanceToXZ(spot.getPosition())
    if !spot.visited && distXZ < TRIGGER_RADIUS:        // 进入
        spot.visited = true
        onEnter(spot)
    if spot.visited && distXZ > TRIGGER_RADIUS + 0.3:   // 离开（带 0.3 hysteresis 避免抖动）
        spot.visited = false
        // 离开不触发任何事件，只是允许下次再触发
```

`TRIGGER_RADIUS` = 1.5

`onEnter(spot)` 回调：
```
PossessionManager.subState = READING_CARD
LadybugController.pause()  // 停止 WASD 采集
firstPersonLook.pause()    // 停止鼠标采集
infoCard.show(insectsJson.find(i => i.id === spot.insectId))
```

### 卡片关闭

```
infoCard 的 close button click  → infoCard.hide() + manager.onCardClosed()
ESC 在 PossessionManager.handleKeyDown:
  if subState == READING_CARD:
    infoCard.hide()
    manager.onCardClosed()
    return
  else if state == POSSESSED && subState == WALKING:
    endPossession()  // 现有逻辑

manager.onCardClosed():
  PossessionManager.subState = WALKING
  LadybugController.resume()
  firstPersonLook.resume()
```

## 6. 知识点布局

3 个 spot，硬编码坐标（场景内可达区域）：

| # | (x, z) | insectId | 视觉颜色 | 旁边什么物体（参考点） |
|---|--------|----------|----------|------------------------|
| 1 | (-5, 4) | `monarch-butterfly` | #ff6b35（橙） | 桥附近灌木 |
| 2 | (3, -3) | `jewel-beetle` | #00d4aa（青） | 树丛附近 |
| 3 | (-3, -7) | `orchid-mantis` | #ff85b8（粉） | 远处空地 |

瓢虫初始位置 (-7, 0.2, 1.5)；3 个 spot 距离都在 5-10 单位，需要主动走过去。

视觉表现（每个 spot）：
- 半透明发光环（CircleGeometry + emissive material），y=0.05，朝上
- 中心 PointLight（颜色匹配 spot color，强度 1.5，距离 3）
- 缓慢旋转 + 上下浮动（sin wave）

新增条目 `ladybug`：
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

`category` 加到 categories 数组。

## 7. 边界情况

| 情况 | 处理 |
|------|------|
| 走出 ±15 边界 | clamp，瓢虫"撞"在透明墙；无视觉反馈（YAGNI） |
| WASD 同时按 W+S 或 A+D | 抵消，moveDir 长度为 0，不动 |
| 卡片打开期间窗口失焦 | FirstPersonLook 已 pause；新加 LadybugController.pause；keyup 事件可能丢失，所以 resume 时清空 keysDown |
| 卡片打开期间 ESC 又按 ESC（重复触发） | 第一次 ESC 关卡片，第二次因 subState 已是 WALKING，触发退附身——属预期行为；用户连按 ESC 是退出意图 |
| 退附身（endPossession）时卡片仍开 | endPossession 先调用 infoCard.hide() + 重置 subState，再走原 tween 逻辑 |
| 瓢虫穿过水面 | 视觉上看着穿，但 y=0.2 低于水面（水面 y≈0.3 浮动），可能被遮挡——可接受 |
| 知识点彼此距离过近 | 设计阶段已保证 ≥4 单位间隔；进入 spot1 触发后走到 spot2 范围才能再触发新卡 |
| 多次访问同一 spot | hysteresis 设计：必须先离开 ≥1.8 单位才能再次触发 |
| WASD 在 OBSERVER 状态下被按 | LadybugController 仅在 POSSESSED + WALKING 才采集；state guard |

## 8. 验证清单（手动）

- [ ] 默认观察者视角 WASD 不响应（state guard）
- [ ] 点击瓢虫附身 → 俯冲后 WASD 能控制瓢虫前后左右走
- [ ] WASD 方向相对相机朝向（看哪走哪）
- [ ] 走到 (-5, 4) 附近的橙色发光环 → 自动弹出帝王蝶卡片
- [ ] 卡片显示：图片、中文名、学名、description、funFact、关闭按钮
- [ ] 卡片打开时 WASD 无效，鼠标移动相机不转
- [ ] 点击卡片关闭按钮或按 ESC → 卡片消失，恢复 WASD + look
- [ ] 走出 spot 范围后再回去 → 卡片再次触发（不被 visited 状态卡死）
- [ ] 走到边界 (±15) 不能再越过
- [ ] 走到第二个 spot (3, -3) → 触发吉丁虫卡片
- [ ] 走到第三个 spot (-3, -7) → 触发兰花螳螂卡片
- [ ] 卡片关闭后按 ESC → 退出附身（不再是关卡片）
- [ ] 标签页切换走开 5s 回来 → WASD 状态干净（不会因为 keyup 丢了一直前进）
- [ ] 控制台无报错
- [ ] 30fps 下 WASD 移动顺滑无明显卡顿

## 9. 范围边界（明确不做）

- ❌ 知识问答 MCQ（仅信息卡）
- ❌ 收集进度 / 解锁系统
- ❌ 瓢虫飞行（只能走）
- ❌ 物理碰撞（树木、石头都能穿）
- ❌ 地形高度查询（瓢虫永远 y=0.2）
- ❌ 移动端触屏控制
- ❌ 音效（关卡音、走路声、翻书声）
- ❌ 知识点配置文件化
- ❌ 多语言切换
- ❌ 卡片动画（淡入淡出靠 CSS transition 即可，不上 GSAP）

## 10. 实现参考

参考 bruno-simon 的 [folio-2019](https://github.com/brunosimon/folio-2019)，模式高度对齐：

| 我们的组件 | bruno-simon 对应 | 借鉴点 |
|-----------|-----------------|-------|
| `LadybugController` | `src/javascript/Controls.js` | 键盘 keydown/keyup → `actions` 字典；每帧从 actions 计算 axis vector；focus loss 时清空 actions |
| `KnowledgeSpot` + `Manager` | `src/javascript/World/Areas/Area.js` + `Areas.js` | Area 用碰撞球 + 进入回调；每帧 `update()` 测距；进入时 `in = true` 触发回调；离开时 `in = false`；自然形成 hysteresis |
| `InsectInfoCard` | `src/javascript/Project.js` 的 info HTML overlay | DOM 元素 + show/hide + CSS transition |
| `PossessionManager.update(delta)` | `src/javascript/World/index.js` 的 `update()` | 集中调用 controller / areas / camera follow |

**不抄的部分**：
- 物理（cannon.js）——瓢虫不需要刚体
- 车辆控制（轮子、转向、漂移）——瓢虫只是步行
- 后处理（bloom、glitch）——elemental 已有自己的渲染管线

**关键代码片段**（直接搬运 bruno-simon 的 Area 模式）：

```javascript
// 借自 folio-2019 Area.js 的 update 逻辑
update() {
  const distance = this.camera.position.distanceTo(this.position);
  if (distance < this.halfExtents) {
    if (!this.isIn) {
      this.isIn = true;
      this.trigger('in');
    }
  } else {
    if (this.isIn) {
      this.isIn = false;
      this.trigger('out');
    }
  }
}
```

我们的 `KnowledgeSpotManager.checkProximity` 直接复刻这个状态切换模式（加一个 hysteresis 余量避免边界抖动）。

## 11. 后续衔接

Inc 1.5 完工 → Inc 2（VILLAGE_MAP 多区域）。届时：
- 行走机制可直接复用
- 知识点系统从硬编码 → 配置驱动
- 加入 MCQ 测验作为 Inc 2.5 / 3
