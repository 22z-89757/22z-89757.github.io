# Tasks

## 1. 共享核心：主题参数持久化与可选槽位

- [ ] 1.1 新增 `src/core/themeParams.ts`，实现按主题 ID 隔离的 `localStorage` 参数读写、校验裁剪与重置工具（键名 `awk-blog.theme-params.<themeId>`，存储受限或 JSON 损坏时安全降级），并新增 `tests/theme-params.test.mjs` 验证正常读写、跨主题隔离、非法/越界数据回退、重置清除与存储异常场景全部通过
- [ ] 1.2 扩展 `src/core/ThemeHost.tsx` 与 `src/core/ThemeHost.module.css`，新增可选的左下角「主题参数」槽位 Context/Hook（位于 `<main>` 之外，支持按需显隐、默认收起、暗色/亮色外观变量、`Escape` 收起、切换主题或进入无参数页自动注销并关闭），运行 `npm run lint` 与 `npm run build` 验证类型与样式无告警
- [ ] 1.3 更新 `openspec/architecture.md` 中的 Mermaid `core` 节点与职责说明，反映「可选主题参数入口与持久化」能力，并验证 Mermaid 语法可正常渲染且与实际依赖关系一致

## 2. 字符主题：内容页解耦与接入核心参数槽位

- [ ] 2.1 更新 `src/themes/glyph-orbit/index.tsx` 与 `src/themes/glyph-orbit/GlyphOrbit.module.css`：仅在 `page.kind === 'home'` 挂载 `<GlyphOrbitCanvas />`，内容页卸载主页画布并改用独立暗黑编辑页排版；将左下角参数面板迁移至 `ThemeHost` 参数槽位并接入 `themeParams` 持久化（仅在首页注册，进入内容页自动隐藏）
- [ ] 2.2 更新 `src/themes/glyph-orbit/config.ts` 与 `tests/glyph-orbit.test.mjs`，清理不再使用的阅读模式背景配置或断言，验证 `npm test` 全部通过

## 3. 星点主题：内容页解耦与画布资源释放

- [ ] 3.1 更新 `src/themes/antigravity/index.tsx` 与 `src/themes/antigravity/Antigravity.module.css`：仅在 `page.kind === 'home'` 挂载 `<Antigravity />` 微粒画布，非首页内容页卸载画布并改用独立亮白编辑页排版，且不注册主题参数面板
- [ ] 3.2 更新 `src/themes/antigravity/config.ts` 与 `tests/antigravity.test.mjs` 以匹配内容页不再挂载背景微粒的新行为，运行 `npm test` 验证全部单元测试通过

## 4. 端到端集成与全量验证

- [ ] 4.1 在浏览器测试（`tests/browser/`）中补充验证：字符首页显示并可展开「主题参数」面板、调整参数后刷新及往返切换主题仍保留、重置后恢复默认并清除存储；进入内容页或切到星点主题时左下角入口自动隐藏，且内容页不存在主页动态 `<canvas>`
- [ ] 4.2 运行 `npm run lint`、`npm run build`、`npm test`、`npm run test:navigation` 与 `npm run test:selection`，确认零告警零错误、320px 窄屏无横向溢出、星点主题保持按需懒加载且全部测试通过
