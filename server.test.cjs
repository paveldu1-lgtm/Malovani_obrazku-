const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createServer } = require('./server.cjs')

async function withServer(fetchImpl, run) {
  const server = createServer({ apiKey: 'test-key', fetchImpl })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    await run(`http://127.0.0.1:${server.address().port}`)
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
}

test('generates an image through OpenAI', async () => {
  await withServer(async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/images/generations')
    assert.equal(options.headers.Authorization, 'Bearer test-key')
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'gpt-image-1')
    assert.equal(body.size, '1024x1024')
    assert.match(body.prompt, /subject realistically/)
    assert.match(body.prompt, /kočka/)
    assert.match(body.prompt, /fully enclosed/)
    assert.match(body.prompt, /No colors, gray, shading/)
    return new Response(JSON.stringify({ data: [{ b64_json: 'image-data' }] }), { status: 200 })
  }, async base => {
    const response = await fetch(`${base}/generate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: ' kočka ' })
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { image_base64: 'image-data' })
  })
})

test('rejects invalid requests without calling OpenAI', async () => {
  await withServer(() => { throw new Error('Unexpected OpenAI call') }, async base => {
    for (const [body, contentType, status] of [
      ['{}', 'application/json', 400],
      ['not json', 'application/json', 400],
      [JSON.stringify({ prompt: ' '.repeat(2) }), 'application/json', 400],
      [JSON.stringify({ prompt: 'a'.repeat(4001) }), 'application/json', 400],
      ['a'.repeat(16385), 'application/json', 413],
      ['{}', 'text/plain', 415]
    ]) {
      const response = await fetch(`${base}/generate`, {
        method: 'POST', headers: { 'Content-Type': contentType }, body
      })
      assert.equal(response.status, status)
    }
  })
})

test('reports upstream failures without exposing their contents', async () => {
  await withServer(async () => new Response('sensitive upstream message', { status: 401 }), async base => {
    const response = await fetch(`${base}/generate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'kočka' })
    })
    assert.equal(response.status, 502)
    const body = await response.text()
    assert.match(body, /klíč/)
    assert.doesNotMatch(body, /sensitive|test-key/)
  })
})

test('rejects an upstream response without image data', async () => {
  await withServer(async () => new Response(JSON.stringify({ data: [] })), async base => {
    const response = await fetch(`${base}/generate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'kočka' })
    })
    assert.equal(response.status, 502)
  })
})
