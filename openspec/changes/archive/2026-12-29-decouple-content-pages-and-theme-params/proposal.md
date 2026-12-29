# Proposal

## Why

当前「字符」与「星点」两套主题在进入内容页（`Blog`、文章详情、`Works`、`Toys`、`About` 等）时，仍然把主页的动态 Canvas 画布垫在最底层，再叠加半透明浮层卡片，既干扰阅读又在内容页空跑动画；同时，「字符」主题的参数面板目前硬编码在单个主题内部、全站所有页面常驻且刷新即丢失，无法作为统一的可选扩展机制复用到后续主题（如 `星点`、`AWK OS`、`Pixel World`）。

## What Changes

- **主页与内容页解耦**：两套现有主题（`glyph-orbit`、`antigravity`）在非首页路由下不再挂载主页动态画布，也不再以“主页背景 + 浮层弹窗”的形式套壳，改用独立内容页布局，同时保留各主题专属的暗色 / 亮白视觉语言及后续按主题定制内容页结构的能力。
- **在 `ThemeHost` 中引入可选「主题参数」槽位（方案 B）**：由共享核心提供统一的左下角「主题参数」折叠入口与面板容器；主题仅在需要调参的页面（本次为「字符」主题首页）向核心注册参数面板，进入内容页或未声明参数的主题（如当前「星点」主题）时入口自动隐藏。
- **按主题 ID 持久化主题参数**：在共享核心提供轻量的主题参数持久化能力（`localStorage`，按主题 ID 隔离存储，存储受限时降级到内存态），刷新页面或切换主题后再切回时保留用户已调参数，点击「重置」恢复默认值并清除对应存储。
- **同步现有规范与架构图**：更新 `particle-parallax-theme` 中关于文章页保留背景微粒的旧要求，并更新 `openspec/architecture.md` 的共享核心职责描述。

## Capabilities

### New Capabilities

- `theme-params-slot`: 由 `ThemeHost` 统一管理的可选左下角「主题参数」入口、按需显隐生命周期与按主题 ID 隔离的参数持久化机制。
- `theme-content-pages`: 主页与内容页视觉及画布生命周期解耦规范，确保内容页独立成页、不以主页画布垫底，同时支持各主题独立皮肤与扩展布局。

### Modified Capabilities

- `particle-parallax-theme`: 修改「文章阅读模式适配」需求，星点主题进入内容页与文章页时不再挂载主页微粒画布，改为独立的亮白阅读页并释放主页画布资源。
- `theme-switching`: 补充界面切换时主题参数槽位的隔离与自动清理要求，避免旧界面参数面板残留在新界面。

## Impact

- **架构影响（对照 `openspec/architecture.md`）**：
  - 涉及节点 `core`（共享核心）：`ThemeHost` 职责扩展，除「路由与历史记录 / 界面注册与切换 / 文字选择策略」外，新增「可选主题参数入口与持久化」职责；需在同一次变更中更新 `openspec/architecture.md` 中的 Mermaid `core` 节点文案及文字说明，并验证 Mermaid 渲染正常。
  - 涉及节点 `glyphOrbit`、`antigravity` 与 `core` 的交互：主题仍通过 `core` 提供的 Hook 接入（新增主题参数注册与持久化 Hook），顶层节点数量和单向依赖拓扑不变。
- **代码影响**：
  - `src/core/`：新增主题参数槽位 Context / Hook 与 `localStorage` 持久化工具；更新 `ThemeHost.tsx`、`ThemeHost.module.css`。
  - `src/themes/glyph-orbit/`：首页保留星球自转画布并通过核心槽位注册左下角参数面板（接入持久化）；内容页卸载画布、改用独立暗色内容页布局。
  - `src/themes/antigravity/`：内容页卸载 `Antigravity` 微粒画布，改用独立亮白内容页布局（暂不挂载主题参数，验证入口自动隐藏）。
  - `tests/`：新增核心参数持久化与槽位显隐测试，同步更新 `tests/antigravity.test.mjs`、`tests/glyph-orbit.test.mjs` 及浏览器端到端测试。
