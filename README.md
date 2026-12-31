# awk's land 个人网站

使用 Vite、React、TypeScript、Tailwind CSS 和 Framer Motion。
默认首页在 [src/themes/dither-planet/index.tsx](src/themes/dither-planet/index.tsx)，界面注册在 [src/App.tsx](src/App.tsx)，全局样式在 `src/index.css`。详见[架构图](openspec/architecture.md)。

- npm ci 安装锁定版本的依赖
- npm run dev 启动开发服务器
- npm test 运行核心测试（使用支持直接运行 TypeScript 的 Node.js，建议 22.18+ 或 24+）
- npm run test:selection 用本机 Chrome 验证首页和文章的文字选择。测试会自动启动并关闭独立的开发服务器。
- npm run test:responsive 用本机 Chrome 验证两个主题的布局断点、触屏导航、动画偏好和画布清理。
- npm run test:planet 用本机 Chrome 验证像素行星在拖拽松手 5 秒后平滑回正，再次拖拽会重新计时。
- npm run test:navigation 用本机 Chrome 验证导航、历史记录和主题切换，并在独立构建的静态站点上检查直达、刷新和 404。
- npm run lint 检查代码
- npm run build 执行类型检查并构建到 dist/
- npm run preview 本地预览构建产物

## 导航与路由

| 入口 | 路径 | 内容 |
| --- | --- | --- |
| 首页 | `/` | 站点资料、四个栏目入口、GitHub |
| 文章 | `/blog` | 文章列表，详情位于 `/blog/:slug`，slug 为文章 ID |
| 作品 | `/works` | 作品、摘要与外链 |
| 实验室 | `/lab` | 暂无实验时展示提示 |
| 关于 | `/about` | 站点名称、状态与 GitHub 链接 |

运行 `npm run dev`，从首页点「文章」进入《日落之后》，在右上角切换到「星点」后刷新。地址和文章保持不变。点左上角的「返回文章列表」，再点「返回主页」。直接打开示例链接 `/blog/afterglow?preview=1#article` 也能逐级返回。正式版不包含开发样例，失效地址会显示未找到页面。

主题自行决定栏目入口和返回链接的位置。首页只列出四个栏目，栏目页只显示「返回主页」，文章页显示「返回文章列表」。

[全局 UI](src/global-ui/GlobalUI.tsx) 在场景切换时保持挂载，统一提供右上角主题选择器、左下角参数面板和加载失败提示。只有一个主题时自动隐藏选择器。主题可用 [ThemeParamsSlot](src/global-ui/ThemeParamsSlot.tsx) 提供专属控件，用 [useThemeParamsState](src/core/useThemeParams.ts) 按主题保存参数。未注册控件时隐藏参数入口。

新主题可通过 [useNavigation](src/core/navigation/useNavigation.ts) 读取 `items` 和 `activeId`。文章详情的当前栏目是 `blog`，未找到页为 `null`。普通站内链接使用 [SiteLink](src/core/navigation/SiteLink.tsx)，外链、下载和纯锚点保留原生链接。

```tsx
function Shortcuts({ slug }: { slug: string }) {
  const { navigate } = useNavigation()
  return (
    <>
      <SiteLink to={{ kind: 'blog' }}>文章</SiteLink>
      <button onClick={() => navigate({ kind: 'post', slug })}>打开文章</button>
    </>
  )
}
```

项目按 GitHub Pages 根路径配置，没有自动发布。发布时，用完整的 `dist/` 替换旧发布目录，避免已删除文章的入口残留。构建产物包含各栏目和正式文章的目录入口，以及根目录的 `404.html`。可用 `npm run test:navigation` 验证静态直达行为。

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

新增文章和作品会在对应栏目按源顺序展示。新增链接可通过共享内容库查询，没有独立的链接列表页。

## 一个词典

可以请助手“把景深加到摄影下的光学组，先写释义”，也可以按下列步骤编辑。

1. 从 [分类表](content/dictionary/catalog.json) 选择大分类和小分类。新领域添加含 `id`、`name`、`groups` 的分类，各组填 `id` 和 `name`。修改显示名不改标识。
2. 复制[最小词条](templates/dictionary/text.json)到 `content/dictionary/entries/<词条标识>/entry.json`，填写唯一小写短横线标识、两级分类标识、中文词头和释义。目录名建议同 id。按需补充 `english`、`aliases`、`distinction`、`principle` 和指向其他词条 id 的 `related`。同组按整数 `order` 升序，缺省排后，同序按 id 排列。
3. 需要演示时填 `demos` 数组，参照[单效果](templates/dictionary/effect.json)、[图片、对照、音频、视频及多项组合](templates/dictionary/media.json)和[自定义交互](templates/dictionary/interactive.json)。词内 id 与标题唯一，写明观察提示和文字替代。复用[已有效果](src/core/toys/effects.ts)时填写效果键、初值及近似说明。
4. 素材放在词条目录的 `assets/` 或词库的 `shared/`，用这两种前缀引用，区分大小写。使用获准发布的素材，保留来源与许可。支持 PNG、JPEG、WebP、MP3、WAV、MP4、WebM 和 WebVTT。两图按相同比例和构图对齐，有语音的视频填 `speech: true` 和字幕路径，音频填写转写或声音说明。预览时检查媒体解码及字幕同步。
5. 运行 `npm run dictionary:check` 查看诊断和资源大小。运行 `npm run dev` 后在本地打开 `/toys/game-dev-dictionary#term-<词条标识>`，如 `/toys/game-dev-dictionary#term-hit-stop`。用 `npm run test:dictionary` 验证交互，`npm run build` 生成静态目录、正文与被引用的媒体。预览不会自动部署。

模板不参与发布。媒体模板引用[测试素材](tests/fixtures/dictionary/assets/)，录入正式词条时需更换。时间轴示例仅在隔离测试中注册。

### 添加自定义交互

1. 参考[时间轴参数](tests/fixtures/dictionary/registration.ts)编写纯数据校验器，在 [interactions.ts](src/core/toys/interactions.ts) 导入并加入 `defineInteractions([['timeline', timeline]])`。使用小写标识和严格对象，只传普通 JSON，组件不能从文字配置加载脚本或外部模块。
2. 在 `src/themes/shared/toys/dictionary/interactions/timeline.tsx` 默认导出 React 组件，参考[分步示例](tests/fixtures/dictionary/timeline.tsx)和 [ViewProps](src/themes/shared/toys/dictionary/presentations.ts)。组件键对应文件名，使用 `demo.config.params` 取初值，`save` 保存完整普通值状态，`fail` 报告事件错误。遵守 `visible`、`reducedMotion`，卸载时取消播放、帧、监听和定时器。
3. 复制交互模板并填写该键，检查非法参数被拒绝，再用两词验证不同初值、键盘、复位、收起再开和退出清理。控制组件不要访问站点导航或主题参数。
