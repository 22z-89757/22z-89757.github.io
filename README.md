# 22z-89757 个人网站

使用 Vite、React、TypeScript、Tailwind CSS 和 Framer Motion。
默认首页在 [src/themes/default/index.tsx](src/themes/default/index.tsx)，界面注册在 [src/App.tsx](src/App.tsx)，全局样式在 `src/index.css`。详见[架构图](openspec/architecture.md)。

- npm ci 安装锁定版本的依赖
- npm run dev 启动开发服务器
- npm test 运行核心测试（使用支持直接运行 TypeScript 的 Node.js，建议 22.18+ 或 24+）
- npm run test:selection 用本机 Chrome 验证首页和文章的文字选择。测试会自动启动并关闭独立的开发服务器。
- npm run lint 检查代码
- npm run build 执行类型检查并构建到 dist/
- npm run preview 本地预览构建产物

开发环境可用顶部导航打开《日落之后》或《山间回声》，再点「默认」或「星点」切换界面。切换应保留文章和地址，刷新后应恢复上次选择。也可用 Tab 和 Enter 操作。生产构建提供「默认」与按需加载的「星点」界面，不包含示例文章和示例导航。

项目按 GitHub Pages 根路径配置。当前未配置自动发布。

## 维护共享内容

正式内容都在 [content/](content/)，按文件中的数组顺序展示。修改后运行 `npm run build`，校验通过后发布新的 `dist/`。正式数据会随静态站点公开，即使暂时没有对应页面，也不要放入私密信息。

| 文件 | 如何维护 |
| --- | --- |
| [site.json](content/site.json) | 修改名称 `name`、状态 `status`，用 `githubLinkId` 引用链接集合中的 GitHub 条目。 |
| [posts.json](content/posts.json) | 文章正文写入 `body`，用 `\n` 换行。 |
| [projects.json](content/projects.json) | 作品填写摘要 `summary`，可附 `url`。 |
| [links.json](content/links.json) | 链接填写完整的 HTTP(S) 地址 `url`，可附 `description`。 |
| [taxonomy.json](content/taxonomy.json) | 在 `categories` 中按集合登记栏目，在 `tags` 中登记全站通用标签。每项都有 `id` 和显示名 `label`。 |

文章、作品和链接都需要 `id`、`title` 和一个本集合的栏目 ID `category`。可选的 `tags` 是标签 ID 数组。标识用小写字母、数字和分隔用的连字符，集合内不能重复。文章 ID 同时用于地址，改标题或栏目时请保留 ID。

例如，增加一件插件作品只需两步。

1. 在 `taxonomy.json` 的 `categories.projects` 数组中追加 `{ "id": "plugin", "label": "插件" }`。
2. 在 `projects.json` 数组中追加以下对象。

   ```json
   {
     "id": "note-export",
     "title": "笔记导出",
     "category": "plugin",
     "summary": "把本地笔记导出为纯文本。"
   }
   ```

新增数据后即可查询。当前首页只展示站点资料，开发导航可预览文章，作品和链接列表没有独立页面。
