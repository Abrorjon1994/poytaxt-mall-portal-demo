"""Image validation and lossless-feeling WebP optimization pipeline (Pillow)."""

import io
import uuid
from pathlib import Path

from django.conf import settings
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB upload cap
MAX_IMAGE_WIDTH = 1200
WEBP_QUALITY = 82
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def optimize_and_save_product_image(uploaded_file) -> str:
    """Validate an uploaded image (<=5MB, JPG/PNG/WebP), strip EXIF, resize to <=1200px, save as WebP.

    Returns the public MEDIA_URL path (e.g. '/media/products/<uuid>.webp').
    """
    if uploaded_file.size > MAX_IMAGE_BYTES:
        raise ValueError("Image size must not exceed 5 MB.")

    raw_bytes = uploaded_file.read()
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image size must not exceed 5 MB.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            if (img.format or "").upper() not in ALLOWED_FORMATS:
                raise ValueError("Only JPG, PNG, and WebP images are allowed.")

            # Respect EXIF orientation, then drop all EXIF metadata by converting cleanly
            img = ImageOps.exif_transpose(img)
            if img.mode not in ("RGB", "RGBA"):
                img = img.convert("RGB")

            if img.width > MAX_IMAGE_WIDTH:
                ratio = MAX_IMAGE_WIDTH / float(img.width)
                new_height = max(1, int(img.height * ratio))
                img = img.resize((MAX_IMAGE_WIDTH, new_height), Image.Resampling.LANCZOS)

            out_dir = Path(settings.MEDIA_ROOT) / "products"
            out_dir.mkdir(parents=True, exist_ok=True)
            filename = f"{uuid.uuid4().hex}.webp"
            out_path = out_dir / filename
            img.save(out_path, format="WEBP", quality=WEBP_QUALITY, method=6)
    except UnidentifiedImageError as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc

    media_url = settings.MEDIA_URL.rstrip("/")
    return f"{media_url}/products/{filename}"
