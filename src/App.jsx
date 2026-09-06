import React, { useState } from 'react'

export default function App() {
  const [prompt, setPrompt] = useState('')
  const [imageUrl, setImageUrl] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleGenerate() {
    setLoading(true)
    try {
      // TODO: replace with your backend URL
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      })
      if (resp.ok) {
        // Expect JSON { image_base64 }
        const data = await resp.json()
        if (data.image_base64) {
          setImageUrl('data:image/png;base64,' + data.image_base64)
        } else if (data.image_url) {
          setImageUrl(data.image_url)
        }
      } else {
        alert('Server error: ' + resp.status)
      }
    } catch (e) {
      console.error(e)
      alert('Chyba při volání backendu')
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    if (!imageUrl) return
    try {
      const res = await fetch(imageUrl)
      const blob = await res.blob()
      const file = new File([blob], 'malba.png', { type: blob.type })

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Moje vybarvená malba' })
      } else {
        // fallback: download
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'malba.png'
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
        alert('Obrázek stažen — zkontrolujte složku Stažené nebo sdílecí možnosti vašeho zařízení')
      }
    } catch (e) {
      console.error(e)
      alert('Export selhal')
    }
  }

  return (
    <div className="container">
      <h1>Malování obrázků — PWA (MVP)</h1>
      <p>Zadejte téma obrázku, např. „kočka v parku, coloring book style“</p>
      <div className="controls">
        <input value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Zadejte prompt" />
        <button onClick={handleGenerate} disabled={loading || !prompt}>
          {loading ? 'Generuji…' : 'Generovat'}
        </button>
        <button onClick={handleExport} disabled={!imageUrl}>Export / Share</button>
      </div>

      <div className="imageArea">
        {imageUrl ? (
          <img src={imageUrl} alt="Vygenerovaný obrázek" />
        ) : (
          <div className="placeholder">Zatím žádný obrázek</div>
        )}
      </div>

      <footer>
        <small>Backend není připojen — nahraďte endpoint /api/generate svým serverem nebo lokální implementací.</small>
      </footer>
    </div>
  )
}
