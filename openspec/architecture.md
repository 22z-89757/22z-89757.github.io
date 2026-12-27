# AWK Blog 架构草案

所有界面通过同一套核心接口访问内容。切换界面时，当前文章和地址保持不变。

```mermaid
flowchart TB
    os("AWK OS<br/>桌面阅读器") --> core
    pixel("Pixel World<br/>像素图书馆") --> core
    other("其他界面<br/>按需接入") -.-> core
    core("共享核心 Core<br/>路由与界面切换") -->|读取| content
    content("内容 Content<br/>文章 · 项目 · 简介")

    classDef theme fill:#EFF5FF,stroke:#7397D4,color:#173A70
    class os,pixel theme
    style other fill:#F6F7FA,stroke:#929EB2,color:#435269,stroke-dasharray:5 4
    style core fill:#28477E,stroke:#28477E,color:#FFFFFF
    style content fill:#E4F6EF,stroke:#4B9A80,color:#145543
```

例如，访客在 AWK OS 中打开 `/blog/hello-world`，切换到 Pixel World 后，图书馆会翻开同一篇文章。窗口位置和角色坐标由各自的界面管理。

新增界面时，向核心注册一个入口，通过核心读取内容和导航，无需改动其他界面。
