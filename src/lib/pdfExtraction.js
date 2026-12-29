import { PDFDocument } from 'pdf-lib'
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc

export async function extractRegistrationPdf(file) {
  const bytes = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise
  const pages = []
  for (let index = 1; index <= pdf.numPages; index += 1) {
    const page = await pdf.getPage(index)
    const content = await page.getTextContent()
    pages.push(textWithLines(content.items))
  }
  const text = pages.join('\n').replace(/\s+/g, ' ').trim()
  let formFields = []
  try {
    const document = await PDFDocument.load(bytes, { ignoreEncryption: true })
    formFields = document.getForm().getFields().map((field) => ({ name: field.getName(), value: readField(field) }))
  } catch {
    formFields = []
  }
  return { type: text.length > 30 || formFields.length ? 'digital' : 'scanned', text, formFields, pages: pdf.numPages }
}

function textWithLines(items) {
  let previousY = null
  return items.map((item) => {
    const y = item.transform?.[5]
    const separator = previousY !== null && Math.abs(y - previousY) > 2 ? '\n' : ' '
    previousY = y
    return `${separator}${item.str}`
  }).join('').trim()
}

function readField(field) {
  try {
    if (typeof field.getText === 'function') return field.getText() || ''
    if (typeof field.isChecked === 'function') return field.isChecked() ? 'Yes' : 'No'
    return ''
  } catch {
    return ''
  }
}
