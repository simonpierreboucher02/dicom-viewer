# 🏥 DICOM Viewer

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite)
![TailwindCSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss)
![dicom-parser](https://img.shields.io/badge/dicom--parser-1.8-blue?style=flat-square)
![Claude AI](https://img.shields.io/badge/AI-Claude%20Sonnet%204.5-D97706?style=flat-square&logo=anthropic)
![License](https://img.shields.io/badge/license-MIT-22C55E?style=flat-square)

A fully **browser-based DICOM medical imaging viewer** built with React and Vite. No backend, no WADO, no OHIF complexity — just drag, drop, and visualize.

---

## ✨ Features

- **Drag & drop** `.dcm` files or browse from disk
- **High-quality rendering** — HiDPI canvas, bilinear interpolation, smooth zoom & pan
- **Window / Level control** — WC/WW sliders, numeric inputs, CT presets (Brain, Lung, Bone…)
- **Multi-frame navigation** — slider + arrow buttons for multi-frame DICOM series
- **DICOM metadata panel** — searchable, grouped by Patient / Study / Series / Image
- **AI Diagnostic Assistant** — powered by Claude Sonnet 4.5 (vision), analyzes the current view with DICOM context
- **Built-in sample cases** — real clinical DICOM files ready to load in one click
- **Fully responsive** — desktop 3-column layout + mobile bottom-nav with touch pan & pinch-zoom

### Supported formats
| Format | Support |
|--------|---------|
| Grayscale 8/16-bit signed & unsigned | ✅ |
| RGB 8-bit (Photometric = RGB) | ✅ |
| Multi-frame | ✅ |
| MONOCHROME1 / MONOCHROME2 | ✅ |
| Palette color | ✅ |
| JPEG / JPEG2000 compressed | ⚠ Partial |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/) for the AI feature *(optional)*

### Install & run

```bash
git clone https://github.com/spboucher/dicom-viewer.git
cd dicom-viewer
npm install
```

Create a `.env` file at the root:

```env
VITE_ANTHROPIC_API_KEY=sk-ant-...your-key...
```

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Build for production

```bash
npm run build
npm run preview
```

---

## 🖼 Sample DICOM Files

Real clinical cases bundled and available with one click:

| Case | Modality | Source |
|------|----------|--------|
| IRM Cerveau | MRI | [dangom/sample-dicom](https://github.com/dangom/sample-dicom) |
| IRM Cerveau 2 | MRI | [Rubo Medical](https://www.rubomedical.com/dicom_files/) |
| CT ACRIN | CT | [OHIF viewer-testdata](https://github.com/OHIF/viewer-testdata) |
| IRM OHIF | MRI | [OHIF viewer-testdata](https://github.com/OHIF/viewer-testdata) |
| CT Thorax | CT | pydicom test data |
| Foie CT | CT | pydicom test data |

---

## 🤖 AI Diagnostic Assistant

The **✦ IA** tab sends the current canvas view (PNG) + DICOM metadata to **Claude Sonnet 4.5** (vision). The model returns:

1. Exam type & probable anatomy
2. Visual observations & image quality
3. Notable findings
4. Suggested windowing settings

> ⚠️ **This analysis is for educational and indicative purposes only. It does not constitute a medical diagnosis. Always consult a qualified healthcare professional.**

The API key is injected via the Vite dev-proxy — it is never exposed in the browser bundle.

---

## 🗂 Project Structure

```
src/
├── components/
│   ├── DicomCanvas.jsx         HiDPI canvas + zoom/pan (mouse & touch)
│   ├── DicomDropzone.jsx       Drag & drop + sample file list
│   ├── MetadataPanel.jsx       Searchable DICOM tag table
│   ├── WindowingPanel.jsx      WC/WW sliders + CT presets
│   ├── FrameNavigator.jsx      Multi-frame slider
│   └── AIDiagnosticPanel.jsx   Claude Sonnet 4.5 vision analysis
└── utils/
    ├── parseDicom.js           DICOM parsing (dicom-parser)
    └── renderPixels.js         Windowing → ImageData
```

---

## 🛠 Tech Stack

| Tool | Role |
|------|------|
| [Vite 7](https://vite.dev) | Build tool |
| [React 18](https://react.dev) | UI framework |
| [Tailwind CSS 4](https://tailwindcss.com) | Styling |
| [dicom-parser](https://github.com/cornerstonejs/dicomParser) | DICOM parsing |
| [react-dropzone](https://react-dropzone.js.org) | File drop UX |
| [Claude Sonnet 4.5](https://www.anthropic.com) | AI image analysis |

---

## 👥 Authors

**Simon-Pierre Boucher**
- 🌐 [www.spboucher.ai](https://www.spboucher.ai)
- 📧 [spbou4@protonmail.com](mailto:spbou4@protonmail.com)

**Claude Sonnet 4.6** *(Anthropic)*
- AI pair-programmer — architecture, full implementation & AI integration
- [claude.ai](https://claude.ai)

---

## 📄 License

MIT — free to use, fork, and adapt.

> Sample DICOM files are from public domain / open-access medical imaging repositories. All files are anonymized and provided for educational purposes only.
