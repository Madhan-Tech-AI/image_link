import React, { useState } from 'react'
import UploadForm from './components/UploadForm'
import ResultPreview from './components/ResultPreview'
import './index.css'

export default function App() {
  const [result, setResult] = useState(null)

  const handleReset = () => setResult(null)

  return (
    <>
      {/* Animated background orbs */}
      <div className="bg-orbs">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="app-container">
        {/* Header */}
        <header className="app-header">
          <div className="logo-badge">
            <span className="logo-dot" />
            Smart Image Generator
          </div>
          <h1 className="app-title">Turn Images Into<br />Clickable Links</h1>
          <p className="app-subtitle">
            Upload an image, enter a URL, and get a downloadable clickable image — no code needed.
          </p>
        </header>

        {/* Steps */}
        <div className="steps-bar animate-fadeUp delay-1">
          <div className={`step-item ${result ? 'done' : 'active'}`}>
            <span className="step-num">{result ? '✓' : '1'}</span>
            Upload
          </div>
          <div className={`step-connector ${result ? 'done' : ''}`} />
          <div className={`step-item ${result ? 'done' : ''}`}>
            <span className="step-num">{result ? '✓' : '2'}</span>
            Generate Link
          </div>
          <div className={`step-connector ${result ? 'done' : ''}`} />
          <div className={`step-item ${result ? 'active' : ''}`}>
            <span className="step-num">3</span>
            Share
          </div>
        </div>

        {/* Main panel */}
        {!result ? (
          <UploadForm onSuccess={setResult} />
        ) : (
          <ResultPreview result={result} onReset={handleReset} />
        )}

        {/* Footer */}
        <footer style={{ marginTop: 48, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
          Images are stored securely · Links never expire
        </footer>
      </div>
    </>
  )
}
