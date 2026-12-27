const http = require('node:http')

const MAX_BODY_BYTES = 16 * 1024
const MAX_PROMPT_LENGTH = 4000

function createServer({ apiKey, fetchImpl = fetch }) {
  return http.createServer(async (req, res) => {
    function send(status, body) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(body))
    }

    if (req.url !== '/generate' || req.method !== 'POST') {
      send(404, { error: 'Endpoint nebyl nalezen.' })
      return
    }
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
      send(415, { error: 'Požadavek musí obsahovat JSON.' })
      return
    }

    let size = 0
    const chunks = []
    try {
      for await (const chunk of req) {
        size += chunk.length
        if (size <= MAX_BODY_BYTES) chunks.push(chunk)
      }
    } catch (error) {
      console.error('Chyba při čtení požadavku:', error.message)
      return
    }
    if (size > MAX_BODY_BYTES) {
      send(413, { error: 'Požadavek je příliš velký.' })
      return
    }

    let input
    try {
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      send(400, { error: 'Neplatný JSON.' })
      return
    }
    if (!input || typeof input.prompt !== 'string' || !input.prompt.trim() || input.prompt.length > MAX_PROMPT_LENGTH) {
      send(400, { error: `Zadejte text o délce 1 až ${MAX_PROMPT_LENGTH} znaků.` })
      return
    }

    try {
      const response = await fetchImpl('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt: `Create a printable black-and-white coloring page depicting the following subject realistically, with natural proportions and recognizable details: ${input.prompt.trim()}

Use clean, continuous black outlines on a plain white background. Make the areas to be colored white, clearly separated, and fully enclosed by connected outlines, with no gaps between boundaries. Use sufficiently large, distinct areas that are easy to color; avoid tiny or crowded details. Keep important details while simplifying textures into outlines. No colors, gray, shading, gradients, hatching, filled black areas, text, or watermarks.`,
          size: '1024x1024'
        }),
        signal: AbortSignal.timeout(120000)
      })
      if (!response.ok) {
        console.error('OpenAI API vrátilo stav:', response.status)
        const message = response.status === 401
          ? 'OpenAI odmítlo API klíč.'
          : response.status === 429
            ? 'Byl překročen limit OpenAI nebo není dostupný kredit.'
            : 'Generování obrázku pomocí OpenAI selhalo.'
        send(502, { error: message })
        return
      }
      const data = await response.json()
      const image = data?.data?.[0]?.b64_json
      if (typeof image !== 'string' || !image) {
        console.error('OpenAI API vrátilo odpověď bez obrázku.')
        send(502, { error: 'OpenAI nevrátilo obrázek.' })
        return
      }
      send(200, { image_base64: image })
    } catch (error) {
      console.error('Chyba při volání OpenAI:', error.message)
      send(502, { error: 'OpenAI není dostupné nebo vypršel časový limit.' })
    }
  })
}

if (require.main === module) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    console.error('Nastavte proměnnou prostředí OPENAI_API_KEY.')
    process.exitCode = 1
  } else {
    createServer({ apiKey }).listen(8000, '127.0.0.1', () => {
      console.log('Backend naslouchá na http://127.0.0.1:8000')
    })
  }
}

module.exports = { createServer }
