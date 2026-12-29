import { createWorker } from 'tesseract.js'
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc

export async function recogniseImage(file, onProgress) {
  const worker = await createWorker('eng', 1, { logger: (message) => onProgress?.(message) })
  try {
    const result = await worker.recognize(file)
    return result.data.text
  } finally {
    await worker.terminate()
  }
}

export async function recognisePdf(file, onProgress) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise
  const worker = await createWorker('eng', 1, { logger: (message) => onProgress?.(message) })
  try {
    const pages = []
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width; canvas.height = viewport.height
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
      const result = await worker.recognize(canvas)
      pages.push(result.data.text)
    }
    return pages.join('\n')
  } finally {
    await worker.terminate()
  }
}
