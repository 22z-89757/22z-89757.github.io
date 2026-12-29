# Design

## Context

详见 [proposal.md](./proposal.md) 的背景与动机。当前站点由 `ThemeHost` 统一管理主题切换与文字选择策略，现存两套主题为 `glyph-orbit`（字符，默认首屏暗色）和 `antigravity`（星点，按需懒加载亮色）。两套主题目前都在根组件顶层无条件挂载全屏固定背景 Canvas，导致内容页看起来像是压在主页背景上的浮层卡片；同时 `glyph-orbit` 的左下角参数栏直接硬编码在主题组件内、所有路由常驻且刷新后丢失。

约束条件：
- 必须保持 `tests/browser/navigation.test.mjs` 对首页 `main button` 数量为 `0`、320px 窄屏零横向溢出及键盘 `Tab` 顺序的约束；
- 必须保持 `antigravity` 主题的按需懒加载分包，不在首屏加载其专属代码；
- 按照 `openspec/config.yaml`，扩展 `core`（`ThemeHost`）职责时必须在同一次变更中更新 `openspec/architecture.md` 的 Mermaid 架构图。

## Goals / Non-Goals

**Goals:**
- 在 `src/core/` 引入由 `ThemeHost` 统一托管的可选左下角「主题参数」槽位（`ThemeParamsSlot` / `useThemeParamsSlot`），支持按页面按需挂载、自动显隐、`Escape` 关闭与窄屏适配；
- 在 `src/core/` 提供轻量的、按主题 ID 隔离的 `localStorage` 参数持久化工具（含 schema 校验/裁剪、JSON 容错、存储禁用降级与重置清除）；
- 将 `glyph-orbit` 与 `antigravity` 的内容页（所有 `page.kind !== 'home'` 路由）与主页动态画布解耦，内容页不渲染主页 Canvas，改用各自主题风格的独立内容页布局，并保留未来为任意主题定制独立内容页结构的空间；
- 将 `glyph-orbit` 首页参数面板迁移至核心槽位并接入持久化；`antigravity` 暂不挂载参数以验证无参数时入口自动隐藏。

**Non-Goals:**
- 不在本次变更中为「星点」主题新增参数控件（后续需要时直接复用槽位即可）；
- 不设计复杂的通用表单 Schema 生成器（各主题自由传入自己的 JSX 控件，保持核心极简且不限制未来 `AWK OS` / `Pixel World` 的参数交互形态）；
- 不改变站点现有 URL 路由结构（`/`、`/blog`、`/blog/:slug`、`/works`、`/toys`、`/toys/:slug`、`/about`）。

## Decisions

### 1. 主题参数槽位放在 `ThemeHost`（Portal / Slot 模式）而非各主题自行渲染

- **选择**：在 `ThemeHost` 中维护一个轻量的主题参数槽位状态（注册对象 `{ title: string; onReset?: () => void; render: () => ReactNode } | null`，或通过 `useThemeParamsPanel` 注册节点 / Portal 渲染到 `ThemeHost` 内部的 `<aside>`），渲染位置固定在 `ThemeHost` 根容器内、`<ThemeBoundary>` 之外的左下角。
- **理由**：
  1. 位于 `<main>` 之外，天然满足首页 `main button === 0` 及内容页键盘 `Tab` 优先聚焦 `<ReturnLink />` 的要求；
  2. `ThemeHost` 统一负责左下角定位、默认收起的「主题参数」胶囊按钮、展开弹层样式（支持通过 CSS 变量适配当前主题的暗色/亮色外观）、`Escape` 键关闭、切换主题/切换页面自动收起与清理，避免每个主题重复实现；
  3. 仅当主题在当前页面调用注册 Hook（如 `useThemeParams(...)`）时才渲染按钮，组件卸载或传入 `null` 时自动注销并隐藏，天然实现“在有需要的地方才显示”。
- **备选方案（已放弃）**：把 Dock 放在 `src/themes/shared/` 由各主题各自渲染。放弃原因是后续多套主题需要重复处理位置、收起状态和与顶栏的协调，扩展性不如 `ThemeHost` 统一托管。

### 2. 主题参数存储采用核心提供的 `createThemeParamsStore`（或 `useThemeParamsState`）+ `localStorage`

- **选择**：在 `src/core/themeParams.ts` 提供纯函数 + Hook：
  - 存储键命名：`awk-blog.theme-params.<themeId>`（与现有的 `awk-blog.theme` 命名风格一致，天然按主题 ID 隔离）。
  - 每次读取均通过主题提供的 `sanitize(raw, defaults)` 校验并裁剪非法类型或越界值，避免版本演进或脏数据导致崩溃；
  - 写入和清除包裹 `try/catch`，当浏览器禁用 `localStorage` 时静默退回内存态；
  - 调用 `reset()` 时同步恢复内存默认值并调用 `removeItem(key)` 清除存储。
- **理由**：将容错与存储细节收敛在 `core`，既方便编写纯 Node 单元测试覆盖脏数据/越界/存储异常场景，也让后续任何主题只需几行代码即可获得持久化参数能力。
- **备选方案（已放弃）**：把所有主题参数混存在一个 JSON 键下。按主题 ID 分键更利于独立重置和避免跨主题脏写。

### 3. 内容页与主页彻底分离，画布仅在 `page.kind === 'home'` 挂载

- **选择**：
  - `glyph-orbit/index.tsx` 与 `antigravity/index.tsx` 均将动态背景画布（`<GlyphOrbitCanvas />`、`<Antigravity />`）移入 `page.kind === 'home'` 分支内；
  - 非首页分支采用各主题独立的纯色内容页样式（`glyph-orbit`：深黑 `#050507` 纯净编辑页，去掉多余的毛玻璃大框；`antigravity`：亮白 `#ffffff` 纯净编辑页，保留 `#2359ce` 强调色）；
  - 预留内容页布局结构：两套主题各自维护内容页容器样式，未来如果某套主题想把内容页做成独特形态（如纹理、侧栏、OS 窗口、像素边框），直接在其主题目录内定制即可，不互相牵制。
- **影响**：`antigravity/config.ts` 不再需要 `post` 模式的背景微粒参数（或仅保留首页配置），`openspec/specs/particle-parallax-theme/spec.md` 与 `tests/antigravity.test.mjs` 同步更新以反映新行为。

### 4. 参数入口皮肤随主题明暗自适应

- **选择**：`ThemeHost` 渲染左下角「主题参数」按钮与面板时使用带默认值的 CSS 变量（如 `--params-bg`、`--params-border`、`--params-fg`、`--params-muted`），或由主题通过注册项指定 `appearance: 'dark' | 'light'`（默认 `'dark'`）。
- **理由**：即使未来「星点」等亮色主题接入参数面板，也能一键匹配亮色玻璃外观，不会在白底页面上出现突兀的纯黑弹窗。

## Risks / Trade-offs

- **[Risk] 主题渲染器在注册参数面板时可能引发不必要的重渲染或清理延迟** → Mitigation：使用稳定的槽位上下文（分离 `setSlot` 方法与 `slot` 读取，避免主题根组件因宿主弹层开关而重复渲染），并在 `useEffect` / `useLayoutEffect` 清理函数中按注册令牌比对注销，防止切页时竞态误删新页面的面板。
- **[Risk] 切换页面或切换主题时，已展开的参数面板如果仍停留在打开状态会造成突兀** → Mitigation：`ThemeHost` 监听 `active.id` 与 `page.kind` 变化，一旦主题切换或进入无参数页面立即自动重置 `panelOpen = false`。
- **[Risk] 现有 `tests/antigravity.test.mjs` 断言了 `getAntigravityProps('post')` 的文章背景退让参数** → Mitigation：同步调整 `antigravity/config.ts` 及其单测与 `particle-parallax-theme` 规格，明确内容页不再渲染背景画布。
- **[Risk] `ThemeHost` 新增左下角按钮在 320px 窄屏上可能遮挡底部内容** → Mitigation：按钮默认收起为小巧胶囊，展开面板宽度受 `min(17.5rem, calc(100vw - 2 * var(--toolbar-side)))` 限制，确保零横向溢出，且内容页不显示该入口，正文阅读底部不受遮挡。
