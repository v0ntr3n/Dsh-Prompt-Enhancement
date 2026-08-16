# dsh-prompt-enhancement

[English](#english) · 一个独立的 dsh Web GUI 插件：在输入框旁提供「提示词增强」按钮，
结合 GitHub 提示词工程开源模板优化当前输入，并在「设置」中提供独立的开关。

## 功能

- **按钮**：注册进官方 `conversation.input.left` 槽位（ui-conversation 声明的输入区扩展点），
  与既有输入框逻辑无缝集成；样式使用 shell 的 `--dsw-*` 设计令牌，带 hover / active / 加载旋转效果。
- **GitHub 数据源**（按序回退）：
  1. `f/awesome-chatgpt-prompts` 模板库（jsDelivr 上的 2023-11 经典快照，约 167 条模板，80 KB）；
  2. GitHub Contents API 的同一文件（base64 解码）；
  3. 内置离线模板库（GitHub 均不可达时）。
  另用 GitHub REST API 获取仓库元数据与 prompt-engineering 主题热门仓库用于来源展示（失败不影响增强）。
- **智能组合**：中/英文关键词意图匹配模板（翻译、代码、写作、总结、产品、数据、面试、故事、
  法律、医疗、健身、旅行、设计等 40 余类意图），叠加 dair-ai/Prompt-Engineering-Guide 的提示词
  工程原则，自动识别输入语言生成输出约束。
- **交互**：加载状态、失败提示（原始输入始终不变）、离线回退警告、可编辑的增强结果、复制、
  替换、Esc / 点击遮罩关闭。
- **独立的开启/关闭**：在「设置」中注册自己的独立版块（导航栏「提示词增强」），页内提供
  开启/关闭开关；关闭后按钮即时隐藏、智能体公告即时移除，状态持久化于 settings.yaml。
  不依赖任何第三方 UI 分组插件。

## 结构

```
cordis.patch.yml      组合补丁：插入 ui-prompt-enhance 插件行
lib/index.js          宿主侧入口：系统提示词公告 + 设置命名空间注册
lib/client.js         浏览器侧入口（ModuleLoader bundle）：按钮、弹窗、增强核心、设置版块
scripts/              本地安装辅助脚本（不随包发布）
```

## 安装

```bash
# 1. 链接进 web profile（等价于 pnpm add link:<本目录> 并登记 bundle）
dsh plugin --profile web add link:$(pwd)

# 2. 让 Web 设置界面能读写本插件的开关（一次性，修改 dsh 安装目录）
#    在 @deepseek-ai/dsh-host-apiproxy/lib/index.js 的
#    WEB_SETTINGS_NAMESPACES 数组中加入 "prompt-enhance"，然后重启 dsh。
#    不做这一步时开关界面显示不可用，可改为直接编辑
#    ~/.dsh/settings.yaml 中的 prompt-enhance.enabled: true/false。
```

刷新 Web GUI 后：输入框底部工具行出现「提示词增强」按钮；「设置」导航栏出现独立
「提示词增强」版块（含开关）。

## 模型体验

宿主侧公告仅在 enabled 开启时注入一小段插件说明；浏览器侧数据流不进入模型请求。

## License

MIT

---

## English

A standalone dsh web GUI plugin: an "Enhance" button next to the composer input that improves
the current draft with GitHub prompt-engineering templates, plus its own settings section with
an on/off switch.

- Input-area button registered in the official `conversation.input.left` slot.
- Fetches `f/awesome-chatgpt-prompts` templates (jsDelivr → GitHub Contents API → built-in
  offline fallback), matches the draft against 40+ Chinese/English intent groups, and composes
  role framing + context + constraints + output format.
- Confirm dialog with loading state, error/offline warnings, edit/copy/replace; the original
  input is never modified on failure.
- Independent settings section under Settings (nav entry "Prompt Enhance") with a persistent
  on/off switch; no dependency on third-party UI plugin groups.

Install: link into the web profile and (once) add "prompt-enhance" to `WEB_SETTINGS_NAMESPACES`
in `@deepseek-ai/dsh-host-apiproxy/lib/index.js`, then restart dsh.

MIT
