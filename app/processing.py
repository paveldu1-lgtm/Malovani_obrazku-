from PIL import Image, ImageFilter
import numpy as np
import cv2
import io


def postprocess_lineart(image_bytes: bytes) -> bytes:
    """
    Convert input image bytes (PNG/JPEG/etc.) into a clean black-on-white line-art PNG suitable for coloring.

    Steps implemented:
    1. Load image with Pillow, convert to grayscale
    2. Resize if very large (keeps original by default)
    3. Apply bilateral filter (via OpenCV) to smooth colors but keep edges
    4. Use Canny edge detection to find strong edges
    5. Dilate/close small gaps in edges
    6. Invert and threshold to get black lines on white background
    7. Save as PNG bytes
    """
    # Load image
    img = Image.open(io.BytesIO(image_bytes)).convert('RGB')

    # Optionally resize to a max dimension to limit processing cost
    max_dim = 2048
    if max(img.size) > max_dim:
        ratio = max_dim / max(img.size)
        new_size = (int(img.size[0] * ratio), int(img.size[1] * ratio))
        img = img.resize(new_size, resample=Image.LANCZOS)

    img_gray = img.convert('L')  # grayscale

    # Convert to numpy array for OpenCV
    arr = np.array(img_gray)

    # Apply bilateral filter to smooth while preserving edges
    arr_filtered = cv2.bilateralFilter(arr, d=9, sigmaColor=75, sigmaSpace=75)

    # Edge detection (Canny)
    edges = cv2.Canny(arr_filtered, threshold1=50, threshold2=150)

    # Morphological closing to close small gaps
    kernel = np.ones((3,3), np.uint8)
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel, iterations=1)

    # Optional thinning - use ximgproc if available; fallback: dilate+erode to make lines more solid
    # Invert: edges are white on black from Canny; we want black lines on white
    inv = cv2.bitwise_not(closed)

    # Convert to PIL Image and ensure binary black/white
    pil_out = Image.fromarray(inv).convert('L')
    # Binarize with a threshold
    pil_out = pil_out.point(lambda p: 255 if p > 127 else 0)

    # Convert to RGB to ensure consistent PNG
    final = pil_out.convert('RGB')

    buf = io.BytesIO()
    final.save(buf, format='PNG')
    return buf.getvalue()
