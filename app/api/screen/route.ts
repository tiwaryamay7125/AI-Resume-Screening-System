import { NextRequest, NextResponse } from 'next/server'
import Groq from 'groq-sdk'
import { extractTextFromFile } from '@/lib/extractText'
import { computeBaseScore, extractKeywordOverlap } from '@/lib/scorer'
import type { CandidateResult, FitLabel, ScreeningResponse } from '@/lib/types'

export const runtime = 'nodejs'
export const maxDuration = 60

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const jd = formData.get('jd') as string
    const files = formData.getAll('resumes') as File[]

    if (!jd || jd.trim().length < 20) {
      return NextResponse.json({ error: 'Please provide a job description.' }, { status: 400 })
    }
    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'Please upload at least one resume.' }, { status: 400 })
    }
    if (files.length > 10) {
      return NextResponse.json({ error: 'Maximum 10 resumes allowed per batch.' }, { status: 400 })
    }

    // Step 1: Extract text from all uploaded files
    const extractedResumes = await Promise.all(
      files.map(async (file) => {
        const buffer = Buffer.from(await file.arrayBuffer())
        let text = ''
        let error: string | null = null
        try {
          text = await extractTextFromFile(buffer, file.name)
        } catch (e) {
          error = (e as Error).message
        }
        return { filename: file.name, text, error }
      })
    )

    const validResumes = extractedResumes.filter(r => r.text.length > 50)
    if (validResumes.length === 0) {
      return NextResponse.json(
        { error: 'Could not extract text from any uploaded files. Please use text-based PDFs or DOCX files.' },
        { status: 400 }
      )
    }

    // Step 2: Compute base scores
    const scoredResumes = validResumes.map(r => {
      const baseScore = computeBaseScore(jd, r.text)
      const { matched, missing } = extractKeywordOverlap(jd, r.text)
      return { ...r, baseScore, matchedKeywords: matched, missingKeywords: missing }
    })

    // Step 3: Build prompt
    const candidateBlocks = scoredResumes.map((r, i) => `
--- CANDIDATE ${i + 1}: ${r.filename} ---
BASE SCORE (TF-IDF/keyword): ${r.baseScore}/100
MATCHED KEYWORDS: ${r.matchedKeywords.slice(0, 15).join(', ') || 'none found'}
MISSING KEYWORDS: ${r.missingKeywords.slice(0, 15).join(', ') || 'none found'}
RESUME TEXT (first 2500 chars):
${r.text.slice(0, 2500)}
`).join('\n')

    const systemPrompt = `You are an expert technical recruiter with 15 years of experience screening candidates.
Analyze each candidate resume against the job description and return a JSON object.
Be precise, specific, and fair. Extract actual candidate names from resume text when possible.
Return ONLY raw JSON — no markdown, no code fences, no explanation whatsoever.
Use exactly this structure:
{
  "jobTitle": "string (extracted from JD, max 6 words)",
  "candidates": [
    {
      "id": "c1",
      "filename": "string",
      "candidateName": "string (from resume, or Candidate N if not found)",
      "score": 0,
      "summary": "string (one sentence: who they are and fit level)",
      "strengths": ["string", "string", "string"],
      "gaps": ["string", "string"],
      "recommendation": "Strong Fit"
    }
  ]
}
Scoring guide:
- Strong Fit (75-100): Meets 85%+ of requirements
- Moderate Fit (45-74): Meets 60-84% of requirements
- Not Fit (0-44): Meets less than 60%, significant gaps
recommendation must be exactly one of: "Strong Fit" | "Moderate Fit" | "Not Fit"`

    const userPrompt = `JOB DESCRIPTION:\n${jd.slice(0, 3000)}\n\n${candidateBlocks}`

    // Step 4: Call Groq
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      max_tokens: 2048,
      response_format: { type: 'json_object' },
    })

    const raw = completion.choices[0].message.content || '{}'

    let parsed: { jobTitle: string; candidates: CandidateResult[] }
    try {
      const clean = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim()
      parsed = JSON.parse(clean)
    } catch {
      console.error('Groq raw response:', raw)
      return NextResponse.json({ error: 'AI returned invalid response. Please try again.' }, { status: 500 })
    }

    if (!parsed.candidates || !Array.isArray(parsed.candidates)) {
      return NextResponse.json({ error: 'Unexpected AI response format.' }, { status: 500 })
    }

    // Step 5: Enrich and sort
    const enrichedResults: CandidateResult[] = parsed.candidates.map((c, i) => ({
      ...c,
      id: c.id || `c${i + 1}`,
      matchedKeywords: scoredResumes[i]?.matchedKeywords || [],
      missingKeywords: scoredResumes[i]?.missingKeywords || [],
      recommendation: c.recommendation as FitLabel,
    }))

    enrichedResults.sort((a, b) => b.score - a.score)

    const response: ScreeningResponse = {
      results: enrichedResults,
      jobTitle: parsed.jobTitle || 'Position',
    }

    return NextResponse.json(response)

  } catch (err: unknown) {
    console.error('Screening API error:', err)
    const msg = err instanceof Error ? err.message : 'Unknown error'

    if (msg.includes('API key') || msg.includes('401')) {
      return NextResponse.json(
        { error: 'Invalid or missing Groq API key. Check your .env.local file.' },
        { status: 401 }
      )
    }
    if (msg.includes('quota') || msg.includes('429') || msg.includes('rate')) {
      return NextResponse.json(
        { error: 'Groq rate limit hit. Wait a few seconds and try again.' },
        { status: 429 }
      )
    }

    return NextResponse.json({ error: `Screening failed: ${msg}` }, { status: 500 })
  }
}