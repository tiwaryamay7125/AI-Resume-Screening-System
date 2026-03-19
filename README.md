# RecruitLens — AI Resume Screener

Screen multiple resumes against a job description in seconds. Get ranked candidates with:
- **Match score** (0–100)
- **Candidate ranking**
- **Key strengths** (3 points)
- **Key gaps** (2 points)
- **Fit recommendation**: Strong Fit / Moderate Fit / Not Fit
- **Keyword match/gap analysis**
- **CSV export**

**Stack**: Next.js 14 · TypeScript · Tailwind CSS · GPT-4o-mini · unpdf · mammoth · Vercel

---

## 🚀 Deploy to Vercel (3 steps)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
gh repo create resume-screener --public --push
# Or: git remote add origin https://github.com/YOUR_USER/resume-screener.git && git push -u origin main
```

### 2. Import to Vercel
1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repo
3. Framework preset: **Next.js** (auto-detected)
4. Add environment variable:
   - **Key**: `OPENAI_API_KEY`
   - **Value**: `sk-...your-key...`
5. Click **Deploy**

### 3. Done ✅
Your app is live at `https://resume-screener-xxx.vercel.app`

---

## 💻 Local Development

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env.local
# Edit .env.local and add your OpenAI API key

# 3. Run dev server
npm run dev
# Open http://localhost:3000
```

---

## 🔑 Getting an OpenAI API Key

1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create a new secret key
3. Add it to `.env.local` (local) or Vercel environment variables (production)

**Cost**: GPT-4o-mini is very cheap. Screening 10 resumes costs ~$0.01–0.03.

---

## 📁 Project Structure

```
resume-screener/
├── app/
│   ├── api/screen/route.ts   # API endpoint — extraction + GPT analysis
│   ├── layout.tsx            # Root layout + fonts
│   ├── page.tsx              # Full UI (upload, form, results)
│   └── globals.css           # Global styles
├── lib/
│   ├── extractText.ts        # PDF (unpdf) + DOCX (mammoth) extraction
│   ├── scorer.ts             # TF-IDF cosine similarity + keyword overlap
│   └── types.ts              # TypeScript interfaces
├── next.config.js
├── tailwind.config.js
└── package.json
```

---

## 🛠️ How It Works

1. **Text extraction**: PDFs parsed via `unpdf` (serverless PDF.js build, no binary deps). DOCX via `mammoth`.
2. **Pre-scoring**: TF-IDF cosine similarity + keyword overlap gives a base score per resume.
3. **GPT analysis**: All resumes + base scores sent to GPT-4o-mini in one batched prompt. Returns structured JSON with refined scores, strengths, gaps, candidate name, and fit recommendation.
4. **Ranking**: Results sorted by score descending.
5. **Export**: CSV download with all fields.

---

## ⚙️ Supported File Types
- `.pdf` — text-based PDFs (not scanned/image-only)
- `.docx` / `.doc` — Microsoft Word
- `.txt` — plain text

## Limits
- Max 10 resumes per batch
- Max 60 second serverless timeout (Vercel Hobby: 10s on Edge — use Node.js runtime as configured)

---

## Troubleshooting

**"Invalid or missing OpenAI API key"** — Check your `OPENAI_API_KEY` in Vercel environment variables. Redeploy after adding it.

**"Could not extract text from PDF"** — The PDF may be scanned/image-based. Convert to text-based PDF or use DOCX instead.

**Timeout on Vercel Hobby** — Hobby plan has 10s max on serverless. Upgrade to Pro for 60s, or reduce batch size to 5 resumes.
