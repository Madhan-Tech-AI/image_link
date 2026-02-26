import React, { useState } from 'react'
import { CheckCircle, Copy, Check, RotateCcw, Share2, ExternalLink } from 'lucide-react'
import DownloadButton from './DownloadButton'

export default function ResultPreview({ result, onReset }) {
    const { share_link, image_url, redirect_url, dataUrl, previewUrl } = result
    const [copiedShare, setCopiedShare] = useState(false)

    const copyShare = () => {
        navigator.clipboard.writeText(share_link).then(() => {
            setCopiedShare(true)
            setTimeout(() => setCopiedShare(false), 2500)
        })
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(share_link)}`

    return (
        <div className="card animate-fadeUp" style={{ maxWidth: 640 }}>
            <div className="card-inner">

                {/* ── Success ─────────────────────────────────────────────────── */}
                <span className="success-badge" style={{ display: 'inline-flex', marginBottom: 20 }}>
                    <CheckCircle size={13} />
                    Smart share link generated!
                </span>

                {/* ── Image preview ──────────────────────────────────────────── */}
                <div className="result-image-wrap">
                    <img
                        src={previewUrl || image_url || dataUrl}
                        alt="Uploaded image"
                        className="result-image"
                    />
                </div>

                {/* ── Shareable Link — hero section ─────────────────────────── */}
                <div style={{
                    background: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(236,72,153,0.08))',
                    border: '1px solid rgba(139,92,246,0.3)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '20px',
                    marginBottom: 20,
                }}>
                    <p style={{
                        fontSize: 12, fontWeight: 700, textTransform: 'uppercase',
                        letterSpacing: '0.07em', color: 'var(--accent-purple)', marginBottom: 12,
                    }}>
                        <Share2 size={12} style={{ display: 'inline', marginRight: 6 }} />
                        Your Shareable Link — paste on WhatsApp, Telegram, Instagram
                    </p>

                    {/* Link box */}
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(139,92,246,0.4)',
                        borderRadius: 'var(--radius-md)', padding: '12px 14px', marginBottom: 14,
                    }}>
                        <span style={{
                            flex: 1, fontFamily: 'monospace', fontSize: 13,
                            color: '#c4b5fd', overflow: 'hidden', textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }} title={share_link}>{share_link}</span>

                        <button
                            className={`btn btn-copy${copiedShare ? ' copied' : ''}`}
                            onClick={copyShare}
                            style={{ flexShrink: 0 }}
                        >
                            {copiedShare
                                ? <><Check size={13} /> Copied</>
                                : <><Copy size={13} /> Copy</>}
                        </button>
                    </div>

                    {/* Quick share buttons */}
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                flex: 1, display: 'inline-flex', alignItems: 'center',
                                justifyContent: 'center', gap: 7,
                                background: '#25d366', color: '#fff', borderRadius: 'var(--radius-md)',
                                padding: '10px 14px', fontSize: 13, fontWeight: 600,
                                textDecoration: 'none', transition: 'opacity 0.2s',
                            }}
                            onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                            onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                        >
                            <span>📱</span> Share on WhatsApp
                        </a>

                        <a
                            href={share_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'inline-flex', alignItems: 'center',
                                justifyContent: 'center', gap: 7,
                                background: 'rgba(255,255,255,0.07)', color: 'var(--text-secondary)',
                                border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
                                padding: '10px 14px', fontSize: 13, fontWeight: 600,
                                textDecoration: 'none',
                            }}
                        >
                            <ExternalLink size={14} /> Test Link
                        </a>
                    </div>

                    {/* How it works blurb */}
                    <p style={{
                        marginTop: 14, fontSize: 11.5, color: 'var(--text-muted)',
                        lineHeight: 1.6,
                    }}>
                        📲 When you paste this link on <strong style={{ color: 'var(--text-secondary)' }}>WhatsApp / Telegram / Facebook</strong>,
                        the app fetches this page and reads the <code>og:image</code> tag
                        — showing your uploaded image as a preview.
                        When the receiver <strong style={{ color: 'var(--text-secondary)' }}>taps the preview</strong>
                        → they are instantly redirected to{' '}
                        <strong style={{ color: 'var(--accent-purple)' }}>{redirect_url}</strong>.
                    </p>
                </div>

                {/* ── Redirect target ─────────────────────────────────────────── */}
                <p className="result-section-title">Redirects To</p>
                <div className="link-box" style={{ marginBottom: 24 }}>
                    <span className="link-text" title={redirect_url}>{redirect_url}</span>
                </div>

                <div className="divider" />

                {/* ── Downloads (secondary) ───────────────────────────────────── */}
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                    Or download the image as a file:
                </p>
                <DownloadButton
                    dataUrl={dataUrl}
                    redirectUrl={redirect_url}
                    imageName="clickable-image"
                />

                <button
                    className="btn btn-restart"
                    onClick={onReset}
                    style={{ marginTop: 14, width: '100%' }}
                >
                    <RotateCcw size={15} />
                    Generate Another
                </button>

            </div>
        </div>
    )
}
