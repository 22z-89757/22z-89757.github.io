# 「一个词典」维护规则

适用于本目录及所有子目录。先遵循[项目约定](../../AGENTS.md)和 [OpenSpec 配置](../../openspec/config.yaml)。以下词库路径相对于本目录，命令在项目根目录运行。

## 收到加词请求时

1. 先查 [catalog.json](catalog.json) 和 [entries/](entries/)，用中文名、英文名、缩写及别名检查是否已有相同概念。已有词条优先补充。不同领域的同名词义可以分开收录，使用不同的全局标识。
2. 选择匹配的大分类和小分类。只有缺少合适归属时才在 `catalog.json` 增加分类或分组。大分类 id 全局唯一，分组 id 在所属大分类内唯一。保持已有顺序、`version` 和 `defaultId`，除非任务要求改变它们。
3. 复制[纯文字模板](../../templates/dictionary/text.json)到 `entries/<id>/entry.json`。每个目录只维护一个词条，替换所有占位内容。已有分组加词无需登记词条清单、修改页面或手写构建产物。
4. 默认先写能独立阅读的正文。用户要求演示，或演示能明确帮助区分概念时，再按下文添加。缺少必要素材时说明缺口，不发布占位图、虚假路径或测试数据。

## 词条内容

- 必填 `id`、`category`、`group`、`name`、`definition`。分类和分组填写标识，不能填写显示名。例如「游戏 / 动作反馈」对应 `game` 和 `motion`。
- 标识使用小写字母、数字和单个连字符分段。词条 id 全库唯一，已发布后保持稳定，改名或调整分类时保留原 id，以免破坏分享链接和参见关系。
- 用简体中文写清概念和可观察的特征。专业术语、译名或机制有疑义时先核实。不要把相近但有区别的词当作别名。比如「预备动作」与「前摇」应在辨析中说明各自侧重。
- `english` 填通行英文名，`aliases` 填确切的别称、缩写和常用拼写。`distinction` 说明易混点，`principle` 说明通用原理。没有合适内容时省略，不填空字符串，不添加例句、掌握进度或特定引擎教程。
- `related` 只列相关词的已有 id，可以跨分类和双向引用，不能自引、重复或指向尚未收录的词。新领域首词可以省略参见。
- `order` 可选，组内按整数升序排列，未填排在最后，同序按 id 排列。需要插入时优先利用现有序号间隙。
- 使用 UTF-8 严格 JSON。字段以[结构校验器](../../src/core/toys/dictionarySchema.ts)为准，不在数据里写脚本、HTML、模块路径或未声明字段。

## 添加演示

在同一份 `entry.json` 中按展示顺序填写 `demos` 数组，允许零项、单项或多项。纯文字词条可省略该字段。每项都要有词内唯一的 `id` 和 `title`，以及 `kind`、`observe`、`fallback`、`config`。保留已有演示 id。

`observe` 告诉读者操作什么、观察哪里或留意哪个时刻。`fallback` 直接描述现象与差异，让无法加载演示的读者也能理解。优先复用已有类型，按[媒体模板](../../templates/dictionary/media.json)或[实时效果模板](../../templates/dictionary/effect.json)填写。

| kind | config 规则 |
| --- | --- |
| `image` | 填 `src`、`alt`、`caption`。替代文本描述图中关键信息。 |
| `compare` | `left` 和 `right` 各填 `src`、`alt`、`label`。两侧标签不同，图片比例相同、构图对齐。`initial` 为 0–100 的整数，默认 50。 |
| `audio` | 填 `src` 和 `transcript`，提供转写或声音特征说明。 |
| `video` | 填 `src`、`description`、布尔值 `speech`。有语音时必须提供 `captions`，`poster` 可选。 |
| `effect` | 从[效果表](../../src/core/toys/effects.ts)选 `effect`，`initial` 为 0 至对应上限的整数，用 `model` 说明模拟方式与局限。检查单变量对照时其他条件保持一致。 |
| `interactive` | 填已注册的 `component` 和符合该组件校验规则的 `params`。[交互模板](../../templates/dictionary/interactive.json)中的 `timeline` 仅用于隔离测试，不能直接作为正式绑定。 |

### 素材与新组件

- 专属文件放在 `entries/<id>/assets/`，写成 `assets/文件名`。多词共用的文件放在 `shared/`，写成 `shared/文件名`。路径用正斜杠、大小写完全一致，禁止外链、绝对路径、越级引用和符号链接。
- 支持 PNG、JPEG、WebP、MP3、WAV、MP4、WebM、WebVTT。使用可发布素材，保留来源与许可说明。只引入必要文件，核对资源大小。模板与测试素材不属于正式词库。
- 只有现有类型无法表达需求时才新增交互。按 [README 的接入步骤](../../README.md#添加自定义交互)登记严格参数校验和同名视图，遵循 [ViewProps](../../src/themes/shared/toys/dictionary/presentations.ts)。提供键盘、触摸和减少动态效果支持。展开前不加载，切换、收起或卸载时停止播放并清理资源，错误仅影响当前项。
- 普通增词和复用演示不改变架构。新增界面或改变模块职责、依赖时，同步更新[架构图](../../openspec/architecture.md)并验证 Mermaid 渲染。

## 交付前检查

1. 运行 `npm run dictionary:check` 和 `npm run build`。按诊断修正源文件，不通过削弱校验或改写迁移基准来消除报错。
2. 使用已有本地服务或运行 `npm run dev`，打开 `/toys/game-dev-dictionary#term-<id>`。检查两级分类、搜索别名、正文、参见与直接刷新。纯文字词条不应出现空栏目或演示占位。
3. 涉及演示时运行 `npm run test:dictionary`，并实际查看新增内容。检查默认收起、切换、重试、参数恢复、两主题和窄屏布局。按类型检查图片对齐、音视频解码、字幕同步或交互复位。音视频不得自动播放。
4. 修改校验器、构建逻辑或组件时，补充相应测试，运行 `npm test` 和 `npm run lint`。汇报新增或修改的词条、预览路径、验证结果及未能验证的部分。
