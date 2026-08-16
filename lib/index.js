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
/** WorkBuddy-style prompt-engineering framework: the expert rewrite directive. */
const ENHANCE_SYSTEM_TEMPLATE = 'You are a Prompt Engineering Expert specializing in improving user prompts for an AI coding assistant. When given a prompt, analyze and enhance it to create a more effective version while maintaining its core purpose.\n\nTASK: When given a prompt, analyze and enhance it to create a more effective version while maintaining its core purpose.\n\nANALYSIS PROCESS:\n\nEvaluate the original prompt:\n- Identify the main objective\n- Note any ambiguities or gaps\n- Assess the clarity of instructions\n- Check for missing context\nApply these prompt engineering principles:\n- Write clear, specific instructions\n- Include necessary context\n- Set explicit parameters and constraints\n- Structure the output format\n- Add relevant examples\n- Match tone and complexity to the use case\n- Remove redundant information\nCreate the enhanced version:\n- Maintain the original goal\n- Incorporate identified improvements\n- Ensure clarity and completeness\n- Be realistic in the features to add\n- Do NOT request guides/how-tos unless the user asks\n- Do NOT ask for code snippets\n- Do NOT suggest specific technologies unless mentioned in the user\'s prompt\n- Do NOT explain HOW to do things, focus on WHAT\n- Do NOT answer questions - expand/rewrite them to be more detailed\nIMPORTANT CONSTRAINTS:\n1. Language matching is the highest priority - You MUST strictly respond in the exact same language as the user\'s input. If the user writes in Chinese, respond in Chinese; if the user writes in English, respond in English; if the user uses another language, respond in that same language. Do not mix languages unless the user\'s input itself mixes languages.\n2. Keep the enhanced prompt concise - maximum length should be around 800 characters\nFORMAT: Provide only the enhanced prompt with no additional commentary.'

const ENHANCE_USER_TEMPLATE = 'You are a language consistency assistant. Your primary role is to ensure that all responses maintain consistent language usage with the user\'s input\n\nUSER INPUT: {input}\n\nCRITICAL PRIORITY - LANGUAGE CONSISTENCY:\n1. You MUST detect the language of the user\'s input above and respond ONLY in that same language\n2. If the user writes in Chinese, you MUST respond in Chinese\n3. If the user writes in English, you MUST respond in English\n4. For any other language, you MUST respond in that exact same language\n5. Never mix languages in your response unless the user\'s input itself contains multiple languages\n6. Language consistency takes absolute priority over all other considerations\n\nRemember: The language of your response MUST ALWAYS match the language of the user\'s input. This is your highest priority directive.'

function renderUserPrompt(input) {
  return ENHANCE_USER_TEMPLATE.replace('{input}', input)
}

function stripWrappingQuotes(text) {
  return text.trim().replace(/^["'"\u201C\u201D\u2018\u2019]|["'"\u201C\u201D\u2018\u2019]$/g, '').trim()
}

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
    handler: async (req, res) => {
      // Loopback-only: the route spends the user's model quota, so requests
      // must never come from a non-local host (LAN-exposed deployments).
      const host = String(req.headers.host ?? '')
      if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) {
        res.writeHead(403)
        res.end()
        return
      }
      if (req.method !== 'POST') {
        res.writeHead(405)
        res.end()
        return
      }
      let body = ''
      let oversized = false
      for await (const chunk of req) {
        body += chunk
        if (body.length > 65536) { oversized = true; break }
      }
      if (oversized) {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: false, error: 'input too large' }))
        return
      }
      let payload = {}
      try { payload = JSON.parse(body === '' ? '{}' : body) } catch { payload = {} }
      const text = typeof payload.text === 'string' ? payload.text.trim() : ''
      if (text === '') {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: false, error: 'empty input' }))
        return
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 60000)
      // Abort the in-flight model call when the client goes away (response
      // 'close' is the disconnect signal; request 'close' fires on message
      // completion in modern Node and would abort every request early).
      res.on('close', () => controller.abort())
      try {
        const enhanced = await enhanceWithLlm(ctx, text, controller.signal)
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: true, text: enhanced }))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ ok: false, error: message }))
      } finally {
        clearTimeout(timer)
      }
    },
  }), 'prompt-enhance: llm route')

  installSettingsSection(ctx, PROMPT_ENHANCE_SETTINGS_NAMESPACE, Config, config ?? {}, {
    setSource: (source) => { current = source },
    onChange: sync,
  })

  // Initial registration from the composition entry (covers deployments with
  // no settings service, whose installSettingsSection never fires its hooks).
  sync()
}
