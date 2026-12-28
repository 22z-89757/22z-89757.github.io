# Tasks

## 1. 接入 Antigravity 背景配置与单元测试

- [x] 1.1 创建 `src/themes/antigravity/config.ts`，定义 `home` 与 `post` 模式下的 React Bits `Antigravity` 背景参数（亮白配色、`lightMode: true`、高 DPI 上限、文章模式降密降透明度并关闭点击波纹）；在 `tests/antigravity.test.mjs` 中编写模式配置单元测试并运行 `npm test` 通过。

## 2. 集成 React Bits WebGL2 背景与主题页面组件

- [x] 2.1 创建 `src/themes/antigravity/Antigravity.tsx`（基于 React Bits 原生 WebGL2 组件），支持高 DPI 像素预算、`ResizeObserver`、`IntersectionObserver`、`visibilitychange` 后台暂停、`prefers-reduced-motion: reduce` 静态构图降级及卸载时完整释放 WebGL 与事件监听；通过 `npm run build` 类型检查与 StrictMode 切换确认无控制台报错或残留循环。
- [x] 2.2 创建 `src/themes/antigravity/Antigravity.module.css` 与 `src/themes/antigravity/index.tsx`，采用 `isolation: isolate` 保证公共切换栏不被遮挡，实现极简亮白首页（站点名称、建设中提示、GitHub 链接）与低干扰高对比度文章页（保留 `#article` 锚点）；在开发模式核对桌面端与窄屏移动端首页及文章页的排版、对比度与无横向溢出。

## 3. 注册正式环境界面并同步架构与文档

- [x] 3.1 在 `src/App.tsx` 中注册 `id: 'antigravity'`、`label: '星点'` 的按需动态加载入口（正式与开发环境均生效，保留 `default` 为默认入口与 `reader` 仅开发环境可见），并更新 `README.md` 的界面与预览说明；运行 `npm test` 与 `npm run build`，检查构建产物中 `antigravity` 为独立异步 chunk 且不含 `reader` 开发示例。
- [x] 3.2 更新 `openspec/architecture.md`，在 Mermaid 架构图中新增「星点界面（正式环境）」节点并建立指向 `core` 的实线依赖，将其归入 `theme` 样式类；校验 Mermaid 语法与渲染结果，确认节点、连线和说明与实际代码依赖一致。

## 4. 端到端集成与质量验收

- [x] 4.1 运行 `npm run lint`、`npm test` 与 `npm run build`，全部零错误通过。
- [x] 4.2 通过 `npm run dev` 与 `npm run preview` 核对核心场景：正式构建首次进入默认界面时不请求 `antigravity` chunk；切换至「星点」后鼠标移动与点击呈现流光彩色微粒视差与涟漪；阅读文章切入星点界面保持地址/锚点与正文可读性；开启 `prefers-reduced-motion: reduce` 展示静态构图；在「默认」「星点」「阅读」间反复往返切换无样式污染或动画泄漏。
