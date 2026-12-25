import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { Readable } from 'node:stream'
import test from 'node:test'

import {
  MAX_BODY_BYTES,
  createEnhanceHandler,
  isLoopbackAddress,
  isLoopbackOrigin,
  isLoopbackRequest,
  renderUserPrompt,
} from '../lib/helpers.js'

function makeReq({ method = 'POST', remoteAddress = '127.0.0.1', headers = {}, body = '' } = {}) {
  const req = Readable.from(body === '' ? [] : [body])
  req.method = method
  req.headers = headers
  req.socket = { remoteAddress }
  return req
}

function makeRes() {
  const res = new EventEmitter()
  res.statusCode = undefined
  res.headers = {}
  res.body = ''
  res.writeHead = (statusCode, headers = {}) => {
    res.statusCode = statusCode
    res.headers = headers
  }
  res.end = (chunk = '') => {
    res.body += chunk
  }
  return res
}

test('isLoopbackAddress accepts only IPv4/IPv6 loopback addresses', () => {
  assert.equal(isLoopbackAddress('127.0.0.1'), true)
  assert.equal(isLoopbackAddress('::1'), true)
  assert.equal(isLoopbackAddress('::ffff:127.0.0.1'), true)
  assert.equal(isLoopbackAddress('192.168.1.10'), false)
  assert.equal(isLoopbackAddress('10.0.0.1'), false)
  assert.equal(isLoopbackAddress('127.0.0.2'), false)
  assert.equal(isLoopbackAddress(undefined), false)
})

test('isLoopbackOrigin allows absent or loopback http(s) origins only', () => {
  assert.equal(isLoopbackOrigin(undefined), true)
  assert.equal(isLoopbackOrigin(''), true)
  assert.equal(isLoopbackOrigin('http://127.0.0.1:3000'), true)
  assert.equal(isLoopbackOrigin('http://localhost:8080'), true)
  assert.equal(isLoopbackOrigin('https://[::1]:443'), true)
  assert.equal(isLoopbackOrigin('https://evil.example'), false)
  assert.equal(isLoopbackOrigin('http://localhost.evil.example'), false)
  assert.equal(isLoopbackOrigin('null'), false)
  assert.equal(isLoopbackOrigin('javascript:alert(1)'), false)
  assert.equal(isLoopbackOrigin(['http://localhost:3000']), false)
})

test('isLoopbackRequest rejects spoofed Host from remote peer or bad Origin', () => {
  assert.equal(
    isLoopbackRequest({
      socket: { remoteAddress: '192.168.1.50' },
      headers: { host: '127.0.0.1:3000' },
    }),
    false,
  )
  assert.equal(
    isLoopbackRequest({
      socket: { remoteAddress: '127.0.0.1' },
      headers: { host: '127.0.0.1:3000', origin: 'https://evil.example' },
    }),
    false,
  )
  assert.equal(
    isLoopbackRequest({
      socket: { remoteAddress: '::ffff:127.0.0.1' },
      headers: { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' },
    }),
    true,
  )
})

test('renderUserPrompt inserts replacement tokens literally without $-expansion', () => {
  const tricky = 'price is $& and $$ and $\' and $`'
  const rendered = renderUserPrompt(tricky)
  assert.equal(rendered.includes(`USER INPUT: ${tricky}\n`), true)
})

test('handler returns 403 for non-loopback peer even with spoofed Host', async () => {
  const handler = createEnhanceHandler(async () => 'should not run')
  const req = makeReq({ remoteAddress: '203.0.113.5', headers: { host: 'localhost:3000' }, body: '{"text":"hi"}' })
  const res = makeRes()
  await handler(req, res)
  assert.equal(res.statusCode, 403)
})

test('handler returns 403 for cross-origin loopback request', async () => {
  const handler = createEnhanceHandler(async () => 'should not run')
  const req = makeReq({ headers: { origin: 'https://attacker.example' }, body: '{"text":"hi"}' })
  const res = makeRes()
  await handler(req, res)
  assert.equal(res.statusCode, 403)
})

test('handler returns 405 for non-POST methods', async () => {
  const handler = createEnhanceHandler(async () => 'should not run')
  const req = makeReq({ method: 'GET' })
  const res = makeRes()
  await handler(req, res)
  assert.equal(res.statusCode, 405)
})

test('handler returns 413 for oversized payload', async () => {
  const handler = createEnhanceHandler(async () => 'should not run')
  const big = JSON.stringify({ text: 'a'.repeat(MAX_BODY_BYTES) })
  const req = makeReq({ body: big })
  const res = makeRes()
  await handler(req, res)
  assert.equal(res.statusCode, 413)
  assert.deepEqual(JSON.parse(res.body), { ok: false, error: 'input too large' })
})

test('handler returns 413 for oversized multi-byte UTF-8 payload', async () => {
  const handler = createEnhanceHandler(async () => 'should not run')
  const big = JSON.stringify({ text: '你'.repeat(25000) }) // ~75KB UTF-8, <65536 chars
  const req = makeReq({ body: big })
  const res = makeRes()
  await handler(req, res)
  assert.equal(res.statusCode, 413)
})

test('handler returns enhanced prompt on valid loopback POST', async () => {
  const handler = createEnhanceHandler(async (text) => `enhanced:${text}`)
  const req = makeReq({
    headers: { origin: 'http://127.0.0.1:3000' },
    body: JSON.stringify({ text: '  hello $& world  ' }),
  })
  const res = makeRes()
  await handler(req, res)
  assert.equal(res.statusCode, 200)
  assert.deepEqual(JSON.parse(res.body), { ok: true, text: 'enhanced:hello $& world' })
})
