// lib/extractText.ts
// Uses unpdf (serverless-safe PDF.js build) for PDFs
// Uses mammoth for DOCX files

export async function extractTextFromFile(
  buffer: Buffer,
  filename: string
): Promise<string> {
  const ext = filename.split('.').pop()?.toLowerCase()

  if (ext === 'pdf') {
    return extractFromPDF(buffer)
  } else if (ext === 'docx' || ext === 'doc') {
    return extractFromDOCX(buffer)
  } else if (ext === 'txt') {
    return buffer.toString('utf-8')
  }

  throw new Error(`Unsupported file type: .${ext}`)
}

async function extractFromPDF(buffer: Buffer): Promise<string> {
  try {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const uint8 = new Uint8Array(buffer)
    const pdf = await getDocumentProxy(uint8)
    const { text } = await extractText(pdf, { mergePages: true })
    return Array.isArray(text) ? text.join('\n') : text
  } catch (err) {
    console.error('PDF extraction error:', err)
    throw new Error('Failed to extract text from PDF. Make sure it is not scanned/image-only.')
  }
}

async function extractFromDOCX(buffer: Buffer): Promise<string> {
  try {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  } catch (err) {
    console.error('DOCX extraction error:', err)
    throw new Error('Failed to extract text from DOCX file.')
  }
}
