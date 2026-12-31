# AWK Blog 架构

## 架构总览

[App](../src/App.tsx) 组装内容库、导航、主题注册表和全局 UI。切换主题时，站点保留当前地址、内容和全局 UI，只替换场景。下图展示模块之间的使用关系，虚线表示规划中的主题。

```mermaid
flowchart TB
    app("App<br/>组装站点") -->|提供布局| ui
    app -->|注册主题| scene
    planned("AWK OS · Pixel World<br/>规划中") -.-> scene
    scene("场景层 · 像素与星点<br/>首页与内容页 · 栏目导航<br/>桌面与移动布局 · 画布交互") -->|按需注册切换按钮与参数控件| ui
    ui("全局 UI 层<br/>主题切换弹窗 · 参数面板<br/>加载失败提示与重试") -->|读取状态与请求切换| core
    scene -->|访问内容与保存参数| core
    scene -->|订阅环境变化| responsive
    scene -->|Toys 详情按需载入| dictionary("共享词典界面<br/>检索 · 词条阅读 · 片段定位")
    compiler("词库编译<br/>开发预览 · 独立检查 · 构建") -->|读取词条与分类| content
    compiler -->|校验并生成| entries("静态词典<br/>轻量目录 · 独立详情 · 引用媒体")
    dictionary -->|按需请求目录和当前词| entries
    compiler -->|核对配置与注册键| schema("演示类型与校验规则")
    dictionary -->|传入开合偏好与词条演示| demo("演示面板<br/>按项加载 · 失败重试 · 退出")
    demo -->|按类型和组件键查询| registry("演示注册表")
    registry -->|仅加载所选项| views("单图与对照 · 音视频<br/>实时效果 · 自定义交互")
    views -->|读取媒体| entries
    demo -->|动态偏好| responsive
    views -->|画布像素比与动态偏好| responsive
    dictionary <-->|词条片段与演示开合偏好| browser
    core("共享核心 · 站点功能<br/>路由与历史 · 主题切换<br/>参数存储 · 文字选择") -->|只读查询| content("逻辑数据库<br/>仓库 content/")
    responsive("共享核心 · 响应式模块<br/>视口 · 像素比 · 输入能力<br/>减少动态效果偏好") -->|读取与监听| browser
    core <-->|导航与本地偏好| browser("浏览器<br/>历史记录 · 本地存储<br/>窗口与媒体查询")

    classDef service fill:#28477E,stroke:#28477E,color:#FFFFFF
    class core,responsive service
    classDef layer fill:#EFF5FF,stroke:#7397D4,color:#173A70
    class app,scene,browser,dictionary,demo,registry,views,schema,compiler,entries layer
    style ui fill:#FFF3DC,stroke:#C48626,color:#674412
    style planned fill:#F6F7FA,stroke:#929EB2,color:#435269,stroke-dasharray:5 4
    style content fill:#E4F6EF,stroke:#4B9A80,color:#145543
```

- **共享核心** 根据地址解析出 `page` 和当前栏目。切换主题不写入历史，前进后退不改变主题。正式数据来自 [content/](../content/)，开发环境可加载示例文章和专用分类。构建时校验正式内容，为五个入口、已有文章和 Toys 条目生成静态页面入口。
- **场景层** 由各主题决定画布、栏目入口、返回链接和专属参数。核心在首页限制展示文字的选择，保留输入框、可编辑内容和代码的选择能力。文章页沿用浏览器的选择和复制行为。
- **全局 UI 层** 在场景之外统一处理公共控件的样式、定位和交互。只有一个主题时隐藏选择器。当前页面未注册参数时隐藏齿轮和面板。

## 一个词典

两套主题通过 [Toys 注册表](../src/themes/shared/toys/registry.ts) 共享[词典详情](../src/themes/shared/toys/dictionary/Dictionary.tsx)。站点导航负责详情路径，词条使用原生地址片段。[词库编译器](../build/dictionary.ts) 读取[分类和独立词条](../content/dictionary/)，使用[结构校验](../src/core/toys/dictionarySchema.ts)生成目录和带摘要的详情及资源。浏览器只用目录检索，按标识载入当前详情，通用内容查询接口保持独立。

宽屏左侧常驻搜索和分组词条列表，窄屏使用顶部折叠索引。词典在本地存储中记住演示开合偏好，两主题共用，初次默认收起。纯文字词条不改变偏好。演示展开时才加载渲染器，容器查询决定右侧分栏或窄屏内嵌布局。[画布组件](../src/themes/shared/toys/dictionary/Stage.tsx) 订阅共享环境、测量画布，在页面隐藏时停绘，收起或离开时释放资源。

[演示面板](../src/themes/shared/toys/dictionary/DemoPanel.tsx) 只挂载当前选择的演示，按词和演示标识隔离参数，卸载后忽略过期结果。[运行时注册表](../src/themes/shared/toys/dictionary/presentations.ts) 分别加载单图与对照、音视频、实时效果和自定义视图。构建时核对[交互配置](../src/core/toys/interactions.ts)与视图键，纯数据校验不加载绘制代码。

## 全局 UI 与场景切换

[ThemeHost](../src/core/ThemeHost.tsx) 从 `App` 接收 [GlobalUI](../src/global-ui/GlobalUI.tsx) 作为布局组件，通过 `useTheme()` 提供切换状态和操作。只有场景的错误边界使用主题 ID 作为 `key`。切换主题或进入文章时，全局布局和选择器保持挂载。

```mermaid
sequenceDiagram
    participant Scene as 像素首页
    participant UI as 全局 UI
    participant Host as ThemeHost 与切换器
    participant Star as 星点首页
    Scene->>UI: 注册触发按钮与参数槽位
    UI->>UI: 显示右上角入口与左下角齿轮
    Note over Scene,UI: 访客展开面板
    Scene->>UI: 将操作按钮与参数控件放入面板
    UI->>Host: 访客打开切换弹窗并选择星点
    Host-->>UI: 标记正在加载
    alt 加载成功
        Host->>Scene: 卸载旧场景
        Scene->>UI: 注销槽位，移除齿轮和面板
        Host->>Star: 使用当前页面挂载新场景
        Star->>UI: 注册星点触发按钮
        Host-->>UI: 选中星点并收起弹窗，保留同一个容器
    else 加载失败
        Host-->>UI: 保留像素场景，显示重试入口
    end
```

[ThemeToolbar](../src/global-ui/ThemeToolbar.tsx) 管理右上角主题切换入口、弹窗开关、外部点击与 Escape 收起，并测量触发区高度为页面预留空间。主题可通过 [ThemeTriggerSlot](../src/global-ui/ThemeTriggerSlot.tsx) 声明弹窗深浅外观并用 React Portal 渲染各自风格的触发按钮；未注册时回退到默认按钮。加载失败时，`ThemeLoadAlert` 通过核心重试。若新主题已加载但渲染出错，`ThemeHost` 的错误边界会触发默认主题回退。

[ThemeParamsLayer](../src/global-ui/ThemeParamsLayer.tsx) 管理齿轮、面板、展开状态、外部点击与 Escape 收起行为。主题通过 [ThemeParamsSlot](../src/global-ui/ThemeParamsSlot.tsx) 声明面板标题和配色，展开时用 React Portal 分别渲染标题栏操作和主体控件。场景卸载时注销槽位并收起面板。[参数持久化](../src/core/useThemeParams.ts) 由共享核心按主题 ID 隔离，关闭面板不会清空设置。

## 桌面端与移动端适配

[共享响应式模块](../src/core/useResponsive.ts) 提供视口宽高（CSS 像素）、竖屏状态、设备像素比、触摸与悬停能力、减少动态效果偏好。触摸和悬停可以同时可用。核心只报告环境，各主题自行决定布局断点和交互方式。

| 界面 | 首页宽屏布局 | 首页窄屏布局 |
| --- | --- | --- |
| [像素](../src/themes/dither-planet/) | 文案靠左，星球偏右 | 视口宽度 ≤ 900px 时星球上移，导航靠下，隐藏角落读数 |
| [星点](../src/themes/antigravity/) | 标题居中，微粒铺满背景 | 视口宽度 ≤ 640px 时调整标题字号和卡片留白 |

普通排版使用主题 CSS 媒体查询。组件可通过 `useResponsive()` 读取实时快照。两个首页的画布引擎用 `getResponsiveSnapshot()` 读取初值，通过 `subscribeResponsive(listener)` 订阅变化，退出时调用返回的退订函数。最后一个订阅者退出后，核心释放浏览器监听。各主题继续用 `ResizeObserver` 测量画布容器，自行控制渲染分辨率、动画和手势。

## 新增界面

在 `src/themes/` 导出接收 `page` 的根组件，在 `App` 注册唯一 ID、名称和加载函数。界面用 `useNavigation()` 导航、`useContent()` 查询内容、`useTheme()` 切换界面，按需通过 `ThemeTriggerSlot` 定制右上角切换按钮，通过 `ThemeParamsSlot` 与 `useThemeParamsState()` 挂载并持久化主题参数。新增主题时分别验证桌面与移动布局、触屏导航和动画偏好。主页与内容页可独立渲染，避免将主页动态画布直接作为内容页背景。窗口位置、角色坐标等私有状态和资源清理由各界面负责。
