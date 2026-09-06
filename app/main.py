from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import os
import base64
import io
import logging
from .processing import postprocess_lineart

# Optional imports for Drive/Model integrations
import requests

app = FastAPI(title="Malovani obrazku - Backend (FastAPI)")
logger = logging.getLogger("uvicorn")

MODEL_PROVIDER = os.environ.get('MODEL_PROVIDER', 'mock')
MODEL_API_KEY = os.environ.get('MODEL_API_KEY')
SAVE_TO_DRIVE = os.environ.get('SAVE_TO_DRIVE', 'false').lower() == 'true'

class GenerateRequest(BaseModel):
    prompt: str
    width: int = 1024
    height: int = 1024
    model: str | None = None


@app.post('/generate')
async def generate(req: GenerateRequest):
    if not req.prompt:
        raise HTTPException(status_code=400, detail='Empty prompt')

    # 1) Generate image bytes (provider-specific)
    if MODEL_PROVIDER == 'mock' or MODEL_API_KEY is None:
        # Return a small placeholder PNG (white image with thin rectangle)
        from PIL import Image, ImageDraw
        im = Image.new('RGB', (req.width, req.height), color='white')
        draw = ImageDraw.Draw(im)
        draw.rectangle([10, 10, req.width-10, req.height-10], outline='black')
        buf = io.BytesIO()
        im.save(buf, format='PNG')
        img_bytes = buf.getvalue()
    else:
        # Example: call an external image generation API (Stability/Replicate/OpenAI)
        # You should implement provider-specific clients. Here is a placeholder for demonstration.
        # This will raise until provider code is added.
        raise HTTPException(status_code=501, detail='Model provider not implemented in scaffold')

    # 2) Postprocess to line-art
    try:
        lineart_bytes = postprocess_lineart(img_bytes)
    except Exception as e:
        logger.exception('Postprocessing failed')
        raise HTTPException(status_code=500, detail='Postprocessing failed')

    result = { 'image_base64': base64.b64encode(lineart_bytes).decode('utf-8') }

    # 3) Optionally save to Google Drive (if configured)
    if SAVE_TO_DRIVE:
        try:
            from .drive_upload import save_bytes_to_drive
            file_id = save_bytes_to_drive(lineart_bytes, 'lineart.png')
            result['drive_file_id'] = file_id
        except Exception:
            logger.exception('Saving to Drive failed')

    return JSONResponse(result)


@app.post('/to-lineart')
async def to_lineart(file: UploadFile = File(...)):
    contents = await file.read()
    try:
        lineart_bytes = postprocess_lineart(contents)
    except Exception:
        logger.exception('Postprocessing failed')
        raise HTTPException(status_code=500, detail='Postprocessing failed')

    return JSONResponse({ 'image_base64': base64.b64encode(lineart_bytes).decode('utf-8') })


@app.get('/health')
async def health():
    return { 'status': 'ok' }
