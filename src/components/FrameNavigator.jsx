export default function FrameNavigator({ frameIndex, numberOfFrames, onFrameChange }) {
  if (!numberOfFrames || numberOfFrames <= 1) return null

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-900 border-t border-gray-700 shrink-0">
      <button
        onClick={() => onFrameChange(Math.max(0, frameIndex - 1))}
        disabled={frameIndex === 0}
        className="w-9 h-9 flex items-center justify-center text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-full text-gray-200 transition-colors"
      >
        ←
      </button>
      <input
        type="range"
        min={0}
        max={numberOfFrames - 1}
        value={frameIndex}
        onChange={(e) => onFrameChange(parseInt(e.target.value, 10))}
        className="flex-1 accent-blue-500 h-2"
      />
      <button
        onClick={() => onFrameChange(Math.min(numberOfFrames - 1, frameIndex + 1))}
        disabled={frameIndex === numberOfFrames - 1}
        className="w-9 h-9 flex items-center justify-center text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-full text-gray-200 transition-colors"
      >
        →
      </button>
      <span className="text-xs text-gray-400 whitespace-nowrap w-16 text-right">
        {frameIndex + 1} / {numberOfFrames}
      </span>
    </div>
  )
}
