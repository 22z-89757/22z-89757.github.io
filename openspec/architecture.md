# AWK Blog 架构

## 架构总览

[App](../src/App.tsx) 组装内容库、导航、主题注册表和全局 UI。切换主题时，站点保留当前地址、内容和全局 UI，只替换场景。下图展示模块之间的使用关系，虚线表示规划中的主题。

```mermaid
flowchart TB
    app("App<br/>组装站点") -->|提供布局| ui
    app -->|注册主题| scene
    planned("AWK OS · Pixel World<br/>规划中") -.-> scene
    scene("场景层 · 像素与星点<br/>首页与内容页 · 栏目导航<br/>桌面与移动布局 · 画布交互") -->|按需注册参数控件| ui
    ui("全局 UI 层<br/>主题选择器 · 参数面板<br/>加载失败提示与重试") -->|读取状态与请求切换| core
    scene -->|访问内容与保存参数| core
    scene -->|订阅环境变化| responsive
    core("共享核心 · 站点功能<br/>路由与历史 · 主题切换<br/>参数存储 · 文字选择") -->|只读查询| content("逻辑数据库<br/>仓库 content/")
    responsive("共享核心 · 响应式模块<br/>视口 · 像素比 · 输入能力<br/>减少动态效果偏好") -->|读取与监听| browser
    core <-->|导航与本地偏好| browser("浏览器<br/>历史记录 · 本地存储<br/>窗口与媒体查询")

    classDef service fill:#28477E,stroke:#28477E,color:#FFFFFF
    class core,responsive service
    classDef layer fill:#EFF5FF,stroke:#7397D4,color:#173A70
    class app,scene,browser layer
    style ui fill:#FFF3DC,stroke:#C48626,color:#674412
    style planned fill:#F6F7FA,stroke:#929EB2,color:#435269,stroke-dasharray:5 4
    style content fill:#E4F6EF,stroke:#4B9A80,color:#145543
```

- **共享核心** 根据地址解析出 `page` 和当前栏目。切换主题不写入历史，前进后退不改变主题。正式数据来自 [content/](../content/)，开发环境可加载示例文章和专用分类。构建时校验正式内容，为五个入口、已有文章和 Toys 条目生成静态页面入口。
- **场景层** 由各主题决定画布、栏目入口、返回链接和专属参数。核心在首页限制展示文字的选择，保留输入框、可编辑内容和代码的选择能力。文章页沿用浏览器的选择和复制行为。
- **全局 UI 层** 在场景之外统一处理公共控件的样式、定位和交互。只有一个主题时隐藏选择器。当前页面未注册参数时隐藏齿轮和面板。

## 全局 UI 与场景切换

[ThemeHost](../src/core/ThemeHost.tsx) 从 `App` 接收 [GlobalUI](../src/global-ui/GlobalUI.tsx) 作为布局组件，通过 `useTheme()` 提供切换状态和操作。只有场景的错误边界使用主题 ID 作为 `key`。切换主题或进入文章时，全局布局和选择器保持挂载。

```mermaid
sequenceDiagram
    participant Scene as 像素首页
    participant UI as 全局 UI
    participant Host as ThemeHost 与切换器
    participant Star as 星点首页
    Scene->>UI: 注册参数槽位
    UI->>UI: 显示左下角齿轮
    Note over Scene,UI: 访客展开面板
    Scene->>UI: 将操作按钮与参数控件放入面板
    UI->>Host: 访客选择星点
    Host-->>UI: 标记正在加载
    alt 加载成功
        Host->>Scene: 卸载旧场景
        Scene->>UI: 注销槽位，移除齿轮和面板
        Host->>Star: 使用当前页面挂载新场景
        Host-->>UI: 选中星点，保留同一个选择器
    else 加载失败
        Host-->>UI: 保留像素场景，显示重试入口
    end
```

[ThemeToolbar](../src/global-ui/ThemeToolbar.tsx) 测量右上角选择器高度，为页面预留空间。加载失败时，`ThemeLoadAlert` 通过核心重试。若新主题已加载但渲染出错，`ThemeHost` 的错误边界会触发默认主题回退。

[ThemeParamsLayer](../src/global-ui/ThemeParamsLayer.tsx) 管理齿轮、面板、展开状态、外部点击与 Escape 收起行为。主题通过 [ThemeParamsSlot](../src/global-ui/ThemeParamsSlot.tsx) 声明面板标题和配色，展开时用 React Portal 分别渲染标题栏操作和主体控件。场景卸载时注销槽位并收起面板。[参数持久化](../src/core/useThemeParams.ts) 由共享核心按主题 ID 隔离，关闭面板不会清空设置。

## 桌面端与移动端适配

[共享响应式模块](../src/core/useResponsive.ts) 提供视口宽高（CSS 像素）、竖屏状态、设备像素比、触摸与悬停能力、减少动态效果偏好。触摸和悬停可以同时可用。核心只报告环境，各主题自行决定布局断点和交互方式。

| 界面 | 首页宽屏布局 | 首页窄屏布局 |
| --- | --- | --- |
| [像素](../src/themes/dither-planet/) | 文案靠左，星球偏右 | 视口宽度 ≤ 900px 时星球上移，导航靠下，隐藏角落读数 |
| [星点](../src/themes/antigravity/) | 标题居中，微粒铺满背景 | 视口宽度 ≤ 640px 时调整标题字号和卡片留白 |

普通排版使用主题 CSS 媒体查询。组件可通过 `useResponsive()` 读取实时快照。两个首页的画布引擎用 `getResponsiveSnapshot()` 读取初值，通过 `subscribeResponsive(listener)` 订阅变化，退出时调用返回的退订函数。最后一个订阅者退出后，核心释放浏览器监听。各主题继续用 `ResizeObserver` 测量画布容器，自行控制渲染分辨率、动画和手势。

## 新增界面

在 `src/themes/` 导出接收 `page` 的根组件，在 `App` 注册唯一 ID、名称和加载函数。界面用 `useNavigation()` 导航、`useContent()` 查询内容、`useTheme()` 切换界面，按需通过 `ThemeParamsSlot` 与 `useThemeParamsState()` 挂载并持久化主题参数。新增主题时分别验证桌面与移动布局、触屏导航和动画偏好。主页与内容页可独立渲染，避免将主页动态画布直接作为内容页背景。窗口位置、角色坐标等私有状态和资源清理由各界面负责。
