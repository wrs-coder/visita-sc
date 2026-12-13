# Local reader dependencies

- PDF.js 6.5.438 (`pdf.min.mjs`, matching `pdf.worker.min.mjs`) from the project's installed pdfjs-dist, Apache-2.0.
- JSZip 3.10.1 (`jszip.min.js`) from the project's installed jszip, MIT/GPL dual license.
- Tesseract.js 5.1.1 (`tesseract.min.js`, `ocr-worker.min.js`) from jsDelivr, Apache-2.0.
- tesseract.js-core 5.1.1 LSTM self-contained WASM JS and Portuguese traineddata from Project Naptha are CDN pointers `ocr-core.asset.json` and `ocr-por.asset.json`. Only these resources are downloaded/cached; input documents remain on device.

The converter's existing SheetJS 0.18.5 remains unchanged. XLSX input is size-limited and XML-validated before that library reads cached cell values; macros/external links are rejected.
