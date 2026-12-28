# Design

## Context

站点已完成基于 `src/core/` 的多界面注册与按需切换架构（详见[架构总览](../../../architecture.md)）。当前 `src/App.tsx` 在正式环境仅注册默认首页 `default`，仅在开发环境额外注册阅读界面 `reader`；公共切换栏 `ThemeHost.module.css` 中的 `.toolbar` 采用 `position: absolute; z-index: 1` 悬浮在界面根组件上方，并在 `registry.options.length > 1` 时自动显示。

项目使用 React 19、TypeScript、Tailwind CSS、CSS Modules、Vite 与 Node.js 原生测试框架 `node --test`。本次变更的动机见[提案](./proposal.md)，行为契约见[规格](./specs/particle-parallax-theme/spec.md)。

## Goals / Non-Goals

**Goals:**

- 直接采用 React Bits 开源的原生 WebGL2 `Antigravity` 背景组件（零第三方 npm 依赖），还原 Google Antigravity 官网标志性的流光彩色微胶囊粒子场、深度视差与点击涟漪效果。
- 将 `home` / `post` 两种页面模式的背景参数抽离至纯 TypeScript 配置模块 `config.ts`，确保模式差异可由 `node --test` 做确定性单元测试。
- 在 React StrictMode、反复切换界面、标签页显隐切换与 WebGL 上下文丢失/恢复下保证资源完整释放与稳定渲染。

**Non-Goals:**

- 不引入 Three.js / React Three Fiber 等重型 3D 运行时依赖。
- 不修改 `src/core/` 切换核心与公共切换栏的交互协议，也不修改现有 `default` 与 `reader` 界面的视觉表现。
- 不在本变更中为正式环境引入文章路由或博客内容数据。

## Decisions

### 1. 注册标识与发布范围

- **决策**：在 `src/App.tsx` 中将新界面以稳定 ID `antigravity`、显示名称 `星点`、动态导入 `() => import('./themes/antigravity')` 注册到 `createRegistry` 的可选列表，在正式环境与开发环境同时生效；`reader` 仍保留在 `import.meta.env.DEV` 分支中。
- **理由**：符合 `theme-switching` 既有按需加载契约——访客首次打开默认首页不会请求 `antigravity` 异步 chunk，只有在点击切换或恢复本地偏好时才加载。

### 2. 渲染方案：React Bits 原生 WebGL2 着色器组件 + 纯配置模块

- **决策**：在 `src/themes/antigravity/` 下组织四个内聚文件：
  - `Antigravity.tsx`：基于 React Bits `Antigravity` 背景组件（原生 WebGL2 `#version 300 es` 实例化绘制、OKLab 亮色模式调色板、流光色场、深度视差、点击波纹、像素预算与 `dpr <= 2` 限制、内置 `ResizeObserver` / `IntersectionObserver` / `visibilitychange` / `prefers-reduced-motion` 与 WebGL 上下文清理）。
  - `config.ts`：纯 TypeScript 配置函数 `getAntigravityProps(mode)`，统一管理 `home` 与 `post` 模式的粒子数、不透明度、波速、自动巡航、点击波纹与 `lightMode: true` 参数，并由 `tests/antigravity.test.mjs` 直接测试。
  - `index.tsx` 与 `Antigravity.module.css`：界面根组件与局部样式，承载 `home` 与 `post` 两种页面模式。
- **理由**：相较于手写 Canvas 2D 近似实现，React Bits `Antigravity` 直接采用 GPU 实例化着色器还原了 Google Antigravity 官网的微胶囊环场、流光 OKLab 色彩与点击涟漪，且同样保持零额外 npm 依赖与极小异步 chunk 体积。

### 3. 亮白主题与文章模式参数适配

- **亮白底色与 OKLab 配色**：固定启用 `lightMode: true` 与 `#ffffff` 纯白基底，使用 Google 蓝/红/黄三色流光调色板（`['#2C64ED', '#F84240', '#FFD200']`）并由组件内置 OKLab 亮度限幅保证在白底上的饱和度与通透感。
- **文章模式退让**：当 `page.kind === 'post'` 时，通过 `getAntigravityProps('post')` 将粒子数降至 `700`、整体 `opacity` 降至 `0.34`，并关闭 `autoAnimate` 与 `clickRipple`，文章正文置于高对比度半透明亮白卡片容器之上。
- **减少动态效果**：当系统开启 `prefers-reduced-motion: reduce` 时，仅渲染首帧静态构图，屏蔽连续 `requestAnimationFrame` 与高频指针唤醒，避免动态刺激。

### 4. 层叠上下文与样式隔离

- **决策**：界面根容器使用 `Antigravity.module.css` 中的局部类，设置 `position: relative; isolation: isolate`（不设置正数 `z-index`）。背景容器 `.canvasWrap` 使用 `position: fixed; inset: 0; z-index: 0; pointer-events: none`（`Antigravity.tsx` 在 `window` 上监听指针，因此不阻断前景链接与按钮点击），前景内容区使用 `position: relative; z-index: 1`，顶部留足内边距避开公共切换栏。
- **理由**：保证顶部 `.toolbar`（`z-index: 1`）始终位于前景可点击，且主题局部样式完全隔离不污染其他界面。

### 5. 架构图同步维护

- **决策**：在 `openspec/architecture.md` 的 Mermaid 图中保留新增的 `antigravity("星点界面<br/>正式环境") --> core` 节点与 `theme` 样式类，并同步 `README.md` 说明。

## Risks / Trade-offs

- **WebGL2 上下文在极端环境下不可用或被回收** → 组件对 `getContext('webgl2')` 返回 `null` 安全静默降级为纯白极简页面（前景内容完整可用），并监听 `webglcontextlost` / `webglcontextrestored` 自动恢复。
- **React StrictMode 双重挂载与反复切换界面的 WebGL 上下文上限** → 卸载清理时删除 VAO、Buffer、Texture、Program，并在 canvas 脱离文档时主动调用 `WEBGL_lose_context` 回收底层上下文，避免多次切换耗尽浏览器 WebGL 上下文配额。

## Migration Plan

按需注册不影响已有默认首页访问路径；如需回退，仅需从 `src/App.tsx` 移除 `antigravity` 注册项，既有 `theme-switching` 失效偏好清理逻辑会自动回退至默认界面。
