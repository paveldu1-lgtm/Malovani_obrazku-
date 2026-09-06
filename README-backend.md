# Backend (FastAPI) for Malování obrázků — scaffold

Tento README popisuje, jak spustit lokálně a jak nasadit backend do Google Cloud Run.

Obsah
- app/ - FastAPI aplikace
- requirements.txt
- Dockerfile
- scripts/deploy.sh - pomocný skript pro Cloud Run

Lokální spuštění
1. Vytvořte a aktivujte virtuální prostředí (doporučeno):
   python -m venv .venv
   source .venv/bin/activate
2. Nainstalujte závislosti:
   pip install -r requirements.txt
3. Spusťte server:
   uvicorn app.main:app --reload --port 8000
4. Backend bude dostupný na http://localhost:8000

Proxy z frontendu (vite)
- Veškeré volání z frontendu jsou očekávány na /api/generate. Pro lokální testování použijte Vite proxy (vite.config.js v repo) nebo nastavte direktně adresu backendu ve src/App.jsx.

Konfigurace provideru modelů
- Tento scaffold obsahuje mock režim (MODEL_PROVIDER=mock), který generuje jednoduchý placeholder obrázek.
- Pro reálné generování obrázků implementujte klienta pro váš model provider (Stability/Replicate/OpenAI). Vytvořte modul app/model_provider.py a přidejte logiku volání API a získání PNG bytes.

Ukládání do Google Drive (volitelné)
Doporučený postup: Service Account + sdílená složka
1. V Google Cloud Console vytvořte Service Account a stáhněte JSON klíč.
2. V Google Drive vytvořte složku, otevřete sdílení a přidejte email service accountu s právy "Editor" (nebo "Viewer" + práva k nahrávání skrze API).
3. Vytvořte Secret v Secret Manageru a nahrajte obsah JSON klíče.
4. Nakonfigurujte Cloud Run service tak, aby měl env var DRIVE_SERVICE_ACCOUNT_SECRET=projects/PROJECT_NUMBER/secrets/SECRET_NAME/versions/latest

Implementace uploadu do Drive
- V repo je místo pro modul app/drive_upload.py (není automaticky generován). Můžeme ho přidat a implementovat uložení bytes přes googleapiclient.

Nasazení na Cloud Run
1. Povolit API: Cloud Run, Cloud Build, Secret Manager, Drive API
2. Spustit: ./scripts/deploy.sh YOUR_PROJECT_ID europe-west1
3. Upravit proměnné prostředí na Cloud Run (MODEL_PROVIDER, MODEL_API_KEY, SAVE_TO_DRIVE a DRIVE_SERVICE_ACCOUNT_SECRET)

Bezpečnost
- Nikdy neukládejte API klíče přímo v repu. Použijte Secret Manager.
- Pokud nechcete veřejný přístup k endpointu, nepoužívejte --allow-unauthenticated a nakonfigurujte IAM pro Cloud Run.
