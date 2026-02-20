import { useCallback } from 'react'
import { computePixelRange } from '../utils/renderPixels'

const PRESETS = [
  { label: 'Brain',         wc: 40,   ww: 80 },
  { label: 'Subdural',      wc: 75,   ww: 215 },
  { label: 'Soft Tissue',   wc: 50,   ww: 350 },
  { label: 'Lung',          wc: -600, ww: 1500 },
  { label: 'Bone',          wc: 300,  ww: 1500 },
  { label: 'Liver',         wc: 60,   ww: 160 },
  { label: 'Temporal Bone', wc: 700,  ww: 4000 },
  { label: 'Stroke',        wc: 32,   ww: 8 },
]

export default function WindowingPanel({
  windowCenter, windowWidth, onWindowChange,
  dicomData, initialWindowCenter, initialWindowWidth,
}) {
  const pixelRange = useCallback(() => {
    if (!dicomData?.frames?.[0]) return { min: -2000, max: 4000 }
    return computePixelRange(dicomData.frames[0])
  }, [dicomData])

  const { min: pixelMin, max: pixelMax } = pixelRange()
  const wwMax = Math.max(pixelMax - pixelMin, 1)

  const handleWC = (e) => {
    const val = parseInt(e.target.value, 10)
    if (!isNaN(val)) onWindowChange(val, windowWidth)
  }

  const handleWW = (e) => {
    const val = parseInt(e.target.value, 10)
    if (!isNaN(val)) onWindowChange(windowCenter, Math.max(1, val))
  }

  const handleReset = () => {
    if (initialWindowCenter !== undefined && initialWindowWidth !== undefined) {
      onWindowChange(initialWindowCenter, initialWindowWidth)
    } else {
      const { min, max } = pixelRange()
      onWindowChange(Math.round((min + max) / 2), Math.round(max - min))
    }
  }

  const handleAutoFit = () => {
    const { min, max } = pixelRange()
    onWindowChange(Math.round((min + max) / 2), Math.round(max - min))
  }

  return (
    <div className="p-4 space-y-5">
      {/* Window Center */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-gray-300">Window Center</label>
          <input
            type="number"
            value={windowCenter ?? 0}
            onChange={handleWC}
            className="w-24 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm text-right text-gray-200 outline-none focus:border-blue-500"
          />
        </div>
        <input
          type="range"
          min={pixelMin}
          max={pixelMax}
          value={windowCenter ?? 0}
          onChange={handleWC}
          className="w-full h-2 accent-blue-500 cursor-pointer"
        />
        <div className="flex justify-between text-xs text-gray-600 mt-0.5">
          <span>{pixelMin}</span><span>{pixelMax}</span>
        </div>
      </div>

      {/* Window Width */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-gray-300">Window Width</label>
          <input
            type="number"
            value={windowWidth ?? 1}
            min={1}
            onChange={handleWW}
            className="w-24 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm text-right text-gray-200 outline-none focus:border-blue-500"
          />
        </div>
        <input
          type="range"
          min={1}
          max={wwMax}
          value={windowWidth ?? 1}
          onChange={handleWW}
          className="w-full h-2 accent-blue-500 cursor-pointer"
        />
        <div className="flex justify-between text-xs text-gray-600 mt-0.5">
          <span>1</span><span>{wwMax}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleReset}
          className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 active:bg-gray-500 rounded text-gray-200 transition-colors"
        >
          Reset
        </button>
        <button
          onClick={handleAutoFit}
          className="flex-1 py-2 text-sm bg-gray-700 hover:bg-gray-600 active:bg-gray-500 rounded text-gray-200 transition-colors"
        >
          Auto Fit
        </button>
      </div>

      {/* CT Presets */}
      <div>
        <p className="text-xs text-gray-500 font-semibold mb-2 uppercase tracking-wider">CT Presets</p>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => onWindowChange(p.wc, p.ww)}
              className="py-2 px-2 text-xs bg-gray-800 hover:bg-gray-700 active:bg-gray-600 rounded text-gray-300 transition-colors text-left"
            >
              <span className="font-medium block">{p.label}</span>
              <span className="text-gray-500">{p.wc} / {p.ww}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
