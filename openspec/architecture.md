# AWK Blog 架构

所有界面通过同一套核心接口访问内容。切换界面时，当前文章和地址保持不变。

```mermaid
flowchart TB
    glyphOrbit("字符界面<br/>默认首屏 · 栏目入口与返回") --> core
    antigravity("星点界面<br/>栏目入口与返回") --> core
    os("AWK OS<br/>规划中") -.-> core
    pixel("Pixel World<br/>规划中") -.-> core
    core("共享核心<br/>路由与历史记录<br/>界面注册与切换<br/>可选主题参数与持久化<br/>文字选择策略") -->|只读查询| content
    content("逻辑数据库<br/>仓库 content/")
    core <-->|导航与前进后退| browser("浏览器<br/>地址与历史记录")

    classDef theme fill:#EFF5FF,stroke:#7397D4,color:#173A70
    class glyphOrbit,antigravity,browser theme
    classDef planned fill:#F6F7FA,stroke:#929EB2,color:#435269,stroke-dasharray:5 4
    class os,pixel planned
    style core fill:#28477E,stroke:#28477E,color:#FFFFFF
    style content fill:#E4F6EF,stroke:#4B9A80,color:#145543
```

`App` 组装界面注册表，在 `ThemeHost` 外提供共享内容库和导航上下文。核心根据地址解析出 `page` 和当前栏目。主题决定如何展示栏目入口和返回链接，`ThemeHost` 独立提供切换器。切换主题不写入历史，前进后退不改变主题。

正式数据来自 [content/](../content/)，示例文章和专用分类只在开发环境提供。构建时校验正式内容，并按同一套路由为五个入口、已有文章和 Toys 条目生成静态页面入口。

`ThemeHost` 根据 `page.kind` 统一处理文字选择，并在左下角提供可选的「主题参数」槽位与按主题 ID 隔离的本地持久化工具；仅在当前页面挂载了参数面板时显示入口，切换主题或进入不需要参数的页面时自动隐藏。所有主题的首页展示文字默认不可选，文本框、可编辑内容和代码仍可选。文章页保留浏览器原有的选择与复制行为。

新增界面时，在 `src/themes/` 导出接收 `page` 的根组件，在 `App` 注册唯一 ID、名称和加载函数。界面用 `useNavigation()` 导航、`useContent()` 查询内容、`useTheme()` 切换界面，按需通过 `ThemeParamsSlot` 与 `useThemeParamsState()` 挂载并持久化主题参数。主页与内容页可独立渲染，避免将主页动态画布直接作为内容页背景；窗口位置、角色坐标等私有状态和资源清理由各界面负责。
