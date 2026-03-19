// lib/types.ts

export type FitLabel = 'Strong Fit' | 'Moderate Fit' | 'Not Fit'

export interface CandidateResult {
  id: string
  filename: string
  candidateName: string
  score: number           // 0–100
  strengths: string[]     // 2–3 bullet points
  gaps: string[]          // 2–3 bullet points
  recommendation: FitLabel
  matchedKeywords: string[]
  missingKeywords: string[]
  summary: string         // one-line AI summary
}

export interface ScreeningRequest {
  jd: string
  resumes: {
    filename: string
    text: string
    baseScore: number
    matchedKeywords: string[]
    missingKeywords: string[]
  }[]
}

export interface ScreeningResponse {
  results: CandidateResult[]
  jobTitle: string        // AI-extracted from JD
  error?: string
}
