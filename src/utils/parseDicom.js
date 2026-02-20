import dicomParser from 'dicom-parser'

// Common DICOM tag keywords for display
const TAG_DICT = {
  'x00080060': 'Modality',
  'x00080020': 'Study Date',
  'x00080030': 'Study Time',
  'x00100010': 'Patient Name',
  'x00100020': 'Patient ID',
  'x00100030': 'Patient Birth Date',
  'x00100040': 'Patient Sex',
  'x0020000d': 'Study Instance UID',
  'x0020000e': 'Series Instance UID',
  'x00200010': 'Study ID',
  'x00200011': 'Series Number',
  'x00200013': 'Instance Number',
  'x00280010': 'Rows',
  'x00280011': 'Columns',
  'x00280100': 'Bits Allocated',
  'x00280101': 'Bits Stored',
  'x00280102': 'High Bit',
  'x00280103': 'Pixel Representation',
  'x00280004': 'Photometric Interpretation',
  'x00280030': 'Pixel Spacing',
  'x00281050': 'Window Center',
  'x00281051': 'Window Width',
  'x00280008': 'Number of Frames',
  'x00180050': 'Slice Thickness',
  'x00185100': 'Patient Position',
  'x00200037': 'Image Orientation Patient',
  'x00200032': 'Image Position Patient',
  'x00080016': 'SOP Class UID',
  'x00080018': 'SOP Instance UID',
  'x00080070': 'Manufacturer',
  'x00081090': 'Manufacturer Model Name',
  'x00081010': 'Station Name',
  'x00181030': 'Protocol Name',
  'x00189073': 'Acquisition Duration',
  'x00180080': 'Repetition Time',
  'x00180081': 'Echo Time',
  'x00189089': 'Diffusion Gradient Orientation',
}

function safeGetString(dataSet, tag) {
  try {
    return dataSet.string(tag) || ''
  } catch {
    return ''
  }
}

function safeGetUint16(dataSet, tag) {
  try {
    return dataSet.uint16(tag)
  } catch {
    return undefined
  }
}

function safeGetInt16(dataSet, tag) {
  try {
    return dataSet.int16(tag)
  } catch {
    return undefined
  }
}

function safeGetFloat(dataSet, tag) {
  try {
    return dataSet.floatString(tag)
  } catch {
    return undefined
  }
}

export function parseDicomFile(arrayBuffer) {
  const byteArray = new Uint8Array(arrayBuffer)
  const dataSet = dicomParser.parseDicom(byteArray)

  const rows = safeGetUint16(dataSet, 'x00280010')
  const columns = safeGetUint16(dataSet, 'x00280011')
  const bitsAllocated = safeGetUint16(dataSet, 'x00280100') || 16
  const bitsStored = safeGetUint16(dataSet, 'x00280101') || bitsAllocated
  const pixelRepresentation = safeGetUint16(dataSet, 'x00280103') || 0
  const photometricInterpretation = safeGetString(dataSet, 'x00280004').trim() || 'MONOCHROME2'
  const samplesPerPixel = safeGetUint16(dataSet, 'x00280002') || 1

  const numberOfFramesStr = safeGetString(dataSet, 'x00280008')
  const numberOfFrames = numberOfFramesStr ? parseInt(numberOfFramesStr, 10) : 1

  // Window Center / Width — may be multi-value
  let windowCenter, windowWidth
  try {
    const wcEl = dataSet.elements['x00281050']
    const wwEl = dataSet.elements['x00281051']
    if (wcEl) {
      const wcStr = dataSet.string('x00281050')
      windowCenter = parseFloat(wcStr.split('\\')[0])
    }
    if (wwEl) {
      const wwStr = dataSet.string('x00281051')
      windowWidth = parseFloat(wwStr.split('\\')[0])
    }
  } catch {
    windowCenter = undefined
    windowWidth = undefined
  }

  // Extract pixel data
  const pixelDataElement = dataSet.elements['x7fe00010']
  if (!pixelDataElement) {
    throw new Error('No pixel data found in DICOM file')
  }

  // Build per-frame pixel arrays
  const isRGB = photometricInterpretation === 'RGB' || samplesPerPixel === 3
  const bytesPerSample = bitsAllocated <= 8 ? 1 : 2
  const pixelsPerFrame = rows * columns
  const bytesPerFrame = pixelsPerFrame * bytesPerSample * (isRGB ? 3 : 1)

  const frames = []

  // Check for encapsulated pixel data (compressed)
  const isEncapsulated = pixelDataElement.hadUndefinedLength

  if (!isEncapsulated) {
    const pixelOffset = pixelDataElement.dataOffset
    for (let f = 0; f < numberOfFrames; f++) {
      const frameOffset = pixelOffset + f * bytesPerFrame
      if (isRGB) {
        frames.push(new Uint8Array(byteArray.buffer, frameOffset, bytesPerFrame))
      } else if (bitsAllocated <= 8) {
        frames.push(new Uint8Array(byteArray.buffer, frameOffset, pixelsPerFrame))
      } else {
        if (pixelRepresentation === 1) {
          frames.push(new Int16Array(byteArray.buffer, frameOffset, pixelsPerFrame))
        } else {
          frames.push(new Uint16Array(byteArray.buffer, frameOffset, pixelsPerFrame))
        }
      }
    }
  } else {
    // Encapsulated — try to extract frame data from fragments
    try {
      for (let f = 0; f < numberOfFrames; f++) {
        const frameData = dicomParser.readEncapsulatedPixelDataFromFragments(
          dataSet,
          pixelDataElement,
          f
        )
        // For compressed we just store raw bytes — rendering will be limited
        frames.push(frameData)
      }
    } catch {
      // Fallback: try basic offset
      const pixelOffset = pixelDataElement.dataOffset
      if (pixelRepresentation === 1) {
        frames.push(new Int16Array(byteArray.buffer, pixelOffset, pixelsPerFrame))
      } else {
        frames.push(new Uint16Array(byteArray.buffer, pixelOffset, pixelsPerFrame))
      }
    }
  }

  // Auto compute window from first frame if not in tags
  if ((windowCenter === undefined || windowWidth === undefined) && frames.length > 0) {
    const { min, max } = getPixelRange(frames[0], isRGB)
    if (!isRGB) {
      windowCenter = windowCenter ?? Math.round((min + max) / 2)
      windowWidth = windowWidth ?? Math.round(max - min)
    }
  }

  // Collect all tags for MetadataPanel
  const tags = []
  for (const tag in dataSet.elements) {
    const el = dataSet.elements[tag]
    const keyword = TAG_DICT[tag] || tag
    let value = ''
    try {
      if (el.length > 0 && el.length < 256) {
        value = dataSet.string(tag) || ''
      }
    } catch {
      value = '(binary)'
    }
    tags.push({
      tag,
      keyword,
      vr: el.vr || '',
      value: value || '(binary)',
    })
  }

  return {
    rows,
    columns,
    bitsAllocated,
    bitsStored,
    pixelRepresentation,
    photometricInterpretation,
    samplesPerPixel,
    numberOfFrames,
    windowCenter,
    windowWidth,
    frames,
    tags,
    isRGB,
  }
}

function getPixelRange(pixelData, isRGB) {
  if (isRGB) return { min: 0, max: 255 }
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < pixelData.length; i++) {
    const v = pixelData[i]
    if (v < min) min = v
    if (v > max) max = v
  }
  return { min, max }
}
