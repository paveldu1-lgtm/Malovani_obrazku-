# Malování obrázků — PWA scaffold

Toto je minimální scaffold PWA frontend (React + Vite) pro projekt "Malovani_obrazku-".

Co obsahuje:
- jednoduché UI pro zadání promptu a zobrazení vygenerovaného obrázku
- tlačítko Export / Share (používá Web Share API nebo fallback ke stažení)
- základní manifest a service worker

Jak spustit lokálně:
1. Nainstalujte závislosti: npm install
2. Spusťte vývojový server: npm run dev
3. Otevřete v prohlížeči: http://localhost:5173

Backend:
- Projekt obsahuje volání na /api/generate jako stub. Nahraďte to vlastním backendem (např. FastAPI), který vrací JSON { image_base64: "..." } nebo { image_url: "..." }.

Poznámka o backendu na Google Disku:
- Google Drive není přímo server pro spouštění backendového kódu. Můžete však ukládat výsledné obrázky na Drive (pomocí Drive API) nebo hostovat statický frontend na Drive (omezeně), ale pro volání modelů a postprocessingu doporučuji malý server (lokálně nebo na VPS) který bude ukládat soubory do Drive přes API pokud to potřebujete.
