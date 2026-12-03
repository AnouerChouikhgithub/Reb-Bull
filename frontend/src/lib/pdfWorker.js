// Runs in a dedicated worker. Apply the ES2025 byte helpers before the
// pdfjs worker initializes; older Chromium/Safari workers do not ship them.
import './uint8arrayPolyfills';
import 'pdfjs-dist/build/pdf.worker.min.mjs';