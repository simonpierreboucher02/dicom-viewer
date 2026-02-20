/**
 * Apply windowing to pixel data and produce an ImageData for canvas rendering.
 */
export function renderToImageData(pixelData, rows, cols, windowCenter, windowWidth, photometricInterpretation, isRGB) {
  const imageData = new ImageData(cols, rows)
  const data = imageData.data

  if (isRGB) {
    // Direct RGB — 3 samples per pixel, no windowing needed
    for (let i = 0; i < rows * cols; i++) {
      const r = pixelData[i * 3]
      const g = pixelData[i * 3 + 1]
      const b = pixelData[i * 3 + 2]
      data[i * 4] = r
      data[i * 4 + 1] = g
      data[i * 4 + 2] = b
      data[i * 4 + 3] = 255
    }
    return imageData
  }

  // Grayscale with windowing
  const ww = Math.max(windowWidth, 1)
  const wc = windowCenter
  const isMonochrome1 = photometricInterpretation === 'MONOCHROME1'

  const lo = wc - 0.5 - (ww - 1) / 2
  const hi = wc - 0.5 + (ww - 1) / 2

  for (let i = 0; i < rows * cols; i++) {
    const pixel = pixelData[i]
    let out

    if (pixel <= lo) {
      out = 0
    } else if (pixel > hi) {
      out = 255
    } else {
      out = Math.round(((pixel - (wc - 0.5)) / (ww - 1) + 0.5) * 255)
    }

    // MONOCHROME1 means black=high, white=low (inverts)
    if (isMonochrome1) {
      out = 255 - out
    }

    data[i * 4] = out
    data[i * 4 + 1] = out
    data[i * 4 + 2] = out
    data[i * 4 + 3] = 255
  }

  return imageData
}

/**
 * Compute min/max pixel values from raw pixel data (ignoring RGB).
 */
export function computePixelRange(pixelData) {
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < pixelData.length; i++) {
    const v = pixelData[i]
    if (v < min) min = v
    if (v > max) max = v
  }
  return { min, max }
}
