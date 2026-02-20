import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

const SAMPLES = [
  // Real clinical cases
  { name: 'IRM Cerveau', file: 'brain_mri.dcm',       label: 'MR',  desc: 'IRM cérébrale — cas réel' },
  { name: 'IRM Cerveau 2', file: 'mri_brain.dcm',     label: 'MR',  desc: 'Coupe axiale T1' },
  { name: 'CT ACRIN', file: 'ohif_ct_acrin.dcm',      label: 'CT',  desc: 'CT clinique — OHIF testdata' },
  { name: 'IRM OHIF', file: 'ohif_mr_dummy.dcm',      label: 'MR',  desc: 'IRM — OHIF testdata' },
  // pydicom test files
  { name: 'CT Thorax',    file: 'CT_small.dcm',        label: 'CT',  desc: 'CT grayscale 16-bit' },
  { name: 'IRM (pydicom)', file: 'MR_small.dcm',       label: 'MR',  desc: 'IRM 12-bit' },
  { name: 'RGB couleur',  file: 'SC_rgb.dcm',           label: 'SC',  desc: 'Capture couleur RGB' },
  { name: 'Foie CT',      file: 'liver_1frame.dcm',    label: 'CT',  desc: 'Foie — 1 frame' },
  { name: 'Multi-frame',  file: 'OBXXXX1A_2frame.dcm', label: '2fr', desc: '2 frames' },
]

const LABEL_COLORS = {
  CT:  'bg-orange-950 text-orange-300',
  MR:  'bg-purple-950 text-purple-300',
  SC:  'bg-green-950 text-green-300',
  '2fr': 'bg-blue-950 text-blue-300',
}

export default function DicomDropzone({ files, selectedIndex, onFilesAdded, onSelectFile, onLoadSample }) {
  const onDrop = useCallback((accepted) => {
    const dcm = accepted.filter(
      (f) => f.name.toLowerCase().endsWith('.dcm') || f.type === 'application/dicom'
    )
    onFilesAdded(dcm.length > 0 ? dcm : accepted)
  }, [onFilesAdded])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/dicom': ['.dcm'], 'application/octet-stream': [] },
    multiple: true,
  })

  return (
    <div className="flex flex-col gap-3">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-3 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-blue-400 bg-blue-900/20'
            : 'border-gray-700 hover:border-gray-500 hover:bg-gray-800/40'
        }`}
      >
        <input {...getInputProps()} />
        <div className="text-gray-400 text-sm">
          {isDragActive ? (
            <span className="text-blue-400 font-medium">Déposer ici…</span>
          ) : (
            <>
              <div className="text-xl mb-0.5">⊕</div>
              <div className="text-xs">Glisser un .dcm ou cliquer</div>
            </>
          )}
        </div>
      </div>

      {/* Sample files */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          Cas d'exemple
        </p>
        <div className="space-y-0.5">
          {SAMPLES.map((s) => (
            <button
              key={s.file}
              onClick={() => onLoadSample(s)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-gray-700/50 active:bg-gray-700 transition-colors"
            >
              <span className={`text-xs font-mono px-1 py-0.5 rounded shrink-0 min-w-8 text-center ${LABEL_COLORS[s.label] || 'bg-gray-800 text-gray-400'}`}>
                {s.label}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-gray-200 truncate">{s.name}</div>
                <div className="text-xs text-gray-500 truncate">{s.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Loaded files */}
      {files.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
            Chargés ({files.length})
          </p>
          <div className="space-y-0.5">
            {files.map((file, idx) => (
              <button
                key={idx}
                onClick={() => onSelectFile(idx)}
                className={`w-full text-left px-2 py-1.5 rounded text-xs truncate transition-colors flex items-center gap-1.5 ${
                  idx === selectedIndex
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
                title={file.name}
              >
                <span className="shrink-0">{idx === selectedIndex ? '▶' : '○'}</span>
                <span className="truncate">{file.name}</span>
                {file.error && <span className="shrink-0 text-red-400">⚠</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
