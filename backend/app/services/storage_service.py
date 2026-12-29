import hashlib
from pathlib import Path
import time
from urllib.parse import urlparse
import uuid

from fastapi import HTTPException, UploadFile, status
import httpx

from app.config import get_settings

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
ALLOWED_MEDIA_EXTS = {".mp4", ".webm", ".mov", ".m4v", ".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXTS = {".mp4", ".webm", ".mov", ".m4v"}
MAX_UPLOAD_BYTES = 50 * 1024 * 1024

CONTENT_TYPE_BY_EXT = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".m4v": "video/x-m4v",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}

_s3_client_cache = None


def _get_s3_client():
    global _s3_client_cache
    if _s3_client_cache is not None:
        return _s3_client_cache
    import boto3

    settings = get_settings()
    client_kwargs = {"region_name": settings.s3_region}
    if settings.s3_endpoint_url:
        client_kwargs["endpoint_url"] = settings.s3_endpoint_url
    if settings.aws_access_key_id and settings.aws_secret_access_key:
        client_kwargs["aws_access_key_id"] = settings.aws_access_key_id
        client_kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
    _s3_client_cache = boto3.client("s3", **client_kwargs)
    return _s3_client_cache


def _extract_s3_key(storage_uri: str, bucket: str) -> str:
    parsed = urlparse(storage_uri)
    host = parsed.netloc.lower()
    path = parsed.path.lstrip("/")
    if host.startswith(f"{bucket.lower()}.s3"):
        return path
    if path.startswith(f"{bucket}/"):
        return path[len(bucket) + 1 :]
    return ""


def resolve_accessible_media_url(storage_uri: str) -> str:
    """Return a browser-playable URL, signing private S3 object URLs on demand."""
    uri = (storage_uri or "").strip()
    if not uri or uri.startswith("/") or "X-Amz-Signature=" in uri:
        return uri

    settings = get_settings()
    if settings.storage_backend != "s3" or not settings.s3_bucket or settings.media_cdn_url:
        return uri

    object_key = _extract_s3_key(uri, settings.s3_bucket)
    if not object_key:
        return uri

    try:
        s3 = _get_s3_client()
        return s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.s3_bucket, "Key": object_key},
            ExpiresIn=3600,
        )
    except Exception:
        return uri


def delete_stored_media(storage_uri: str) -> None:
    """Best-effort cleanup of uploaded local or S3 media when an owner deletes a reel."""
    uri = (storage_uri or "").strip()
    if not uri:
        return

    if uri.startswith("/media/"):
        try:
            target = (UPLOAD_DIR / Path(uri).name).resolve()
            if target.parent == UPLOAD_DIR.resolve():
                target.unlink(missing_ok=True)
        except Exception:
            pass
        return

    settings = get_settings()
    if settings.storage_backend == "s3" and settings.s3_bucket:
        object_key = _extract_s3_key(uri.split("?")[0], settings.s3_bucket)
        if object_key:
            try:
                _get_s3_client().delete_object(Bucket=settings.s3_bucket, Key=object_key)
            except Exception:
                pass


def _validate_magic_bytes(ext: str, data: bytes) -> bool:
    if len(data) < 12:
        return False
    if ext in {".jpg", ".jpeg"}:
        return data.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == ".webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    if ext == ".webm":
        return data.startswith(b"\x1a\x45\xdf\xa3")
    if ext in {".mp4", ".mov", ".m4v"}:
        return b"ftyp" in data[:32] or b"moov" in data[:64]
    return False


async def store_uploaded_media(file: UploadFile, user_id: str) -> str:
    settings = get_settings()
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_MEDIA_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported media format. Upload MP4, WebM, MOV, JPG, PNG, or WebP.",
        )

    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds 50 MB limit.",
        )

    if not _validate_magic_bytes(ext, data):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File signature does not match declared media format.",
        )

    content_type = CONTENT_TYPE_BY_EXT.get(ext, "application/octet-stream")
    object_key = f"reels/{user_id[:8]}/{uuid.uuid4().hex}{ext}"

    # 1. Cloudinary
    if (
        settings.storage_backend == "cloudinary"
        and settings.cloudinary_cloud_name
        and settings.cloudinary_api_key
        and settings.cloudinary_api_secret
    ):
        resource_type = "video" if ext in VIDEO_EXTS else "image"
        timestamp = str(int(time.time()))
        folder = "curio_reels"
        to_sign = f"folder={folder}&timestamp={timestamp}{settings.cloudinary_api_secret}"
        signature = hashlib.sha1(to_sign.encode("utf-8")).hexdigest()
        upload_url = f"https://api.cloudinary.com/v1_1/{settings.cloudinary_cloud_name}/{resource_type}/upload"

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                upload_url,
                data={
                    "api_key": settings.cloudinary_api_key,
                    "timestamp": timestamp,
                    "folder": folder,
                    "signature": signature,
                },
                files={"file": (f"{uuid.uuid4().hex}{ext}", data, content_type)},
            )
            if resp.status_code >= 400:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Media upload to Cloudinary failed.",
                )
            return resp.json()["secure_url"]

    # 2. S3-compatible storage (AWS S3 / Supabase / Cloudflare R2)
    if settings.storage_backend == "s3" and settings.s3_bucket:
        s3 = _get_s3_client()
        s3.put_object(
            Bucket=settings.s3_bucket,
            Key=object_key,
            Body=data,
            ContentType=content_type,
            CacheControl="public, max-age=31536000, immutable",
        )
        if settings.media_cdn_url:
            return f"{settings.media_cdn_url.rstrip('/')}/{object_key}"
        if settings.s3_endpoint_url:
            return f"{settings.s3_endpoint_url.rstrip('/')}/{settings.s3_bucket}/{object_key}"
        return f"https://{settings.s3_bucket}.s3.{settings.s3_region}.amazonaws.com/{object_key}"

    # 3. Local disk fallback
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    flat_name = f"{user_id[:8]}_{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / flat_name).write_bytes(data)
    return f"/media/{flat_name}"
