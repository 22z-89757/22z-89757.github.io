# AWK Blog 架构

所有界面通过同一套核心接口访问内容。切换界面时，当前文章和地址保持不变。

```mermaid
flowchart TB
    home("默认首页<br/>正式环境") --> core
    antigravity("星点界面<br/>正式环境") --> core
    os("AWK OS<br/>规划中") -.-> core
    pixel("Pixel World<br/>规划中") -.-> core
    core("共享核心<br/>注册与切换界面") -->|读取当前页面| content
    content("共享内容<br/>主页资料与文章")

    classDef theme fill:#EFF5FF,stroke:#7397D4,color:#173A70
    class home,antigravity theme
    classDef planned fill:#F6F7FA,stroke:#929EB2,color:#435269,stroke-dasharray:5 4
    class os,pixel planned
    style core fill:#28477E,stroke:#28477E,color:#FFFFFF
    style content fill:#E4F6EF,stroke:#4B9A80,color:#145543
```

`App` 组装注册表，并把当前页面交给核心。切换时只换界面根组件。即使加载期间打开了另一篇文章，新界面也会显示最新内容。示例文章和导航只在开发环境提供。

新增界面时，在 `src/themes/` 导出接收 `page` 的根组件，在 `App` 注册唯一 ID、名称和加载函数。界面可通过 `useTheme()` 发起切换。窗口位置、角色坐标等私有状态和资源清理由各界面负责。
