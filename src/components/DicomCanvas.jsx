import { useRef, useEffect, useCallback, useState, forwardRef, useImperativeHandle } from 'react'
import { renderToImageData } from '../utils/renderPixels'

const DicomCanvas = forwardRef(function DicomCanvas(
  { dicomData, frameIndex, windowCenter, windowWidth },
  ref
) {
  const displayCanvasRef = useRef(null)
  const containerRef = useRef(null)

  // Zoom/pan state
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [fitScale, setFitScale] = useState(1) // base scale to fit image in container

  // Mouse pan
  const isPanning = useRef(false)
  const lastMouse = useRef({ x: 0, y: 0 })

  // Touch
  const lastTouches = useRef([])
  const lastPinchDist = useRef(null)

  // Expose canvas capture to parent
  useImperativeHandle(ref, () => ({
    captureImage: () => {
      const canvas = displayCanvasRef.current
      if (!canvas) return null
      return canvas.toDataURL('image/png')
    },
  }))

  // ── Core render function ──
  const draw = useCallback(() => {
    const canvas = displayCanvasRef.current
    const container = containerRef.current
    if (!canvas || !container || !dicomData) return

    const { frames, rows, columns, photometricInterpretation, isRGB } = dicomData
    if (!frames?.length) return

    const frame = frames[Math.min(frameIndex, frames.length - 1)]
    if (!frame) return

    const dpr = window.devicePixelRatio || 1
    const cw = container.clientWidth
    const ch = container.clientHeight

    // Resize display canvas to container (HiDPI)
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
      canvas.width = cw * dpr
      canvas.height = ch * dpr
    }

    const ctx = canvas.getContext('2d')
    ctx.save()
    ctx.scale(dpr, dpr)

    // Clear
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, cw, ch)

    // Build offscreen canvas with pixel data
    const offscreen = document.createElement('canvas')
    offscreen.width = columns
    offscreen.height = rows
    const offCtx = offscreen.getContext('2d')
    const imageData = renderToImageData(
      frame, rows, columns, windowCenter, windowWidth,
      photometricInterpretation, isRGB
    )
    offCtx.putImageData(imageData, 0, 0)

    // Compute fit-to-container scale
    const scaleX = cw / columns
    const scaleY = ch / rows
    const base = Math.min(scaleX, scaleY)

    // Centered position at base scale
    const imgW = columns * base * scale
    const imgH = rows * base * scale
    const x = (cw - imgW) / 2 + offset.x
    const y = (ch - imgH) / 2 + offset.y

    // Draw with high-quality smoothing
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(offscreen, x, y, imgW, imgH)

    ctx.restore()
  }, [dicomData, frameIndex, windowCenter, windowWidth, scale, offset])

  useEffect(() => {
    draw()
  }, [draw])

  // Auto-reset on new file
  useEffect(() => {
    if (dicomData) {
      setScale(1)
      setOffset({ x: 0, y: 0 })
    }
  }, [dicomData])

  // Redraw on container resize
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => draw())
    ro.observe(el)
    return () => ro.disconnect()
  }, [draw])

  // ── Mouse events ──
  const handleWheel = useCallback((e) => {
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.12 : 0.89
    setScale((s) => Math.min(Math.max(s * factor, 0.05), 30))
  }, [])

  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return
    isPanning.current = true
    lastMouse.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleMouseMove = useCallback((e) => {
    if (!isPanning.current) return
    setOffset((o) => ({
      x: o.x + e.clientX - lastMouse.current.x,
      y: o.y + e.clientY - lastMouse.current.y,
    }))
    lastMouse.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleMouseUp = useCallback(() => { isPanning.current = false }, [])

  const handleDblClick = useCallback(() => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }, [])

  // ── Touch events ──
  const pinchDist = (t) =>
    Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)

  const handleTouchStart = useCallback((e) => {
    e.preventDefault()
    lastTouches.current = Array.from(e.touches)
    if (e.touches.length === 2)
      lastPinchDist.current = pinchDist(Array.from(e.touches))
  }, [])

  const handleTouchMove = useCallback((e) => {
    e.preventDefault()
    const touches = Array.from(e.touches)
    if (touches.length === 1 && lastTouches.current.length === 1) {
      setOffset((o) => ({
        x: o.x + touches[0].clientX - lastTouches.current[0].clientX,
        y: o.y + touches[0].clientY - lastTouches.current[0].clientY,
      }))
    } else if (touches.length === 2 && lastPinchDist.current) {
      const d = pinchDist(touches)
      const ratio = d / lastPinchDist.current
      setScale((s) => Math.min(Math.max(s * ratio, 0.05), 30))
      lastPinchDist.current = d
    }
    lastTouches.current = touches
  }, [])

  const handleTouchEnd = useCallback((e) => {
    lastTouches.current = Array.from(e.touches)
    if (e.touches.length < 2) lastPinchDist.current = null
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    el.addEventListener('touchstart', handleTouchStart, { passive: false })
    el.addEventListener('touchmove', handleTouchMove, { passive: false })
    el.addEventListener('touchend', handleTouchEnd, { passive: false })
    return () => {
      el.removeEventListener('wheel', handleWheel)
      el.removeEventListener('touchstart', handleTouchStart)
      el.removeEventListener('touchmove', handleTouchMove)
      el.removeEventListener('touchend', handleTouchEnd)
    }
  }, [handleWheel, handleTouchStart, handleTouchMove, handleTouchEnd])

  if (!dicomData) {
    return (
      <div className="flex items-center justify-center h-full bg-black text-gray-600">
        <div className="text-center px-6">
          <div className="text-6xl mb-4 opacity-10">⬜</div>
          <p className="text-sm">Load a DICOM file to view</p>
          <p className="text-xs mt-1 opacity-50">Drag & drop or select a sample</p>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative bg-black overflow-hidden cursor-move select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDblClick}
    >
      <canvas
        ref={displayCanvasRef}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      <div className="absolute bottom-2 right-2 text-xs text-gray-400 bg-black/70 px-2 py-1 rounded pointer-events-none flex items-center gap-2">
        <span>{Math.round(scale * 100)}%</span>
        <span className="text-gray-600">·</span>
        <span className="hidden sm:inline">scroll=zoom · drag=pan · dbl=reset</span>
        <span className="sm:hidden">pinch=zoom</span>
      </div>
    </div>
  )
})

export default DicomCanvas
