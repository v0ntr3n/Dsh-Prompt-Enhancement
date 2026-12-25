/**
 * Host loader entry for the dsh-prompt-enhance plugin.
 *
 * The host half owns three things:
 *
 * 1. a system-prompt section announcing the plugin to every agent;
 * 2. the settings section ('prompt-enhance' namespace) whose 'enabled' flag is
 *    the master on/off switch. The web settings surface edits it, the section
 *    disappears live when it is turned off, and the browser half hides the
 *    input-area button from the same value;
 * 3. a loopback HTTP route (/api/prompt-enhance) that performs one direct
 *    model completion per call — the fast enhancement engine (no agent loop,
 *    no tools).
 */

import { installSettingsSection, settingsNamespace } from '@deepseek-ai/dsh-settings'
import { BlockAssembler } from '@deepseek-ai/dsh-llm'
import z from 'schemastery'
import {
  ENHANCE_SYSTEM_TEMPLATE,
  createEnhanceHandler,
  renderUserPrompt,
  stripWrappingQuotes,
} from './helpers.js'

/** Order of the announcement section within the tool-guidance band. */
const SECTION_ORDER = 205

export const inject = ['systemPrompt', 'webServer', 'llm', 'agentDefaultModel']

/** Model-facing announcement: plugin presence, capabilities, and limits. */
export const PROMPT_ENHANCE_GUIDANCE = '本机已安装 dsh-prompt-enhance 插件（提示词增强）：输入框底部工具行、模型选择器左侧有一个「提示词增强」按钮。点击后插件读取当前输入草稿，交给一个专门的提示词工程专家框架（WorkBuddy 同款思路：明确目标、补充上下文、设定约束与输出格式、语言与输入保持一致、约 800 字以内、只输出增强后的提示词）由本地智能体直接改写并扩充原文，弹窗展示增强结果，用户确认后才回填输入框（也可复制或继续编辑）；智能体不可用时回退到 GitHub 提示词工程模板（f/awesome-chatgpt-prompts、dair-ai/Prompt-Engineering-Guide）做本地改写，原始输入始终不被改动；插件可在「设置 → 提示词增强」中开启/关闭。用户提到「提示词增强 / 增强提示词 / 优化提示词 / prompt enhance」时即指本插件，请据此协作。'

/**
 * Settings namespace of the plugin's master switch — the section the web
 * settings surface edits. Spelled here rather than imported: the browser half
 * spells the same value and must not depend on a Host package.
 */
export const PROMPT_ENHANCE_SETTINGS_NAMESPACE = settingsNamespace('prompt-enhance')

/** Plugin config, validated by the same-named schemastery schema. */
export const Config = z.object({
  /** Master switch: when false the button hides and the announcement drops. */
  enabled: z.boolean().default(true),
  /** In-page diagnostic record published by the browser half (read-only to users). */
  diagnostics: z.string().default(""),
})

/** Schema default, re-read for hand-built test contexts (the loader applies them normally). */
const DEFAULT_ENABLED = true

/**
 * Register the announcement section, gated on the composition entry's
 * 'enabled' (and the live settings value once the web settings surface is
 * served). The section is re-registered whenever the source changes, so a
 * settings edit takes effect without a restart.
 * @param ctx - the plugin context (systemPrompt injected).
 * @param config - resolved plugin config (schema defaults applied by the loader).
 */
/** One direct LLM completion (no agent loop, no tools) — the fast engine. */
async function enhanceWithLlm(ctx, text, signal) {
  const selection = ctx.agentDefaultModel.currentSelection()
  if (selection === undefined || !selection.provider || !selection.model) {
    throw new Error('no default model selection is available')
  }
  const assembler = new BlockAssembler()
  for await (const chunk of ctx.llm.stream({
    provider: selection.provider,
    model: selection.model,
    ...selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort },
    system: ENHANCE_SYSTEM_TEMPLATE,
    messages: [{ role: 'user', content: [{ type: 'text', text: renderUserPrompt(text) }] }],
    maxTokens: 1200,
    temperature: 0.7,
    signal,
  })) {
    assembler.push(chunk)
  }
  const finish = assembler.finish
  if (finish.kind === 'error' || finish.kind === 'aborted') {
    throw new Error(finish.failure && finish.failure.message ? finish.failure.message : 'model call failed')
  }
  const message = assembler.message()
  const out = message.content.filter((block) => block.type === 'text').map((block) => block.text).join('\n').trim()
  const cleaned = stripWrappingQuotes(out)
  if (cleaned === '') throw new Error('the model returned an empty result')
  return cleaned
}

/** Same-origin enhancement route the browser half calls. */
const ENHANCE_ROUTE_PATH = '/api/prompt-enhance'

export function apply(ctx, config) {
  // The live source the announcement reads: the settings section once the web
  // settings surface is served, the composition entry otherwise.
  let current = () => config ?? {}
  let disposeSection

  const sync = () => {
    if (disposeSection !== undefined) {
      disposeSection()
      disposeSection = undefined
    }
    if ((current().enabled ?? DEFAULT_ENABLED) === false) return
    disposeSection = ctx.systemPrompt.section({
      name: 'plugin:prompt-enhance',
      order: SECTION_ORDER,
      text: PROMPT_ENHANCE_GUIDANCE,
    })
  }

  // Fast LLM enhancement route: one direct model completion per call.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ENHANCE_ROUTE_PATH,
    handler: createEnhanceHandler((text, signal) => enhanceWithLlm(ctx, text, signal)),
  }), 'prompt-enhance: llm route')

  installSettingsSection(ctx, PROMPT_ENHANCE_SETTINGS_NAMESPACE, Config, config ?? {}, {
    setSource: (source) => { current = source },
    onChange: sync,
  })

  // Initial registration from the composition entry (covers deployments with
  // no settings service, whose installSettingsSection never fires its hooks).
  sync()
}
