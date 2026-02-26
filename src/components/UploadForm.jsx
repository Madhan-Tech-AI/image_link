import React, { useState, useRef, useCallback } from 'react'
import axios from 'axios'
import { Upload, Link, Zap, AlertCircle } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 5   // WhatsApp OG image limit

function isValidUrl(url) {
    try {
        const u = new URL(url)
        return u.protocol === 'http:' || u.protocol === 'https:'
    } catch { return false }
}

function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Failed to read file'))
        reader.readAsDataURL(file)
    })
}

export default function UploadForm({ onSuccess }) {
    const [file, setFile] = useState(null)
    const [preview, setPreview] = useState(null)
    const [url, setUrl] = useState('')
    const [loading, setLoading] = useState(false)
    const [status, setStatus] = useState('')
    const [error, setError] = useState('')
    const [dragOver, setDragOver] = useState(false)
    const inputRef = useRef()

    const handleFile = useCallback((f) => {
        setError('')
        if (!f) return
        if (!ALLOWED_TYPES.includes(f.type)) {
            setError('Only JPG, PNG, WebP files are allowed.')
            return
        }
        if (f.size > MAX_MB * 1024 * 1024) {
            setError(`File must be under ${MAX_MB} MB (WhatsApp preview limit).`)
            return
        }
        setFile(f)
        setPreview(URL.createObjectURL(f))
    }, [])

    const onDrop = useCallback((e) => {
        e.preventDefault()
        setDragOver(false)
        handleFile(e.dataTransfer.files?.[0])
    }, [handleFile])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!file) { setError('Please select an image.'); return }
        if (!url.trim()) { setError('Please enter a redirect URL.'); return }
        if (!isValidUrl(url.trim())) {
            setError('Please enter a valid URL starting with http:// or https://')
            return
        }

        setLoading(true)
        setStatus('Uploading image…')

        try {
            const formData = new FormData()
            formData.append('file', file)
            formData.append('redirect_url', url.trim())

            const { data } = await axios.post(`${API_URL}/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 60000,
            })

            // Read local base64 just for instant preview in ResultPreview
            const dataUrl = await readAsDataURL(file)

            onSuccess({
                share_link: data.share_link,
                image_url: data.image_url,
                redirect_url: data.redirect_url,
                dataUrl,
                previewUrl: preview,
            })

        } catch (err) {
            const detail = err?.response?.data?.detail
            if (detail) {
                setError(typeof detail === 'string' ? detail : JSON.stringify(detail))
            } else if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
                setError('Request timed out. Make sure the backend (uvicorn) is running.')
            } else {
                setError(`Server error: ${err.message}. Is the backend running on port 8000?`)
            }
        } finally {
            setLoading(false)
            setStatus('')
        }
    }

    return (
        <div className="card animate-fadeUp delay-2">
            <div className="card-inner">
                <form onSubmit={handleSubmit}>

                    {/* Drop zone */}
                    <div
                        className={`drop-zone${dragOver ? ' drag-over' : ''}`}
                        onDrop={onDrop}
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                        onDragLeave={() => setDragOver(false)}
                        onClick={() => !file && inputRef.current?.click()}
                    >
                        <input
                            ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp"
                            style={{ display: 'none' }}
                            onChange={(e) => handleFile(e.target.files?.[0])}
                        />
                        {preview ? (
                            <>
                                <img src={preview} alt="Preview" className="preview-thumb" />
                                <p className="preview-change"
                                    onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}>
                                    Click to change image
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="drop-icon">
                                    <Upload size={22} color="var(--accent-purple)" />
                                </div>
                                <p className="drop-zone-label">Drop your image here</p>
                                <p className="drop-zone-hint">
                                    JPG, PNG, WebP · max {MAX_MB} MB (WhatsApp preview limit)
                                </p>
                            </>
                        )}
                    </div>

                    {/* URL input */}
                    <div className="form-group">
                        <label className="form-label" htmlFor="redirect-url">
                            <Link size={12} style={{ display: 'inline', marginRight: 4 }} />
                            Redirect URL — where to send visitors
                        </label>
                        <input
                            id="redirect-url" type="url" className="form-input"
                            placeholder="https://your-website.com"
                            value={url} onChange={(e) => setUrl(e.target.value)}
                            autoComplete="url"
                        />
                    </div>

                    {error && (
                        <div className="error-box">
                            <AlertCircle size={15} />
                            {error}
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary" disabled={loading} id="generate-btn">
                        {loading
                            ? <><span className="spinner" />{status || 'Generating…'}</>
                            : <><Zap size={17} />Generate Share Link</>}
                    </button>

                </form>
            </div>
        </div>
    )
}
