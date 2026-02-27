import { useState, useRef } from 'react'
import { parseWorkbook } from '../utils/parseWorkbook'
import styles from './UploadPage.module.css'

export default function UploadPage({ onParsed, onSkip }) {
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState('idle') // idle | parsing | error | success
  const [errorMsg, setErrorMsg] = useState('')
  const [fileName, setFileName] = useState('')
  const inputRef = useRef()

  const handleFile = async (file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setStatus('error')
      setErrorMsg('Please upload an Excel (.xlsx / .xls) or CSV file.')
      return
    }
    setFileName(file.name)
    setStatus('parsing')
    setErrorMsg('')
    try {
      const { company, depts } = await parseWorkbook(file)
      if (!depts.length) {
        setStatus('error')
        setErrorMsg("Couldn't find department sheets. Make sure your file has sheets named GTM, G&A, and Product & Engineering.")
        return
      }
      setStatus('success')
      setTimeout(() => onParsed(company, depts), 600)
    } catch (err) {
      setStatus('error')
      setErrorMsg('Something went wrong parsing the file. Try again or skip to enter data manually.')
      console.error(err)
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const onInputChange = (e) => handleFile(e.target.files[0])

  return (
    <div className={styles.page}>
      <div className={styles.container}>

        <div className={styles.header}>
          <div className={styles.eyebrow}>ActivTrak Leadership View</div>
          <h1 className={styles.title}>Import Your Data</h1>
          <p className={styles.subtitle}>Upload your ActivTrak analysis spreadsheet and we'll pre-fill the report automatically</p>
        </div>

        {/* Steps */}
        <div className={styles.steps}>
          <div className={`${styles.stepDot} ${styles.active}`}>1</div>
          <div className={styles.stepLine}></div>
          <div className={styles.stepDot}>2</div>
          <div className={styles.stepLine}></div>
          <div className={styles.stepDot}>3</div>
        </div>

        {/* Upload Zone */}
        <div
          className={`${styles.dropZone} ${dragging ? styles.dragging : ''} ${status === 'error' ? styles.hasError : ''} ${status === 'success' ? styles.hasSuccess : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => status !== 'parsing' && inputRef.current.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: 'none' }}
            onChange={onInputChange}
          />

          {status === 'idle' && (
            <>
              <div className={styles.uploadIcon}>
                <ExcelIcon />
              </div>
              <div className={styles.dropTitle}>Drop your spreadsheet here</div>
              <div className={styles.dropSub}>or click to browse · .xlsx, .xls, .csv</div>
            </>
          )}

          {status === 'parsing' && (
            <>
              <div className={styles.spinnerWrap}><Spinner /></div>
              <div className={styles.dropTitle}>Parsing <span className={styles.fileName}>{fileName}</span></div>
              <div className={styles.dropSub}>Reading departments, burnout flags, habitual data...</div>
            </>
          )}

          {status === 'success' && (
            <>
              <div className={styles.successIcon}>✓</div>
              <div className={styles.dropTitle}>Data imported successfully</div>
              <div className={styles.dropSub}>Redirecting to review...</div>
            </>
          )}

          {status === 'error' && (
            <>
              <div className={styles.errorIcon}>!</div>
              <div className={styles.dropTitle}>Could not parse file</div>
              <div className={styles.dropSub}>{errorMsg}</div>
              <div className={styles.retryHint}>Click to try a different file</div>
            </>
          )}
        </div>

        {/* What gets detected */}
        <div className={styles.detectionGrid}>
          <DetectionItem icon="📊" label="Low Productivity Count" desc="Employees below your target hrs/day threshold" />
          <DetectionItem icon="🔴" label="Burnout Risk Names" desc="Users flagged 10+ hour days in the latest month" />
          <DetectionItem icon="🔁" label="Habitual Flags" desc="Users appearing on the list 3 months in a row" />
          <DetectionItem icon="💡" label="Optimization Opportunity" desc="Auto-calculated FTEs and dollar value per dept" />
        </div>

        <div className={styles.skipRow}>
          <button className={styles.skipBtn} onClick={onSkip}>
            Skip — enter data manually →
          </button>
        </div>

      </div>
    </div>
  )
}

function DetectionItem({ icon, label, desc }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: '10px',
      padding: '16px 18px',
      display: 'flex',
      gap: '12px',
      alignItems: 'flex-start',
    }}>
      <span style={{ fontSize: '20px', lineHeight: 1 }}>{icon}</span>
      <div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 600, color: '#fff', marginBottom: '3px' }}>{label}</div>
        <div style={{ fontSize: '11px', color: '#6e8aa0', lineHeight: 1.5 }}>{desc}</div>
      </div>
    </div>
  )
}

function ExcelIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#4caf7d' }}>
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="8" y1="13" x2="16" y2="13"/>
      <line x1="8" y1="17" x2="16" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  )
}

function Spinner() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#e74c3c" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.9s linear infinite' }}>
      <path d="M21 12a9 9 0 11-6.219-8.56"/>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </svg>
  )
}
