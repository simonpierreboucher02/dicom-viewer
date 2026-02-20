import { useState, useRef } from 'react'

const TAG_DICT_RELEVANT = {
  'x00080060': 'Modality',
  'x00100010': 'Patient Name',
  'x00100040': 'Patient Sex',
  'x00101010': 'Patient Age',
  'x00280010': 'Rows',
  'x00280011': 'Columns',
  'x00280100': 'Bits Allocated',
  'x00280004': 'Photometric Interpretation',
  'x00181030': 'Protocol Name',
  'x00080020': 'Study Date',
  'x00081090': 'Manufacturer Model',
  'x00180050': 'Slice Thickness',
  'x00200013': 'Instance Number',
}

function buildContextFromDicom(dicomData) {
  if (!dicomData) return ''
  const lines = []
  for (const tag of (dicomData.tags || [])) {
    if (TAG_DICT_RELEVANT[tag.tag] && tag.value && tag.value !== '(binary)') {
      lines.push(`${TAG_DICT_RELEVANT[tag.tag]}: ${tag.value}`)
    }
  }
  lines.push(`Dimensions: ${dicomData.columns}×${dicomData.rows}`)
  lines.push(`Bit depth: ${dicomData.bitsAllocated}-bit`)
  lines.push(`Photometric: ${dicomData.photometricInterpretation}`)
  lines.push(`Frames: ${dicomData.numberOfFrames}`)
  return lines.join('\n')
}

export default function AIDiagnosticPanel({ dicomData, canvasRef }) {
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)

  const handleAnalyze = async () => {
    if (!dicomData) return
    setLoading(true)
    setError(null)
    setResponse('')

    // Capture current canvas view
    let imageBase64 = null
    if (canvasRef?.current?.captureImage) {
      const dataUrl = canvasRef.current.captureImage()
      // Strip the data:image/png;base64, prefix
      imageBase64 = dataUrl?.split(',')[1] ?? null
    }

    const context = buildContextFromDicom(dicomData)

    const messages = [
      {
        role: 'user',
        content: [
          ...(imageBase64
            ? [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: imageBase64 } }]
            : []),
          {
            type: 'text',
            text: `Tu es un assistant d'aide à la lecture d'images médicales DICOM. Analyse cette image médicale et les métadonnées suivantes de manière éducative et indicative.

MÉTADONNÉES DICOM:
${context}

Fournis une analyse structurée incluant:
1. **Type d'examen** — modalité, région anatomique probable
2. **Observations visuelles** — structures visibles, qualité d'image, fenêtrage actuel
3. **Points notables** — anomalies éventuelles visibles, structures remarquables
4. **Suggestions de fenêtrage** — réglages WC/WW recommandés pour cette modalité

Rappelle à la fin que cette analyse est **à titre purement indicatif et éducatif**, et ne constitue pas un avis médical.`,
          },
        ],
      },
    ]

    const body = {
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      stream: true,
      system:
        "You are a medical imaging educational assistant. Provide descriptive, educational analysis of DICOM images based on what's visible. Always clarify this is for educational purposes only and not medical advice. Respond in the same language as the user's message.",
      messages,
    }

    try {
      const controller = new AbortController()
      abortRef.current = controller

      const res = await fetch('/api/anthropic/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!res.ok) {
        const errText = await res.text()
        throw new Error(`API error ${res.status}: ${errText}`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6)
          if (data === '[DONE]') break
          try {
            const json = JSON.parse(data)
            if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta') {
              setResponse((prev) => prev + json.delta.text)
            }
          } catch {
            // ignore malformed SSE lines
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message)
      }
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  const handleStop = () => {
    abortRef.current?.abort()
    setLoading(false)
  }

  const handleClear = () => {
    setResponse('')
    setError(null)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Disclaimer banner */}
      <div className="shrink-0 mx-3 mt-3 mb-2 px-3 py-2 bg-amber-950/60 border border-amber-700/50 rounded-lg">
        <p className="text-xs text-amber-300 leading-relaxed">
          <span className="font-semibold">⚠ À titre indicatif uniquement.</span>{' '}
          Cette analyse IA est éducative et ne constitue pas un diagnostic médical. Consultez un professionnel de santé qualifié.
        </p>
      </div>

      {/* Action buttons */}
      <div className="shrink-0 flex gap-2 px-3 pb-3">
        {!loading ? (
          <button
            onClick={handleAnalyze}
            disabled={!dicomData}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors"
          >
            <span>✦</span>
            Analyser avec l'IA
          </button>
        ) : (
          <button
            onClick={handleStop}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-700 hover:bg-red-600 rounded-lg text-sm font-medium text-white transition-colors animate-pulse"
          >
            ◼ Arrêter
          </button>
        )}
        {response && !loading && (
          <button
            onClick={handleClear}
            className="px-3 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-gray-300 transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* Response area */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3">
        {!dicomData && (
          <div className="flex items-center justify-center h-32 text-gray-600 text-sm">
            Chargez une image DICOM pour l'analyser
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-950/50 border border-red-700/50 rounded-lg text-sm text-red-300">
            <span className="font-medium">Erreur : </span>{error}
          </div>
        )}

        {loading && !response && (
          <div className="flex items-center gap-2 text-sm text-blue-400 py-4">
            <span className="animate-spin">◌</span>
            Analyse en cours…
          </div>
        )}

        {response && (
          <div className="prose prose-invert prose-sm max-w-none">
            <MarkdownRenderer text={response} />
            {loading && (
              <span className="inline-block w-2 h-4 bg-blue-400 animate-pulse ml-0.5 rounded-sm" />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// Minimal markdown renderer: bold, headers, lists
function MarkdownRenderer({ text }) {
  const lines = text.split('\n')
  const elements = []
  let listItems = []

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="my-1 space-y-0.5 pl-4 list-disc text-gray-300">
          {listItems.map((item, i) => (
            <li key={i} className="text-sm leading-relaxed">{renderInline(item)}</li>
          ))}
        </ul>
      )
      listItems = []
    }
  }

  lines.forEach((line, i) => {
    if (line.startsWith('### ')) {
      flushList()
      elements.push(<h3 key={i} className="text-sm font-semibold text-blue-300 mt-3 mb-1">{renderInline(line.slice(4))}</h3>)
    } else if (line.startsWith('## ')) {
      flushList()
      elements.push(<h2 key={i} className="text-sm font-bold text-blue-200 mt-4 mb-1 border-b border-gray-700 pb-0.5">{renderInline(line.slice(3))}</h2>)
    } else if (line.startsWith('**') && line.endsWith('**') && line.length > 4) {
      flushList()
      elements.push(<p key={i} className="text-sm font-semibold text-gray-200 mt-2">{renderInline(line)}</p>)
    } else if (line.match(/^[-*•]\s/)) {
      listItems.push(line.replace(/^[-*•]\s/, ''))
    } else if (line.match(/^\d+\.\s/)) {
      listItems.push(line.replace(/^\d+\.\s/, ''))
    } else if (line.trim() === '') {
      flushList()
      if (i > 0) elements.push(<div key={i} className="h-1" />)
    } else {
      flushList()
      elements.push(<p key={i} className="text-sm text-gray-300 leading-relaxed">{renderInline(line)}</p>)
    }
  })

  flushList()
  return <>{elements}</>
}

function renderInline(text) {
  // Bold: **text**
  const parts = text.split(/\*\*(.*?)\*\*/g)
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="text-gray-100 font-semibold">{part}</strong> : part
  )
}
