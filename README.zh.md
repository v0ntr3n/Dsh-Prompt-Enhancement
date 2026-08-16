# dsh-prompt-enhance

dsh Web GUI 的「提示词增强」插件：在输入框旁的左工具行注入一个「提示词增强」按钮，
点击后读取当前输入草稿，自动调用 GitHub 提示词工程开源项目的内容与 API，将草稿组合
优化为「角色框架 + 任务 + 最佳实践约束 + 输出规则」的结构化提示词，弹窗展示供用户
确认（可继续编辑 / 复制 / 关闭），确认后才回填输入框。

## 功能

- **按钮**：注册进官方 conversation.input.left 槽位（ui-conversation 声明的输入区
  扩展点），与既有输入框逻辑无缝集成；样式使用 shell 的 --dsw-* 设计令牌，带
  hover / active / 加载旋转效果。
- **GitHub 数据源**（按序回退）：
  1. f/awesome-chatgpt-prompts 模板库（jsDelivr 上的 2023-11 经典快照，约 167 条
     模板，80 KB）；
  2. GitHub Contents API 的同一文件（base64 解码）；
  3. 内置离线模板库（GitHub 均不可达时）。
  另用 GitHub REST API 获取仓库元数据与 prompt-engineering 主题热门仓库用于来源展示
  （失败不影响增强）。
- **智能组合**：中文/英文关键词意图匹配模板（翻译、代码、写作、总结、产品、数据、
  面试、故事、法律、医疗、健身、旅行、设计等 40 余类意图），叠加
  dair-ai/Prompt-Engineering-Guide 的提示词工程原则，自动识别输入语言生成输出约束。
- **交互**：加载状态、失败提示（原始输入始终不变）、离线回退警告、可编辑的增强结果、
  复制、替换、Esc / 点击遮罩关闭。
- **开启/关闭**：宿主侧注册 prompt-enhance 设置命名空间（schemastery 校验），
  Web 设置界面的「插件配置」组内提供开关卡片；关闭后按钮即时隐藏、智能体公告即时
  移除，设置持久化于 $DSH_HOME/settings.yaml。

## 结构

- lib/index.js — 宿主侧入口：系统提示词公告 + 设置命名空间注册；
- lib/client.js — 浏览器侧入口（ModuleLoader bundle）：按钮、弹窗、增强核心、
  设置卡片；
- cordis.patch.yml — 组合补丁：插入 ui-prompt-enhance 插件行。

## 安装

将本目录链接进 profile（dsh plugin --profile web add link:<本目录>，或等价地
pnpm add link:<本目录> + 在 profile 的 cordis.patch.yml 中加入本包
cordis.patch.yml 中的 insert 行），刷新 Web GUI 即可。

## 模型体验

宿主侧公告仅在 enabled 开启时注入一小段插件说明；浏览器侧数据流不进入模型请求。
