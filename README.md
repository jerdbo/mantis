# 昆虫社 · 生态缸

> 基于 [Elemental Serenity](docs/ELEMENTAL_README.md) 二次开发的 3D 昆虫探索体验

## 快速开始

```bash
npm install      # 安装依赖
npm run dev      # 开发模式 (http://localhost:5173)
npm run build    # 生产构建
npm run preview  # 预览构建产物
```

调试模式：在 URL 末尾加 `?mode=debug` 开启 FPS / lil-gui 控制面板。

## 文档导航

| 文档 | 说明 |
|------|------|
| [docs/SPEC.md](docs/SPEC.md) | 产品定位 |
| [docs/PROTOTYPE.md](docs/PROTOTYPE.md) | 房间原型设计 |
| [docs/UI-GUIDE.md](docs/UI-GUIDE.md) | UI 设计指南 |
| [docs/GAME-DESIGN.md](docs/GAME-DESIGN.md) | 探索玩法设计（核心交互） |
| [docs/VILLAGE_MAP.md](docs/VILLAGE_MAP.md) | 村庄布局规划 |
| [docs/insects.json](docs/insects.json) | 5 种昆虫的知识题库 |
| [docs/reference.jpg](docs/reference.jpg) | 视觉参考（四季对比图） |
| [docs/ELEMENTAL_README.md](docs/ELEMENTAL_README.md) | 基底项目说明 |

## 技术栈

继承 Elemental Serenity：Vite 6 · Three.js 0.182 · GSAP · GLSL Shaders · lil-gui

## 致谢

3D 场景与 shader 基底来自 [Elemental Serenity](https://github.com/) (MIT License, see [LICENSE](LICENSE))。
