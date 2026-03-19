'use client'
import { useState, useCallback, useRef } from 'react'
import type { ScreeningResponse, CandidateResult, FitLabel } from '@/lib/types'
import { UploadCloud, FileText, X, Sparkles, ChevronDown, ChevronUp, Download, AlertCircle, CheckCircle2, MinusCircle, XCircle, Briefcase, Trophy } from 'lucide-react'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fitColor(fit: FitLabel) {
  if (fit === 'Strong Fit') return { bg: 'bg-emerald-pale/10', border: 'border-emerald-screen/30', text: 'text-emerald-light', dot: 'bg-emerald-light' }
  if (fit === 'Moderate Fit') return { bg: 'bg-amber-pale/10', border: 'border-amber-screen/30', text: 'text-amber-screen', dot: 'bg-amber-screen' }
  return { bg: 'bg-rose-pale/10', border: 'border-rose-screen/30', text: 'text-rose-screen', dot: 'bg-rose-screen' }
}

function fitIcon(fit: FitLabel) {
  if (fit === 'Strong Fit') return <CheckCircle2 size={14} />
  if (fit === 'Moderate Fit') return <MinusCircle size={14} />
  return <XCircle size={14} />
}

function scoreColor(score: number) {
  if (score >= 75) return 'bg-emerald-light'
  if (score >= 45) return 'bg-gold'
  return 'bg-rose-screen'
}

function rankMedal(rank: number) {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return `#${rank}`
}

function exportCSV(results: CandidateResult[], jobTitle: string) {
  const headers = ['Rank', 'Candidate', 'File', 'Score', 'Strengths', 'Gaps', 'Recommendation', 'Matched Keywords', 'Missing Keywords']
  const rows = results.map((r, i) => [
    i + 1,
    r.candidateName,
    r.filename,
    r.score,
    r.strengths.join(' | '),
    r.gaps.join(' | '),
    r.recommendation,
    r.matchedKeywords.join(', '),
    r.missingKeywords.join(', '),
  ])
  const csv = [headers, ...rows].map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `screening-${jobTitle.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreBar({ score, delay = 0 }: { score: number; delay?: number }) {
  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex-1 h-1.5 bg-ink-soft rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full score-bar-fill ${scoreColor(score)}`}
          style={{ '--target-w': `${score}%`, '--delay': `${delay}ms` } as React.CSSProperties}
        />
      </div>
      <span className="font-mono text-sm font-medium text-slate-light w-8 text-right">{score}</span>
    </div>
  )
}

function CandidateCard({ result, rank, delay }: { result: CandidateResult; rank: number; delay: number }) {
  const [expanded, setExpanded] = useState(false)
  const fit = fitColor(result.recommendation)

  return (
    <div
      className="animate-fade-up border border-slate-mid/20 rounded-xl overflow-hidden hover:border-gold/30 transition-all duration-300"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Card header */}
      <div
        className="flex items-start gap-4 p-5 cursor-pointer select-none"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Rank */}
        <div className="text-xl leading-none pt-0.5 flex-shrink-0 w-8 text-center">
          {rankMedal(rank)}
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="min-w-0">
              <p className="font-display text-lg text-slate-light leading-tight truncate">{result.candidateName}</p>
              <p className="text-xs text-slate-dark mt-0.5 truncate font-mono">{result.filename}</p>
            </div>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border flex-shrink-0 ${fit.bg} ${fit.border} ${fit.text}`}>
              {fitIcon(result.recommendation)}
              {result.recommendation}
            </div>
          </div>
          <p className="text-sm text-slate-dark mt-2 leading-relaxed line-clamp-2">{result.summary}</p>
          <div className="mt-3">
            <ScoreBar score={result.score} delay={delay + 300} />
          </div>
        </div>

        {/* Expand chevron */}
        <div className="flex-shrink-0 text-slate-dark pt-1">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-slate-mid/20 bg-ink-soft/40 p-5 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Strengths */}
            <div>
              <h4 className="text-xs font-medium text-gold uppercase tracking-widest mb-3">Key Strengths</h4>
              <ul className="space-y-2">
                {result.strengths.map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm text-slate-mid leading-relaxed">
                    <span className="text-emerald-light mt-0.5 flex-shrink-0">✦</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Gaps */}
            <div>
              <h4 className="text-xs font-medium text-rose-screen/80 uppercase tracking-widest mb-3">Key Gaps</h4>
              <ul className="space-y-2">
                {result.gaps.map((g, i) => (
                  <li key={i} className="flex gap-2 text-sm text-slate-mid leading-relaxed">
                    <span className="text-rose-screen/70 mt-0.5 flex-shrink-0">◆</span>
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Keywords */}
            {(result.matchedKeywords.length > 0 || result.missingKeywords.length > 0) && (
              <div className="md:col-span-2">
                <div className="gold-line mb-4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {result.matchedKeywords.length > 0 && (
                    <div>
                      <h4 className="text-xs text-emerald-light/70 uppercase tracking-widest mb-2">Matched Terms</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {result.matchedKeywords.slice(0, 12).map(k => (
                          <span key={k} className="text-xs px-2 py-0.5 rounded bg-emerald-screen/10 text-emerald-light/80 border border-emerald-screen/20 font-mono">{k}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.missingKeywords.length > 0 && (
                    <div>
                      <h4 className="text-xs text-rose-screen/70 uppercase tracking-widest mb-2">Missing Terms</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {result.missingKeywords.slice(0, 12).map(k => (
                          <span key={k} className="text-xs px-2 py-0.5 rounded bg-rose-screen/10 text-rose-screen/70 border border-rose-screen/20 font-mono">{k}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map(i => (
        <div key={i} className="border border-slate-mid/20 rounded-xl p-5 space-y-3" style={{ opacity: 1 - i * 0.25 }}>
          <div className="flex gap-4">
            <div className="shimmer-bg w-8 h-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="shimmer-bg h-5 w-40 rounded" />
              <div className="shimmer-bg h-3 w-24 rounded" />
              <div className="shimmer-bg h-3 w-full rounded mt-3" />
              <div className="shimmer-bg h-1.5 w-full rounded-full mt-2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [jd, setJd] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<ScreeningResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingStep, setLoadingStep] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  const LOADING_STEPS = [
    'Extracting text from resumes…',
    'Analysing keyword overlap…',
    'Running GPT-4 analysis…',
    'Generating fit recommendations…',
  ]

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles)
    const valid = arr.filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase()
      return ['pdf', 'docx', 'doc', 'txt'].includes(ext || '')
    })
    setFiles(prev => {
      const combined = [...prev, ...valid]
      const unique = combined.filter((f, i) => combined.findIndex(x => x.name === f.name) === i)
      return unique.slice(0, 10)
    })
  }, [])

  const removeFile = useCallback((name: string) => {
    setFiles(prev => prev.filter(f => f.name !== name))
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }, [addFiles])

  const handleSubmit = async () => {
    if (!jd.trim() || files.length === 0) return
    setLoading(true)
    setError(null)
    setResponse(null)
    setLoadingStep(0)

    // Cycle loading step text
    const interval = setInterval(() => {
      setLoadingStep(s => (s + 1) % LOADING_STEPS.length)
    }, 2200)

    try {
      const form = new FormData()
      form.append('jd', jd)
      files.forEach(f => form.append('resumes', f))

      const res = await fetch('/api/screen', { method: 'POST', body: form })
      const data = await res.json()

      if (!res.ok || data.error) {
        setError(data.error || 'Something went wrong.')
      } else {
        setResponse(data)
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      clearInterval(interval)
      setLoading(false)
    }
  }

  const canSubmit = jd.trim().length >= 20 && files.length > 0 && !loading

  // Stats
  const strongCount = response?.results.filter(r => r.recommendation === 'Strong Fit').length || 0
  const modCount = response?.results.filter(r => r.recommendation === 'Moderate Fit').length || 0
  const noCount = response?.results.filter(r => r.recommendation === 'Not Fit').length || 0
  const avgScore = response?.results.length
    ? Math.round(response.results.reduce((a, b) => a + b.score, 0) / response.results.length)
    : 0

  return (
    <main className="relative min-h-screen">
      {/* Background grid */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(#C9A84C 1px, transparent 1px), linear-gradient(90deg, #C9A84C 1px, transparent 1px)',
          backgroundSize: '80px 80px',
        }}
      />

      {/* Header */}
      <header className="relative z-10 border-b border-slate-mid/10 bg-ink/80 backdrop-blur-sm sticky top-0">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded bg-gold/20 border border-gold/40 flex items-center justify-center">
              <Briefcase size={14} className="text-gold" />
            </div>
            <span className="font-display text-lg text-slate-light tracking-tight">RecruitLens</span>
            <span className="hidden sm:block text-xs text-slate-dark font-mono border border-slate-mid/20 px-2 py-0.5 rounded">AI Screener</span>
          </div>
          <div className="text-xs text-slate-dark font-mono">GPT-4o-mini · Vercel Edge</div>
        </div>
      </header>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-12">

        {/* Hero */}
        <div className="text-center mb-14 animate-fade-up">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-gold/80 border border-gold/20 bg-gold/5 px-3 py-1.5 rounded-full mb-6">
            <Sparkles size={12} />
            Powered by GPT-4o-mini + TF-IDF scoring
          </div>
          <h1 className="font-display text-5xl sm:text-6xl text-slate-light leading-tight mb-4">
            Screen resumes.<br />
            <span className="text-gold">In seconds.</span>
          </h1>
          <p className="text-slate-dark text-lg max-w-xl mx-auto leading-relaxed">
            Upload up to 10 resumes and your job description. Get ranked candidates with match scores, strengths, gaps, and fit recommendations.
          </p>
        </div>

        {/* Input grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

          {/* JD Input */}
          <div className="animate-fade-up" style={{ animationDelay: '100ms' }}>
            <label className="block text-xs font-mono text-gold uppercase tracking-widest mb-3">
              Job Description
            </label>
            <div className="relative h-full">
              <textarea
                value={jd}
                onChange={e => setJd(e.target.value)}
                placeholder="Paste the full job description here — role requirements, responsibilities, must-have skills, experience level…"
                className="w-full h-64 bg-ink-soft border border-slate-mid/20 rounded-xl p-4 text-sm text-slate-light placeholder-slate-dark/50 resize-none focus:outline-none focus:border-gold/50 transition-colors duration-200 font-body leading-relaxed"
                disabled={loading}
              />
              <div className="absolute bottom-3 right-3 text-xs font-mono text-slate-dark">
                {jd.length} chars
              </div>
            </div>
          </div>

          {/* Resume Upload */}
          <div className="animate-fade-up" style={{ animationDelay: '180ms' }}>
            <label className="block text-xs font-mono text-gold uppercase tracking-widest mb-3">
              Resumes <span className="text-slate-dark normal-case">({files.length}/10 uploaded)</span>
            </label>

            {/* Drop zone */}
            <div
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
                dragging ? 'drop-zone-active' : 'border-slate-mid/20 hover:border-gold/30'
              } ${files.length >= 10 ? 'opacity-50 pointer-events-none' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud size={28} className="mx-auto mb-3 text-slate-dark" />
              <p className="text-sm text-slate-mid mb-1">Drop resumes here or <span className="text-gold">browse</span></p>
              <p className="text-xs text-slate-dark font-mono">PDF · DOCX · TXT · up to 10 files</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.doc,.txt"
                className="hidden"
                onChange={e => e.target.files && addFiles(e.target.files)}
                disabled={loading || files.length >= 10}
              />
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="mt-3 space-y-2 max-h-36 overflow-y-auto pr-1">
                {files.map((f, i) => (
                  <div
                    key={f.name}
                    className="flex items-center gap-2 bg-ink-soft border border-slate-mid/15 rounded-lg px-3 py-2 animate-slide-in"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <FileText size={13} className="text-gold/60 flex-shrink-0" />
                    <span className="text-xs text-slate-mid truncate flex-1 font-mono">{f.name}</span>
                    <span className="text-xs text-slate-dark flex-shrink-0">{(f.size / 1024).toFixed(0)}KB</span>
                    <button
                      onClick={e => { e.stopPropagation(); removeFile(f.name) }}
                      className="text-slate-dark hover:text-rose-screen transition-colors flex-shrink-0"
                      disabled={loading}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Submit button */}
        <div className="flex justify-center mb-12 animate-fade-up" style={{ animationDelay: '260ms' }}>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`relative flex items-center gap-2.5 px-8 py-3.5 rounded-xl font-medium text-sm transition-all duration-200 overflow-hidden ${
              canSubmit
                ? 'bg-gold text-ink hover:bg-gold-light shadow-[0_0_24px_rgba(201,168,76,0.25)] hover:shadow-[0_0_36px_rgba(201,168,76,0.4)]'
                : 'bg-ink-soft text-slate-dark border border-slate-mid/20 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <>
                <svg className="animate-spin-slow w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.3" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {LOADING_STEPS[loadingStep]}
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Screen {files.length > 0 ? `${files.length} Resume${files.length > 1 ? 's' : ''}` : 'Resumes'}
              </>
            )}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-8 flex items-start gap-3 bg-rose-screen/10 border border-rose-screen/30 rounded-xl p-4 text-sm text-rose-screen animate-fade-in">
            <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium mb-0.5">Screening failed</p>
              <p className="text-rose-screen/80">{error}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {response && (
          <div ref={resultsRef} className="animate-fade-up">
            {/* Results header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Trophy size={16} className="text-gold" />
                  <span className="text-xs font-mono text-gold uppercase tracking-widest">Results</span>
                </div>
                <h2 className="font-display text-3xl text-slate-light">
                  {response.jobTitle}
                </h2>
                <p className="text-sm text-slate-dark mt-1">
                  {response.results.length} candidate{response.results.length !== 1 ? 's' : ''} screened
                </p>
              </div>
              <button
                onClick={() => exportCSV(response.results, response.jobTitle)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gold/30 text-gold text-sm hover:bg-gold/10 transition-colors"
              >
                <Download size={14} />
                Export CSV
              </button>
            </div>

            {/* Summary stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {[
                { label: 'Avg Score', value: `${avgScore}`, sub: 'out of 100' },
                { label: 'Strong Fit', value: strongCount, sub: `candidate${strongCount !== 1 ? 's' : ''}`, color: 'text-emerald-light' },
                { label: 'Moderate Fit', value: modCount, sub: `candidate${modCount !== 1 ? 's' : ''}`, color: 'text-gold' },
                { label: 'Not Fit', value: noCount, sub: `candidate${noCount !== 1 ? 's' : ''}`, color: 'text-rose-screen' },
              ].map((stat, i) => (
                <div
                  key={stat.label}
                  className="bg-ink-soft border border-slate-mid/15 rounded-xl p-4 animate-fade-up"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <p className="text-xs font-mono text-slate-dark uppercase tracking-wider mb-1">{stat.label}</p>
                  <p className={`text-2xl font-display ${stat.color || 'text-slate-light'}`}>{stat.value}</p>
                  <p className="text-xs text-slate-dark mt-0.5">{stat.sub}</p>
                </div>
              ))}
            </div>

            {/* Candidate cards */}
            <div className="space-y-3">
              {response.results.map((result, i) => (
                <CandidateCard
                  key={result.id || i}
                  result={result}
                  rank={i + 1}
                  delay={i * 80}
                />
              ))}
            </div>

            {/* Footer note */}
            <div className="mt-10 text-center text-xs text-slate-dark font-mono border-t border-slate-mid/10 pt-6">
              Scores combine TF-IDF keyword overlap and GPT-4o-mini semantic analysis · Not a replacement for human judgment
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="animate-fade-in">
            <div className="text-center mb-6">
              <p className="text-sm text-gold font-mono">{LOADING_STEPS[loadingStep]}</p>
            </div>
            <LoadingSkeleton />
          </div>
        )}
      </div>
    </main>
  )
}
