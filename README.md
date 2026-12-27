# Malování obrázků — PWA

Frontend v Reactu s lokálním Node.js backendem pro generování obrázků přes OpenAI API.
Zadané téma se použije pro realistickou černobílou omalovánku s uzavřenými, dostatečně velkými plochami k vybarvení. Model tyto pokyny nemusí dodržet dokonale, takže u některých obrázků mohou zůstat mezery v obrysech.

## Spuštění ve Windows

Je potřeba Node.js 18 nebo novější a OpenAI API klíč s přístupem k modelu `gpt-image-1`. Generování může být zpoplatněno; případné limity a fakturaci spravujete u OpenAI.

V adresáři projektu nainstalujte závislosti a v prvním okně PowerShellu spusťte backend:

```powershell
npm install
$env:OPENAI_API_KEY = "váš-api-klíč"
npm run backend
```

Klíč zadávejte pouze na svém počítači, nesdílejte jej a nevkládejte do zdrojových souborů. Proměnná platí pro aktuální okno PowerShellu.

V druhém okně PowerShellu přejděte do stejného adresáře a spusťte frontend:

```powershell
npm run dev
```

Otevřete adresu vypsanou Vite, obvykle `http://localhost:5173`. Backend musí zůstat spuštěný. Vývojový server přesměrovává `/api/generate` na lokální backend (`127.0.0.1:8000/generate`); klíč se do prohlížeče neposílá.

Po vygenerování obrázku vyberte barvu z palety a klikněte na plochu, kterou chcete vybarvit. Stejnou plochu můžete přebarvit nebo vrátit na bílou; export obsahuje aktuálně vybarvený obrázek. Pokud obrys obsahuje mezeru, barva může přetéct do sousední plochy.

Backend je určen pouze pro lokální použití, naslouchá jen na localhostu a nemá ověřování uživatelů. Pro veřejné nasazení je nutné doplnit zabezpečení, omezení provozu a vhodný reverse proxy. Samotné `npm run preview` API nepřesměrovává.

Kontroly:

```powershell
npm test
npm run build
```
