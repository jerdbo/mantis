# Increment 2 — 村庄首站（复用 Tent + 卡片机制）· 设计文档

> 创建日期：2026-05-16
> 状态：已批准（待实施）
> 上游：[Inc 1.5 walk + cards](2026-05-13-ladybug-walk-knowledge-design.md)
> 实施基底：elemental-serenity（已有 Inc 1 / 1.5 / 1.6）

---

## 1. 目标

最小路径起步 Inc 2：在现有 elemental 场景里给已有的 `Tent`（坐标 2.5, 0.6, -9）加一个知识点。瓢虫走近触发"森林营地"信息卡。

**验证**：Inc 1.5 的"走近弹卡片"机制能否泛化到非昆虫主题（建筑/场景物）；同时为后续 VILLAGE_MAP 多房子探路。

## 2. 决策

| 议题 | 决策 | 缘由 |
|------|------|------|
| 是否新造房子 | 不造，复用已有 Tent | YAGNI；Tent 已在场景中且视觉合适 |
| 是否进屋 | 不进 | 用户主选最小路径 |
| 复用 KnowledgeSpot | 是 | Inc 1.5 已抽象好的视觉 + proximity |
| 复用 InsectInfoCard | 是 | 即使主题不是昆虫——卡片字段（name/desc/funFact）足够通用 |
| 数据扩展位置 | 现有 `docs/insects.json` 加条目 | 不另建 pois.json；待 VILLAGE_MAP 落地时再拆分 |
| 新 spot 颜色 | 0xffc857（营火黄） | 与昆虫 spot 的橙/青/粉区分开 |
| 新 spot 坐标 | (2.5, -7.5) | Tent 在 z=-9，spot 在前方 1.5 单位，从 (2.5, ?) 方向走过去自然命中 |

## 3. 文件变更

### 修改（2 个）

| 文件 | 改动 |
|------|------|
| `docs/insects.json` | 新增 `forest-camp` 条目（category=建筑）；categories 数组新增 `building` 类别 count=1 |
| `src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js` | `SPOT_DEFS` 新增第 4 项：position (2.5, 0, -7.5)，color 0xffc857，insectId 'forest-camp' |

无新文件。无新依赖。

## 4. 新数据条目

```json
{
  "id": "forest-camp",
  "name": "森林营地",
  "nameScientific": "Forest Camp",
  "category": "建筑",
  "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Camping_tent_at_dusk.jpg/440px-Camping_tent_at_dusk.jpg",
  "description": "搭在森林边缘的小型营地，用于昆虫观察者临时驻扎。帐篷选址在水源附近，方便夜间观测被光源吸引的飞行昆虫。",
  "habitat": "温带森林边缘，临近水源",
  "funFact": "野外营地选址有讲究：远离蚁巢避免入侵，但又要靠近开花植物以便观察传粉者，距离水源 30-50 米最理想。"
}
```

> 注：和昆虫条目相比少了 `diet` / `wingspan` / `lifespan`；InsectInfoCard 的 `show()` 已对缺失字段做 `|| ''` 兜底，不会崩。

categories 新增：
```json
{ "id": "building", "name": "建筑", "count": 1 }
```

## 5. 验证

- [ ] 瓢虫从初始位置走向 z- 方向（朝 Tent 走）能看到黄色发光环
- [ ] 走入 → 弹"森林营地"卡片，含图片 + 描述 + funFact
- [ ] 卡片关闭后继续走可以走出 spot 范围，再回去能再触发
- [ ] 原有 3 个昆虫 spot 不受影响
- [ ] 控制台无报错

## 6. 不做

- ❌ 真进屋 / 房子内部场景
- ❌ VILLAGE_MAP.md 全村布局（9 栋房子 + 道路）
- ❌ 房子点击交互
- ❌ 多栋房子（这次只 1 个）
- ❌ 切换到独立 village scene
- ❌ 房子拟人化角色（村长、店主等）
- ❌ 时间天气与房子的互动

## 7. 后续衔接

Inc 2 完工后选择：
- **Inc 2.5**：继续在 elemental 加 1-2 栋程序化房子（小屋 / 蘑菇屋）
- **Inc 3**：开始搭独立 village 场景（一小角，2-3 栋房子 + 短道路）
- **Inc 1.5+**：先扩展卡片为问答（MCQ）丰富现有 4 个 POI 的交互
