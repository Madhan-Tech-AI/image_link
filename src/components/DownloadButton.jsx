import React from 'react'
import { Download, FileImage } from 'lucide-react'

// ─── Helpers ─────────────────────────────────────────────────────────────────
function esc(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function triggerDownload(blobUrl, filename) {
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
}

/** Load a base64 dataUrl into an img element and get its natural dimensions */
function getImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = () => resolve({ w: 800, h: 600 }) // fallback
    img.src = dataUrl
  })
}

// ─── Download 1: Clickable SVG (image format that supports links) ─────────────
async function downloadSvg(dataUrl, redirectUrl, imageName) {
  const { w, h } = await getImageDimensions(dataUrl)
  const safeHref = esc(redirectUrl)

  // SVG wraps the full-resolution image in a clickable <a> element.
  // When opened in any browser → clicking the image follows the link.
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:xlink="http://www.w3.org/1999/xlink"
     viewBox="0 0 ${w} ${h}"
     width="${w}" height="${h}">
  <title>Click to visit ${safeHref}</title>
  <a href="${safeHref}" target="_blank">
    <image
      x="0" y="0"
      width="${w}" height="${h}"
      xlink:href="${dataUrl}"
      href="${dataUrl}"
      preserveAspectRatio="xMidYMid meet"
      style="cursor:pointer"
    />
  </a>
</svg>`

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  triggerDownload(URL.createObjectURL(blob), `${imageName}.svg`)
}

// ─── Download 2: Self-contained clickable HTML ────────────────────────────────
function downloadHtml(dataUrl, redirectUrl, imageName) {
  const safeUrl = esc(redirectUrl)

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Clickable Image</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{min-height:100vh;background:#0a0a0f;display:flex;flex-direction:column;
      align-items:center;justify-content:center;font-family:system-ui,sans-serif;padding:24px}
    body::before{content:'';position:fixed;inset:0;pointer-events:none;
      background:radial-gradient(ellipse at 20% 20%,rgba(139,92,246,.18),transparent 60%),
                 radial-gradient(ellipse at 80% 80%,rgba(236,72,153,.15),transparent 60%)}
    .wrap{position:relative;text-align:center;z-index:1}
    a.img-link{display:inline-block;border-radius:14px;overflow:hidden;
      box-shadow:0 8px 48px rgba(139,92,246,.4);cursor:pointer;text-decoration:none;
      transition:transform .25s ease,box-shadow .25s ease}
    a.img-link:hover{transform:translateY(-6px) scale(1.02);box-shadow:0 20px 60px rgba(139,92,246,.6)}
    a.img-link img{display:block;max-width:min(800px,90vw);max-height:72vh;object-fit:contain}
    .badge{display:inline-flex;align-items:center;gap:6px;margin-top:20px;padding:7px 18px;
      background:rgba(139,92,246,.14);border:1px solid rgba(139,92,246,.3);
      border-radius:999px;color:#a78bfa;font-size:13px}
    .url{margin-top:8px;font-size:12px;color:#475569;word-break:break-all}
  </style>
</head>
<body>
  <div class="wrap">
    <a class="img-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">
      <img src="${dataUrl}" alt="Click to visit the website"/>
    </a>
    <p class="badge">🔗 Click the image to open the link</p>
    <p class="url">${safeUrl}</p>
  </div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  triggerDownload(URL.createObjectURL(blob), `${imageName}.html`)
}

// ─── Download 3: Raw PNG (no link) ───────────────────────────────────────────
function downloadPng(dataUrl, imageName) {
  const img = new window.Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    canvas.getContext('2d').drawImage(img, 0, 0)
    canvas.toBlob(
      (blob) => triggerDownload(URL.createObjectURL(blob), `${imageName}.png`),
      'image/png'
    )
  }
  img.src = dataUrl
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function DownloadButton({ dataUrl, redirectUrl, imageName = 'clickable-image' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>

      {/* ① Clickable SVG — recommended */}
      <button
        className="btn btn-download"
        onClick={() => downloadSvg(dataUrl, redirectUrl, imageName)}
        id="download-svg-btn"
        style={{ width: '100%' }}
      >
        <FileImage size={17} />
        Download Clickable SVG
      </button>

      {/* ② Clickable HTML */}
      <button
        className="btn btn-copy"
        onClick={() => downloadHtml(dataUrl, redirectUrl, imageName)}
        id="download-html-btn"
        style={{ justifyContent: 'center', padding: '12px 16px', width: '100%' }}
      >
        <Download size={15} />
        Download Clickable HTML
      </button>

      {/* ③ Raw PNG */}
      <button
        className="btn btn-copy"
        onClick={() => downloadPng(dataUrl, imageName)}
        id="download-png-btn"
        style={{ justifyContent: 'center', padding: '12px 16px', width: '100%' }}
      >
        <FileImage size={15} />
        Download Image (PNG only — not clickable)
      </button>

      {/* Info note */}
      <div style={{
        marginTop: 4,
        padding: '10px 14px',
        background: 'rgba(59,130,246,0.08)',
        border: '1px solid rgba(59,130,246,0.2)',
        borderRadius: 8,
        fontSize: 12,
        color: 'var(--text-secondary)',
        lineHeight: 1.6,
      }}>
        <strong style={{ color: '#60a5fa' }}>💡 SVG = clickable image file.</strong>{' '}
        Open the <code>.svg</code> in any browser → click the image → it redirects.
        PNG/JPG formats cannot contain hyperlinks by design.
      </div>

    </div>
  )
}
