import { useState, useCallback, useRef } from 'react'
import DicomDropzone from './components/DicomDropzone'
import DicomCanvas from './components/DicomCanvas'
import MetadataPanel from './components/MetadataPanel'
import WindowingPanel from './components/WindowingPanel'
import FrameNavigator from './components/FrameNavigator'
import AIDiagnosticPanel from './components/AIDiagnosticPanel'
import { parseDicomFile } from './utils/parseDicom'

const MOBILE_TABS = [
  { id: 'files',     icon: '📁', label: 'Files' },
  { id: 'windowing', icon: '🎚', label: 'Window' },
  { id: 'ai',        icon: '✦',  label: 'IA' },
  { id: 'metadata',  icon: '🏷',  label: 'Tags' },
]

const DESKTOP_TABS = ['windowing', 'ai', 'metadata']

export default function App() {
  const [files, setFiles] = useState([])
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [frameIndex, setFrameIndex] = useState(0)
  const [windowCenter, setWindowCenter] = useState(null)
  const [windowWidth, setWindowWidth] = useState(null)
  const [activeTab, setActiveTab] = useState('windowing')
  const [mobileTab, setMobileTab] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const canvasRef = useRef(null)

  const currentFile = selectedIndex !== null ? files[selectedIndex] : null
  const dicomData = currentFile?.parsedData || null

  const applyFile = useCallback((data, idx) => {
    setSelectedIndex(idx)
    setFrameIndex(0)
    setWindowCenter(data.windowCenter ?? null)
    setWindowWidth(data.windowWidth ?? null)
    setMobileTab(null)
  }, [])

  const handleFilesAdded = useCallback(async (newFiles) => {
    setLoading(true)
    setError(null)
    const parsed = []
    for (const file of newFiles) {
      try {
        const buffer = await file.arrayBuffer()
        const data = parseDicomFile(buffer)
        parsed.push({ name: file.name, parsedData: data })
      } catch (err) {
        parsed.push({ name: file.name, parsedData: null, error: err.message })
      }
    }
    setFiles((prev) => {
      const next = [...prev, ...parsed]
      const firstOk = next.findIndex((f, i) => i >= prev.length && f.parsedData)
      if (firstOk !== -1) applyFile(next[firstOk].parsedData, firstOk)
      return next
    })
    setLoading(false)
  }, [applyFile])

  const handleLoadSample = useCallback(async (sample) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/samples/${sample.file}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buffer = await res.arrayBuffer()
      const data = parseDicomFile(buffer)
      const entry = { name: sample.name, parsedData: data }
      setFiles((prev) => {
        const existing = prev.findIndex((f) => f.name === sample.name)
        let next, idx
        if (existing !== -1) {
          next = [...prev]; next[existing] = entry; idx = existing
        } else {
          next = [...prev, entry]; idx = next.length - 1
        }
        applyFile(data, idx)
        return next
      })
    } catch (err) {
      setError(`Échec du chargement : ${err.message}`)
    }
    setLoading(false)
  }, [applyFile])

  const handleSelectFile = useCallback((idx) => {
    const data = files[idx]?.parsedData
    if (data) applyFile(data, idx)
    else { setSelectedIndex(idx); setMobileTab(null) }
  }, [files, applyFile])

  const handleWindowChange = useCallback((wc, ww) => {
    setWindowCenter(wc); setWindowWidth(ww)
  }, [])

  // ── Panel renderers ──
  const wc = windowCenter ?? dicomData?.windowCenter ?? 128
  const ww = windowWidth ?? dicomData?.windowWidth ?? 256

  const renderWindowing = () =>
    dicomData ? (
      <WindowingPanel
        windowCenter={wc} windowWidth={ww}
        onWindowChange={handleWindowChange}
        dicomData={dicomData}
        initialWindowCenter={dicomData.windowCenter}
        initialWindowWidth={dicomData.windowWidth}
      />
    ) : (
      <EmptyPanel text="Aucune image chargée" />
    )

  const renderAI = () => (
    <AIDiagnosticPanel dicomData={dicomData} canvasRef={canvasRef} />
  )

  const renderMetadata = () => <MetadataPanel tags={dicomData?.tags} />

  const renderFiles = () => (
    <div className="p-3 h-full">
      <DicomDropzone
        files={files} selectedIndex={selectedIndex}
        onFilesAdded={handleFilesAdded}
        onSelectFile={handleSelectFile}
        onLoadSample={handleLoadSample}
      />
    </div>
  )

  const renderCanvas = () => (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 min-h-0">
        {currentFile?.error && !currentFile?.parsedData ? (
          <div className="flex items-center justify-center h-full bg-black text-red-400">
            <div className="text-center px-4">
              <div className="text-4xl mb-3">⚠</div>
              <p className="font-medium text-sm">Impossible de lire ce fichier DICOM</p>
              <p className="text-xs text-red-300 mt-1">{currentFile.error}</p>
            </div>
          </div>
        ) : (
          <DicomCanvas ref={canvasRef} dicomData={dicomData}
            frameIndex={frameIndex} windowCenter={wc} windowWidth={ww}
          />
        )}
      </div>
      {dicomData?.numberOfFrames > 1 && (
        <FrameNavigator frameIndex={frameIndex}
          numberOfFrames={dicomData.numberOfFrames}
          onFrameChange={setFrameIndex}
        />
      )}
    </div>
  )

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100 overflow-hidden">

      {/* Header */}
      <header className="flex items-center justify-between px-3 py-2 bg-gray-800 border-b border-gray-700 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base font-bold text-blue-400 shrink-0">DICOM Viewer</span>
          {dicomData && (
            <span className="text-xs text-gray-400 bg-gray-700 px-1.5 py-0.5 rounded truncate hidden sm:block">
              {dicomData.columns}×{dicomData.rows} · {dicomData.bitsAllocated}bit · {dicomData.photometricInterpretation}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {loading && <span className="text-xs text-blue-400 animate-pulse">Chargement…</span>}
          {error && <span className="text-xs text-red-400 max-w-36 truncate" title={error}>{error}</span>}
          {dicomData && (
            <span className="text-xs text-gray-500 sm:hidden">{dicomData.columns}×{dicomData.rows}</span>
          )}
        </div>
      </header>

      {/* ── Desktop (≥1024px): 3-column layout ── */}
      <div className="hidden lg:flex flex-1 min-h-0">
        <aside className="w-52 shrink-0 border-r border-gray-700 flex flex-col p-3 min-h-0 overflow-y-auto" style={{ background: '#0f172a' }}>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 shrink-0">Fichiers</h2>
          <DicomDropzone
            files={files} selectedIndex={selectedIndex}
            onFilesAdded={handleFilesAdded}
            onSelectFile={handleSelectFile}
            onLoadSample={handleLoadSample}
          />
        </aside>

        <main className="flex-1 flex flex-col min-w-0 min-h-0">{renderCanvas()}</main>

        <aside className="w-80 shrink-0 border-l border-gray-700 flex flex-col min-h-0 bg-gray-900">
          {/* Tab bar */}
          <div className="flex border-b border-gray-700 shrink-0">
            {DESKTOP_TABS.map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
                  activeTab === tab
                    ? 'text-blue-400 border-b-2 border-blue-400 bg-gray-800'
                    : 'text-gray-500 hover:text-gray-200'
                }`}
              >
                {tab === 'ai' ? '✦ IA' : tab === 'windowing' ? 'Fenêtrage' : 'Métadonnées'}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            {activeTab === 'windowing' && renderWindowing()}
            {activeTab === 'ai' && renderAI()}
            {activeTab === 'metadata' && renderMetadata()}
          </div>
        </aside>
      </div>

      {/* ── Mobile (<1024px) ── */}
      <div className="flex lg:hidden flex-col flex-1 min-h-0">
        {mobileTab === null ? (
          <div className="flex-1 min-h-0 flex flex-col">{renderCanvas()}</div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col bg-gray-900">
            <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-gray-700 bg-gray-800">
              <button onClick={() => setMobileTab(null)}
                className="flex items-center gap-1 text-sm text-blue-400 font-medium">
                ← Image
              </button>
              <span className="text-gray-700">|</span>
              <span className="text-sm text-gray-300 font-medium">
                {MOBILE_TABS.find((t) => t.id === mobileTab)?.label}
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {mobileTab === 'files' && renderFiles()}
              {mobileTab === 'windowing' && renderWindowing()}
              {mobileTab === 'ai' && renderAI()}
              {mobileTab === 'metadata' && renderMetadata()}
            </div>
          </div>
        )}

        {/* Bottom nav */}
        <nav className="shrink-0 flex border-t border-gray-700 bg-gray-800 safe-area-bottom">
          <button onClick={() => setMobileTab(null)}
            className={`flex-1 flex flex-col items-center py-2 gap-0.5 text-xs transition-colors ${mobileTab === null ? 'text-blue-400' : 'text-gray-500'}`}>
            <span className="text-lg">🖼</span>
            <span>Image</span>
          </button>
          {MOBILE_TABS.map((tab) => (
            <button key={tab.id} onClick={() => setMobileTab(tab.id)}
              className={`flex-1 flex flex-col items-center py-2 gap-0.5 text-xs transition-colors ${mobileTab === tab.id ? 'text-blue-400' : 'text-gray-500'}`}>
              <span className="text-lg">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

function EmptyPanel({ text }) {
  return (
    <div className="flex items-center justify-center h-full text-gray-600 text-sm">{text}</div>
  )
}
