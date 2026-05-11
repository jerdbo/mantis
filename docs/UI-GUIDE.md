# 昆虫社 UI Gestalt 设计指南

> 基于 Gestalt 视觉感知原理，针对昆虫社 H5 项目的实用设计清单
> 理论来源：memory/concepts/gestalt-visual-perception.md

---

## 核心理念

Gestalt 原则是**硬编码的感知捷径**，不是文化约定。违背它们会让用户"费力地注意"；尊重它们则降低认知负荷。

---

## ✅ 当前已做到的部分

- **相似性 (Similarity)**：昆虫卡片统一圆角 + 阴影，视觉一致
- **连接 (Connection)**：帖子列表用 gap 和背景连接相关元素
- **闭合 (Closure)**：卡片用圆角 + 阴影暗示完整区域（不需要完整边框）
- **接近 (Proximity)**：insect-grid gap: 1rem，卡片间留有呼吸空间

---

## 🔧 改进建议

### 1. 接近 (Proximity) — 间距微调

**当前问题**：section 内标题和内容间距可能不够，导致层次不清

```
建议：section h3 { margin-bottom: 1rem; }  /* 当前 0.75rem */
建议：.insect-card-body { padding: 1rem; } /* 当前 0.75rem */
```

**原理**：关联元素靠近，分隔元素远离。当前 `0.75rem` 对 H5 小屏略显拥挤。

---

### 2. 连续性 (Continuity) — 视觉流优化

**问题**：Hero 和 Header 之间没有视觉连接过渡

**建议**：在 `.hero` 顶部加一条 `1px` 渐变分隔线，与 Header 的 `linear-gradient` 形成视觉连续：

```css
.hero {
  position: relative;
}
.hero::before {
  content: '';
  position: absolute;
  top: -20px;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-primary), transparent);
}
```

---

### 3. 图形/背景 (Figure/Ground) — 增强对比

**问题**：`.tagline` 白色字体在深绿背景上透明度 0.85，夜间/弱光下阅读困难

**建议**：
```css
.tagline {
  opacity: 1;
  color: rgba(255,255,255,0.9);
}
```

---

### 4. 共同区域 (Common Region) — 强化卡片边界

当前卡片用 box-shadow 暗示区域。对昆虫百科卡片，可以加轻微边框强化"同一昆虫"的概念：

```css
.insect-card {
  border: 1px solid rgba(45, 90, 39, 0.1);
}
```

---

### 5. 相似性 (Similarity) — 帖子头像大小统一

当前 `.post-avatar` 是 emoji，大小依赖字体大小。建议明确指定：

```css
.post-avatar {
  font-size: 2rem;     /* 当前 1.8rem，略微放大 */
  line-height: 1;
  flex-shrink: 0;      /* 防止压缩 */
}
```

---

### 6. 闭合 (Closure) — 底部加载提示

"查看更多"类占位区域可以用虚线边框+闭合动画暗示可点击：

```css
.placeholder {
  border: 2px dashed rgba(45, 90, 39, 0.3);
  transition: border-color 0.2s, background 0.2s;
}
.placeholder:hover {
  border-color: var(--color-primary);
  background: #e8f5e9;
}
```

---

### 7. 导航连续性 (Continuity) — 底部固定导航（可选）

当前导航在主内容顶部。如果做底部固定 nav，需要确保：

```css
.main-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--color-bg);
  /* 底部加阴影提示层级 */
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}
```

---

## 📋 设计检查清单（每次改 UI 前过一遍）

| 原则 | 检查项 | 当前状态 |
|------|--------|---------|
| 接近 | 关联元素间距 < 分隔元素间距 | ✅ 基础 ok |
| 相似 | 同类元素视觉一致 | ✅ 卡片 ok |
| 连续 | 页面有清晰视觉流 | 🔧 可优化 |
| 闭合 | 用户能"脑补"完整形状 | ✅ 圆角 ok |
| 图形/背景 | 前景文字对比度足够 | 🔧 tagline 偏淡 |
| 共同区域 | 卡片/区域边界清晰 | 🔧 可加边框 |
| 连接 | 相关元素视觉连接 | ✅ 帖子列表 ok |

---

## 🎯 优先级

1. **P0**（用户体验直接影响）：接近性调整 (间距 0.75rem → 1rem)
2. **P1**（可快速实施）：Figure/Ground (tagline 对比度)、相似性 (avatar 大小)
3. **P2**（进阶）：连续性 (hero 分隔线)、闭合 (placeholder hover)

---

*关联理论：[[gestalt-visual-perception]], [[cognitive-load-ux-ai-products]], [[progressive-disclosure]]*
