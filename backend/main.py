import os
import uuid

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

load_dotenv()

SUPABASE_URL    = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY    = os.getenv("SUPABASE_KEY", "")
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "images")
SERVER_BASE     = os.getenv("SERVER_BASE", "http://localhost:8000")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("Set SUPABASE_URL and SUPABASE_KEY in backend/.env")

HEADERS = {
    "apikey":        SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
}
STORAGE_UPLOAD = f"{SUPABASE_URL}/storage/v1/object"
POSTGREST      = f"{SUPABASE_URL}/rest/v1"
TIMEOUT        = httpx.Timeout(connect=30.0, read=120.0, write=120.0, pool=30.0)

ALLOWED_TYPES  = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES      = 5 * 1024 * 1024   # 5 MB  (WhatsApp OG image limit)

app = FastAPI(title="Smart Redirect — Open Graph Share")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Health ─────────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"status": "running", "server": SERVER_BASE}


# ── Upload: store image + URL, return shareable link ──────────────────────────
@app.post("/upload")
async def upload(file: UploadFile = File(...), redirect_url: str = Form(...)):

    # Validate
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Only JPG, PNG, WebP allowed.")
    redirect_url = redirect_url.strip()
    if not redirect_url.startswith(("http://", "https://")):
        raise HTTPException(400, "redirect_url must start with http:// or https://")

    contents = await file.read()
    if len(contents) > MAX_BYTES:
        raise HTTPException(400, "File must be under 5 MB (WhatsApp OG limit).")

    # Unique ID + path
    record_id    = str(uuid.uuid4())
    ext          = (file.filename or "img.jpg").rsplit(".", 1)[-1].lower()
    ext          = ext if ext in ("jpg", "jpeg", "png", "webp") else "jpg"
    storage_path = f"{record_id}.{ext}"

    # ── 1. Upload image to Supabase Storage ────────────────────────────
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as c:
            r = await c.post(
                f"{STORAGE_UPLOAD}/{SUPABASE_BUCKET}/{storage_path}",
                content=contents,
                headers={
                    **HEADERS,
                    "Content-Type": file.content_type,
                    "x-upsert": "true",
                },
            )
    except httpx.TimeoutException:
        raise HTTPException(500, "Storage upload timed out. Is Supabase active?")
    except httpx.RequestError as e:
        raise HTTPException(500, f"Network error uploading to storage: {e}")

    if r.status_code not in (200, 201):
        msg = r.text
        if "Bucket not found" in msg:
            raise HTTPException(500, "Bucket 'images' not found — run supabase_setup.sql first.")
        raise HTTPException(500, f"Storage error {r.status_code}: {msg}")

    # Public URL of the image (used in og:image)
    image_url = (
        f"{SUPABASE_URL}/storage/v1/object/public/{SUPABASE_BUCKET}/{storage_path}"
    )

    # ── 2. Save mapping to Supabase DB ─────────────────────────────────
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as c:
            dr = await c.post(
                f"{POSTGREST}/image_links",
                json={"id": record_id, "image_url": image_url, "redirect_url": redirect_url},
                headers={
                    **HEADERS,
                    "Content-Type": "application/json",
                    "Prefer": "return=representation",
                },
            )
    except httpx.RequestError as e:
        raise HTTPException(500, f"DB insert error: {e}")

    if dr.status_code not in (200, 201):
        raise HTTPException(500, f"DB error {dr.status_code}: {dr.text}")

    share_link = f"{SERVER_BASE}/s/{record_id}"
    return {
        "id":           record_id,
        "image_url":    image_url,
        "redirect_url": redirect_url,
        "share_link":   share_link,
    }


# ── Smart Share Page: OG preview + meta-refresh redirect ──────────────────────
@app.get("/s/{record_id}", response_class=HTMLResponse)
async def smart_share(record_id: str):
    """
    Social bots (WhatsApp, Telegram, Facebook, Twitter) crawl this page
    and read the og:image tag → they display the uploaded image as preview.

    When a real user opens the link, <meta http-equiv="refresh"> fires
    immediately and redirects their browser to the stored redirect_url.

    NOTE: Social bots do NOT execute JavaScript and do NOT follow meta-refresh.
    They only read Open Graph tags. This is the correct approach.
    """
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as c:
            r = await c.get(
                f"{POSTGREST}/image_links",
                params={"id": f"eq.{record_id}", "select": "image_url,redirect_url"},
                headers={**HEADERS, "Accept": "application/json"},
            )
    except httpx.RequestError as e:
        raise HTTPException(500, str(e))

    if r.status_code != 200 or not r.json():
        return HTMLResponse("<h2>Link not found.</h2>", status_code=404)

    row          = r.json()[0]
    image_url    = row["image_url"]
    redirect_url = row["redirect_url"]

    def esc(s):
        return (s.replace("&", "&amp;")
                 .replace('"', "&quot;")
                 .replace("<", "&lt;")
                 .replace(">", "&gt;"))

    page_url = f"{SERVER_BASE}/s/{record_id}"

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>

  <!-- ✅ Open Graph — WhatsApp / Telegram / Facebook / Twitter read these -->
  <meta property="og:type"         content="website"/>
  <meta property="og:url"          content="{esc(page_url)}"/>
  <meta property="og:title"        content="Click to visit"/>
  <meta property="og:description"  content="{esc(redirect_url)}"/>
  <meta property="og:image"        content="{esc(image_url)}"/>
  <meta property="og:image:width"  content="1200"/>
  <meta property="og:image:height" content="630"/>
  <meta property="og:image:alt"    content="Click to visit {esc(redirect_url)}"/>

  <!-- Twitter Card -->
  <meta name="twitter:card"        content="summary_large_image"/>
  <meta name="twitter:image"       content="{esc(image_url)}"/>
  <meta name="twitter:title"       content="Click to visit"/>

  <!-- ✅ meta refresh: browsers follow this, social bots do NOT — perfect -->
  <meta http-equiv="refresh" content="0; url={esc(redirect_url)}"/>

  <title>Redirecting…</title>
  <style>
    *{{margin:0;padding:0;box-sizing:border-box}}
    html,body{{
      min-height:100vh;background:#0a0a0f;
      display:flex;align-items:center;justify-content:center;
      font-family:system-ui,-apple-system,sans-serif;
      color:#f8fafc;padding:24px;text-align:center;
      flex-direction:column;gap:20px;
    }}
    img{{
      max-width:min(420px,90vw);border-radius:14px;
      box-shadow:0 8px 40px rgba(139,92,246,.5);
    }}
    .spinner{{
      width:36px;height:36px;
      border:3px solid rgba(139,92,246,.25);
      border-top-color:#8b5cf6;
      border-radius:50%;animation:spin .7s linear infinite;
    }}
    @keyframes spin{{to{{transform:rotate(360deg)}}}}
    p{{color:#94a3b8;font-size:14px}}
    a{{color:#a78bfa}}
  </style>
</head>
<body>
  <img src="{esc(image_url)}" alt="Preview"/>
  <div class="spinner"></div>
  <p>Redirecting to <a href="{esc(redirect_url)}">{esc(redirect_url)}</a>&hellip;</p>
  <p><small>Not redirecting? <a href="{esc(redirect_url)}">Click here</a></small></p>
</body>
</html>"""

    return HTMLResponse(content=html, status_code=200)
