import React, { useEffect, useRef, useState } from 'react'
import { fillArea } from './coloring.mjs'

const colors = [
  ['Bílá', '#ffffff'], ['Černá', '#000000'], ['Červená', '#e53935'],
  ['Oranžová', '#fb8c00'], ['Žlutá', '#fdd835'], ['Zelená', '#43a047'],
  ['Modrá', '#1e88e5'], ['Fialová', '#8e24aa'], ['Růžová', '#ec407a'],
  ['Hnědá', '#795548'], ['Šedá', '#9e9e9e']
]

export default function App() {
  const [prompt, setPrompt] = useState('')
  const [imageUrl, setImageUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [selectedColor, setSelectedColor] = useState('#e53935')
  const [imageReady, setImageReady] = useState(false)
  const canvasRef = useRef(null)
  const originalRef = useRef(null)

  useEffect(() => {
    if (!imageUrl) return
    setImageReady(false)
    originalRef.current = null
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = canvasRef.current
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) throw new Error('Prohlížeč nepodporuje vybarvování obrázků.')
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0)
        originalRef.current = context.getImageData(0, 0, canvas.width, canvas.height).data
        setImageReady(true)
      } catch (e) {
        console.error(e)
        alert('Obrázek nelze připravit k vybarvování. Zkuste jej vygenerovat znovu.')
      }
    }
    image.onerror = () => {
      alert('Obrázek se nepodařilo načíst. Zkuste jej vygenerovat znovu.')
    }
    image.src = imageUrl
    return () => {
      image.onload = null
      image.onerror = null
    }
  }, [imageUrl])

  async function handleGenerate() {
    setLoading(true)
    try {
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.error || `Chyba serveru: ${resp.status}`)
      if (data.image_base64) {
        setImageUrl('data:image/png;base64,' + data.image_base64)
      } else if (data.image_url) {
        setImageUrl(data.image_url)
      } else {
        throw new Error('Server nevrátil obrázek.')
      }
    } catch (e) {
      console.error(e)
      alert(e.message || 'Chyba při volání backendu')
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    if (!imageReady) return
    try {
      const blob = await new Promise((resolve, reject) => {
        canvasRef.current.toBlob(result => result ? resolve(result) : reject(new Error('Obrázek nelze uložit.')), 'image/png')
      })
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

  function handleColor(event) {
    if (!imageReady || !originalRef.current) return
    try {
      const canvas = canvasRef.current
      const rect = canvas.getBoundingClientRect()
      const x = Math.floor((event.clientX - rect.left) * canvas.width / rect.width)
      const y = Math.floor((event.clientY - rect.top) * canvas.height / rect.height)
      const context = canvas.getContext('2d', { willReadFrequently: true })
      const image = context.getImageData(0, 0, canvas.width, canvas.height)
      const color = [1, 3, 5].map(offset => parseInt(selectedColor.slice(offset, offset + 2), 16))
      if (fillArea(originalRef.current, image.data, canvas.width, canvas.height, x, y, color)) {
        context.putImageData(image, 0, 0)
      }
    } catch (e) {
      console.error(e)
      alert('Plochu se nepodařilo vybarvit.')
    }
  }

  return (
    <div className="container">
      <h1>Malování obrázků — PWA (MVP)</h1>
      <p>Zadejte téma realistické omalovánky, např. „kočka v parku“.</p>
      <div className="controls">
        <input value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Zadejte prompt" />
        <button onClick={handleGenerate} disabled={loading || !prompt}>
          {loading ? 'Generuji…' : 'Generovat'}
        </button>
        <button onClick={handleExport} disabled={!imageReady}>Export / Share</button>
      </div>

      <fieldset className="palette" disabled={!imageReady}>
        <legend>Barva k vybarvení</legend>
        {colors.map(([name, value]) => (
          <button
            key={value}
            type="button"
            className="color"
            style={{ backgroundColor: value }}
            aria-label={name}
            aria-pressed={selectedColor === value}
            title={name}
            onClick={() => setSelectedColor(value)}
          />
        ))}
      </fieldset>
      {imageReady && <p>Vyberte barvu a klikněte na plochu obrázku. Dalším kliknutím ji můžete přebarvit.</p>}

      <div className="imageArea">
        {imageUrl ? (
          <canvas ref={canvasRef} onClick={handleColor} aria-label="Omalovánka: kliknutím vybarvíte plochu vybranou barvou" />
        ) : (
          <div className="placeholder">Zatím žádný obrázek</div>
        )}
      </div>

      <footer>
        <small>Generování obrázků využívá OpenAI API.</small>
      </footer>
    </div>
  )
}
