"""Image validation and lossless-feeling WebP optimization pipeline (Pillow)."""

import io
import uuid

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_IMAGE_BYTES = getattr(settings, "MAX_UPLOAD_SIZE_BYTES", 5 * 1024 * 1024)
MAX_IMAGE_WIDTH = 1200
WEBP_QUALITY = 82
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def optimize_and_save_product_image(uploaded_file) -> str:
    """Validate an uploaded image (<=5MB, JPG/PNG/WebP), strip EXIF, resize to <=1200px, save as WebP.

    Uses Django's default_storage so uploads go to local MEDIA_ROOT in dev
    and Cloudflare R2 when R2 credentials are configured in production.
    Returns the public image URL (e.g. '/media/products/<uuid>.webp' or R2 URL).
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

            output = io.BytesIO()
            img.save(output, format="WEBP", quality=WEBP_QUALITY, method=6)
    except UnidentifiedImageError as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc

    filename = f"products/{uuid.uuid4().hex}.webp"
    saved_name = default_storage.save(filename, ContentFile(output.getvalue()))
    return default_storage.url(saved_name)
