# Design

## Context

[架构总览](../../../architecture.md)描述了目标形态。当前 `src/main.tsx` 在 React StrictMode 下挂载 `App`，后者直接渲染建设中首页。仓库还没有内容服务、路由或测试框架，部署目标是 GitHub Pages 根路径。动机见[提案](./proposal.md)。

## Goals / Non-Goals

- **目标**　新增界面只需实现一个入口并注册。切换过程中，当前内容始终由同一个核心持有。
- **边界**　首版保证同一地址和文章。不同排版间的精确阅读位置、窗口布局、角色坐标恢复，以及完整的博客路由均留给后续设计。

## Decisions

### 1. 保持核心挂载，只替换界面根组件

`App` 在界面外持有当前页面、注册表和切换控件。只有界面根组件随界面 ID 变化而重新挂载。如果将整个应用按界面 ID 重建，内容状态也会随之丢失。

以下类型描述最小接入约定。界面拿到核心提供的只读页面，窗口、地图和动画由界面自己管理。

```ts
import type { ComponentType } from 'react'

type Page =
  | { kind: 'home'; name: string; status: string; githubUrl: string }
  | { kind: 'post'; slug: string; title: string; body: string }

type ThemeRoot = ComponentType<{ page: Readonly<Page> }>
type ThemeEntry = {
  id: string
  label: string
  load: () => Promise<{ default: ThemeRoot }>
}
```

- `src/core/` 定义约定、切换逻辑和公共选择器。界面可通过 `useTheme()` 读取可选项、当前 ID、待加载 ID，并调用 `switchTo(id)`。公共选择器也走这一入口。
- `src/themes/` 每个界面独立导出根组件。由应用入口组装注册表，核心不按具体 ID 写分支，界面之间不互相导入。未来的游戏可在根组件内挂载画布。
- 生产环境先由应用提供首页数据。开发示例在本地提供同一份文章给两个界面，无需接入内容后端。切换过程中不写 URL、不调用历史 API，也不把文章复制到界面状态。

### 2. 显式注册，按需加载

默认界面 `default` 随入口加载，注册时直接返回已导入的组件，出错时也能直接渲染。其他界面使用显式的动态导入，例如 `load: () => import('./themes/reader')`。相较于扫描目录，显式列表更容易控制发布范围。ID 必须唯一且稳定，显示名称可以改变。开发示例只在 `import.meta.env.DEV` 分支注册，生产构建排除示例代码和数据。

### 3. 只接受最后一次选择

核心记录已显示的界面、待加载的目标和递增的请求编号。加载期间仍可操作原界面。每次改选使旧编号失效，成功和失败回调都要核对编号。重复选择待加载目标复用请求，选回当前界面则取消待切换请求，无需中断网络传输。

```mermaid
---
config:
  sequence:
    mirrorActors: false
  themeVariables:
    actorBkg: '#28477E'
    actorTextColor: '#FFFFFF'
    noteBkgColor: '#E4F6EF'
    noteTextColor: '#145543'
    labelBoxBkgColor: '#28477E'
    labelTextColor: '#FFFFFF'
---
sequenceDiagram
    participant U as 访客
    participant C as 共享核心
    participant A as 当前界面
    participant B as 目标界面
    U->>C: 选择目标界面
    C->>B: 按需加载入口
    Note over C,A: 当前界面仍可阅读和导航
    B-->>C: 加载结果
    alt 已有更新的选择
        C->>C: 忽略过期结果
    else 加载失败
        C-->>U: 保留当前界面，提供重试
    else 加载成功
        C->>A: 卸载并清理
        C->>B: 用最新页面挂载
        C->>C: 首次渲染成功后记住选择
    end
```

例如在文章甲选择另一个界面，加载期间跳到文章乙，目标组件首次渲染就接收文章乙。加载器只返回组件，不能捕获选择时的文章。

### 4. 将恢复和清理放在各自的边界内

| 情况 | 处理 |
| --- | --- |
| 启动或刷新 | 先读取 `localStorage` 的 `awk-blog.theme`，无效 ID 尽量清除。不可读时使用默认界面。恢复也走同一切换流程，期间显示默认界面，避免用它覆盖原偏好。 |
| 切换成功 | 新界面成功挂载且选择仍有效时才写入 ID。存储写入失败时保留本次会话的选择。 |
| 加载失败 | 保留原界面和已保存的选择，显示可重试提示。首次恢复失败时清除失效偏好，避免刷新反复失败。 |
| 新组件渲染异常 | 在界面外用 React 错误边界恢复默认界面，保留当前页面并清理故障偏好。默认界面自身出错时显示最小错误提示，避免循环恢复。 |
| 界面卸载 | 由组件的 effect 清理监听、定时器、动画帧及画布实例。模块顶层不启动这些资源，避免过期导入产生副作用。 |

## Risks / Trade-offs

- **开发示例掩盖真实切换问题** → 两套界面使用同一注册入口和切换逻辑。用可控的延迟和失败验证竞态，用 StrictMode 下的反复切换检查资源释放。
- **样式随异步模块加载后留在页面** → 界面使用局部类名或根节点限定样式，公共样式保留在 `src/index.css`。
- **静态托管无法保证任意文章路径直达** → 用开发环境验证已有页面上的切换。上线文章前单独确定深链接策略。

## Migration Plan

先把现有首页移入默认界面，再接入核心与开发示例。生产构建只保留默认入口，验证首页与原行为一致。若需回退，在注册表中只保留默认界面，已有的其他界面偏好会失效。
