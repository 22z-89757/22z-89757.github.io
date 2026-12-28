# AWK Blog 架构

所有界面通过同一套核心接口访问内容。切换界面时，当前文章和地址保持不变。

```mermaid
flowchart TB
    home("默认首页<br/>正式环境") --> core
    antigravity("星点界面<br/>正式环境") --> core
    os("AWK OS<br/>规划中") -.-> core
    pixel("Pixel World<br/>规划中") -.-> core
    core("共享核心<br/>注册与切换界面<br/>文字选择策略") -->|只读查询| content
    content("逻辑数据库<br/>仓库 content/")

    classDef theme fill:#EFF5FF,stroke:#7397D4,color:#173A70
    class home,antigravity theme
    classDef planned fill:#F6F7FA,stroke:#929EB2,color:#435269,stroke-dasharray:5 4
    class os,pixel planned
    style core fill:#28477E,stroke:#28477E,color:#FFFFFF
    style content fill:#E4F6EF,stroke:#4B9A80,color:#145543
```

`App` 组装界面注册表，在 `ThemeHost` 外提供同一个只读内容库。正式数据来自 [content/](../content/)，包含站点资料、文章、作品、链接和分类。构建时校验字段与引用。示例文章、专用分类和导航只在开发环境提供。

`ThemeHost` 根据 `page.kind` 统一处理文字选择。所有主题的首页展示文字默认不可选，文本框、可编辑内容和代码仍可选。文章页保留浏览器原有的选择与复制行为。

新增界面时，在 `src/themes/` 导出接收 `page` 的根组件，在 `App` 注册唯一 ID、名称和加载函数。界面可用 `useContent()` 查询列表与详情，用 `useTheme()` 发起切换。切换只替换界面根组件，始终传入最新页面。窗口位置、角色坐标等私有状态和资源清理由各界面负责。
