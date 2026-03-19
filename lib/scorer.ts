const STOP_WORDS = new Set([
  'a','an','the','and','or','but','in','on','at','to','for','of','with',
  'by','from','as','is','was','are','were','be','been','being','have',
  'has','had','do','does','did','will','would','could','should','may',
  'might','shall','must','can','need','that','this','these','those',
  'i','me','my','myself','we','our','you','your','he','she','it','they',
  'them','their','what','which','who','whom','when','where','why','how',
  'all','each','every','both','few','more','most','other','some','such',
  'no','not','only','same','so','than','too','very','just','also'
])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+#.]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOP_WORDS.has(w))
}

function buildTFVector(tokens: string[]): Map<string, number> {
  const freq = new Map<string, number>()
  tokens.forEach(t => freq.set(t, (freq.get(t) || 0) + 1))
  const vals = Array.from(freq.values())
  const max = vals.length > 0 ? Math.max(...vals) : 1
  const tf = new Map<string, number>()
  Array.from(freq.entries()).forEach(([term, count]) => tf.set(term, count / max))
  return tf
}

export function cosineSimilarity(textA: string, textB: string): number {
  const tfA = buildTFVector(tokenize(textA))
  const tfB = buildTFVector(tokenize(textB))
  const vocab = new Set(Array.from(tfA.keys()).concat(Array.from(tfB.keys())))
  let dot = 0, magA = 0, magB = 0
  Array.from(vocab).forEach(term => {
    const a = tfA.get(term) || 0
    const b = tfB.get(term) || 0
    dot += a * b
    magA += a * a
    magB += b * b
  })
  if (magA === 0 || magB === 0) return 0
  return dot / (Math.sqrt(magA) * Math.sqrt(magB))
}

export interface KeywordMatch {
  matched: string[]
  missing: string[]
  matchRate: number
}

export function extractKeywordOverlap(jdText: string, resumeText: string): KeywordMatch {
  const jdTokens = Array.from(new Set(tokenize(jdText)))
  const resumeTokens = new Set(tokenize(resumeText))
  const importantJD = jdTokens.filter(t => t.length >= 4)
  const matched = importantJD.filter(t => resumeTokens.has(t))
  const missing = importantJD.filter(t => !resumeTokens.has(t))
  return {
    matched: matched.slice(0, 20),
    missing: missing.slice(0, 20),
    matchRate: importantJD.length > 0 ? matched.length / importantJD.length : 0,
  }
}

export function computeBaseScore(jdText: string, resumeText: string): number {
  const cosine = cosineSimilarity(jdText, resumeText)
  const { matchRate } = extractKeywordOverlap(jdText, resumeText)
  const raw = cosine * 0.6 + matchRate * 0.4
  return Math.min(100, Math.round(raw * 160))
}