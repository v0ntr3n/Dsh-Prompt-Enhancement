/**
 * Pure, dependency-free security and prompt helpers for dsh-prompt-enhance.
 * Kept separate from lib/index.js so unit tests can run directly with `node --test`.
 */

/** WorkBuddy-style prompt-engineering framework: the expert rewrite directive. */
export const ENHANCE_SYSTEM_TEMPLATE = 'You are a Prompt Engineering Expert specializing in improving user prompts for an AI coding assistant. When given a prompt, analyze and enhance it to create a more effective version while maintaining its core purpose.\n\nTASK: When given a prompt, analyze and enhance it to create a more effective version while maintaining its core purpose.\n\nANALYSIS PROCESS:\n\nEvaluate the original prompt:\n- Identify the main objective\n- Note any ambiguities or gaps\n- Assess the clarity of instructions\n- Check for missing context\nApply these prompt engineering principles:\n- Write clear, specific instructions\n- Include necessary context\n- Set explicit parameters and constraints\n- Structure the output format\n- Add relevant examples\n- Match tone and complexity to the use case\n- Remove redundant information\nCreate the enhanced version:\n- Maintain the original goal\n- Incorporate identified improvements\n- Ensure clarity and completeness\n- Be realistic in the features to add\n- Do NOT request guides/how-tos unless the user asks\n- Do NOT ask for code snippets\n- Do NOT suggest specific technologies unless mentioned in the user\'s prompt\n- Do NOT explain HOW to do things, focus on WHAT\n- Do NOT answer questions - expand/rewrite them to be more detailed\nIMPORTANT CONSTRAINTS:\n1. Language matching is the highest priority - You MUST strictly respond in the exact same language as the user\'s input. If the user writes in Chinese, respond in Chinese; if the user writes in English, respond in English; if the user uses another language, respond in that same language. Do not mix languages unless the user\'s input itself mixes languages.\n2. Keep the enhanced prompt concise - maximum length should be around 800 characters\nFORMAT: Provide only the enhanced prompt with no additional commentary.'

export const ENHANCE_USER_TEMPLATE = 'You are a language consistency assistant. Your primary role is to ensure that all responses maintain consistent language usage with the user\'s input\n\nUSER INPUT: {input}\n\nCRITICAL PRIORITY - LANGUAGE CONSISTENCY:\n1. You MUST detect the language of the user\'s input above and respond ONLY in that same language\n2. If the user writes in Chinese, you MUST respond in Chinese\n3. If the user writes in English, you MUST respond in English\n4. For any other language, you MUST respond in that exact same language\n5. Never mix languages in your response unless the user\'s input itself contains multiple languages\n6. Language consistency takes absolute priority over all other considerations\n\nRemember: The language of your response MUST ALWAYS match the language of the user\'s input. This is your highest priority directive.'

export const MAX_BODY_BYTES = 65536

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LOOPBACK_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]'])

export function renderUserPrompt(input) {
  return ENHANCE_USER_TEMPLATE.replace('{input}', () => input)
}

export function stripWrappingQuotes(text) {
  return text.trim().replace(/^["'"\u201C\u201D\u2018\u2019]|["'"\u201C\u201D\u2018\u2019]$/g, '').trim()
}

export function isLoopbackAddress(remoteAddress) {
  return typeof remoteAddress === 'string' && LOOPBACK_ADDRESSES.has(remoteAddress)
}

export function isLoopbackOrigin(origin) {
  if (origin === undefined || origin === null || origin === '') return true
  if (typeof origin !== 'string') return false
  let parsed
  try {
    parsed = new URL(origin)
  } catch {
    return false
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
  return LOOPBACK_HOSTNAMES.has(parsed.hostname)
}

export function isLoopbackRequest(req) {
  if (!isLoopbackAddress(req?.socket?.remoteAddress)) return false
  if (!isLoopbackOrigin(req?.headers?.origin)) return false
  return true
}

export function createEnhanceHandler(enhanceFn) {
  return async (req, res) => {
    // Loopback-only: validate the actual peer socket address and Origin header
    // (when present) rather than trusting the spoofable Host header.
    if (!isLoopbackRequest(req)) {
      res.writeHead(403)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      res.writeHead(405)
      res.end()
      return
    }
    const chunks = []
    let totalBytes = 0
    let oversized = false
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8')
      totalBytes += buf.length
      if (totalBytes > MAX_BODY_BYTES) {
        oversized = true
        break
      }
      chunks.push(buf)
    }
    if (oversized) {
      res.writeHead(413, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: false, error: 'input too large' }))
      return
    }
    const body = Buffer.concat(chunks).toString('utf8')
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
      const enhanced = await enhanceFn(text, controller.signal)
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: true, text: enhanced }))
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: false, error: message }))
    } finally {
      clearTimeout(timer)
    }
  }
}
