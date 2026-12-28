# 22z-89757 个人网站

使用 Vite、React、TypeScript、Tailwind CSS 和 Framer Motion。
默认首页在 [src/themes/default/index.tsx](src/themes/default/index.tsx)，界面注册在 [src/App.tsx](src/App.tsx)，全局样式在 `src/index.css`。详见[架构图](openspec/architecture.md)。

- npm ci 安装锁定版本的依赖
- npm run dev 启动开发服务器
- npm test 运行核心测试（使用支持直接运行 TypeScript 的 Node.js，建议 22.18+ 或 24+）
- npm run lint 检查代码
- npm run build 执行类型检查并构建到 dist/
- npm run preview 本地预览构建产物

开发环境可用顶部导航打开《日落之后》或《山间回声》，再点「默认」或「星点」切换界面。切换应保留文章和地址，刷新后应恢复上次选择。也可用 Tab 和 Enter 操作。生产构建提供「默认」与按需加载的「星点」界面，不包含示例文章和示例导航。

项目按 GitHub Pages 根路径配置。当前未配置自动发布。
