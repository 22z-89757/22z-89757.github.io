# Proposal

## Why

当前正式环境仅提供默认首页，多界面切换能力尚未在生产站点面向访客展示。新增一套基于 React Bits `Antigravity` 背景组件（灵感源自 Google Antigravity 官网）的极简亮白彩色微粒视差界面，既能提供原汁原味的流光微粒与鼠标视差体验，也能让访客直接在正式环境体验无刷新切换。

## What Changes

- 新增独立的彩色微粒视差界面，接入零第三方依赖的原生 WebGL2 `Antigravity` 背景组件（源自 React Bits），在极简亮白底色上呈现流光多色微胶囊粒子场、鼠标视差、环场交互与点击波纹。
- 同时适配首页（站点名称、建设中提示、GitHub 链接）与文章阅读页（正文保持高对比度可读性，文章模式下降低粒子密度与不透明度并关闭点击波纹）。
- 在 `src/App.tsx` 中将新界面以按需加载方式同时注册到正式环境与开发环境，保留现有默认界面为默认入口；由于正式环境存在多个已注册界面，顶部公共切换控件将在正式环境可见。
- 尊重系统「减少动态效果」（`prefers-reduced-motion`）偏好，并在页面隐藏、失焦或卸载界面时暂停动画并完整释放 WebGL 缓冲区、纹理、着色器与事件监听。
- 本次不修改共享核心切换逻辑，不修改现有默认界面与开发阅读界面，不新增任何外部 npm 运行时依赖。

## Capabilities

### New Capabilities

- `particle-parallax-theme`: 极简亮白底色彩色微粒视差界面的视觉呈现、流光彩色粒子场与鼠标交互、文章模式适配、无障碍动态降级与 WebGL 资源生命周期清理。

### Modified Capabilities

## Impact

- 对照[架构总览](../../../architecture.md)，本次新增正式环境界面节点，需在界面层新增「星点界面（正式环境）」节点并建立指向 `core`（共享核心）的实线依赖，其余节点与核心职责不变。
- 新增 `src/themes/antigravity/` 目录（React Bits WebGL2 `Antigravity.tsx` 背景组件、`config.ts` 模式配置、界面根组件与局部样式），并更新 `src/App.tsx` 注册入口与 `README.md` 说明。
- 正式环境构建产物将包含按需拆分的新界面异步 chunk，初始加载默认界面时不请求该 chunk；继续使用 React、TypeScript、原生 WebGL2 与 CSS Modules，不新增外部依赖。
