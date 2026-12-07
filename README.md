# Zenyne TalentLens

A **stateless, database-free** Next.js App Router full-stack AI resume analysis and candidate management application for recruiters to validate and upload candidate PDF resumes, analyze them securely with Google Gemini (`@google/genai`), and manage temporary candidate profiles in browser memory (`React useState`) during an active session.

> **Architecture Note:** There is **no database, no IndexedDB, no `localStorage`/`sessionStorage`, and no separate backend server**. Next.js Route Handlers act solely as a stateless server-side API boundary for Google Gemini requests, while candidate profiles and `File` references exist only in temporary application memory and clear automatically when you refresh or close the browser.

---

## Implemented Features & Routes

- **Global Sticky Header Navigation (`HeaderSlideTabs`):**
  - Sticky single-row header (`sticky top-0 z-40 bg-black/90 backdrop-blur-md`) keeping `Zenyne TalentLens` on the left with a responsive top-right hamburger drawer on mobile (`< 768px`) and inline sliding-pill navbar (`Why Us`, `Resume Coach`, `AI Interview Process`, `FAQ`) on tablet and desktop (`>= 768px`). Links target `/#why-us`, `/#resume-coach`, `/#ai-interview-process`, and `/#faq` with scrollspy active tracking (moving only on selection/scroll, never hover).
- **`/` (`HomeLandingView`):**
  - Clean landing page (no upload widget on `/`) presenting the interview-advantage Hero section (primary **`Resume Coach`** CTA → `/resume-coach`, secondary **`AI Interview`** CTA → `/ai-interview-process`), followed vertically by **`WhyUsSection`** (`#why-us` highlighting platform advantages), **`ResumeCoachSection`** (`#resume-coach`), **`AiInterviewProcessSection`** (`#ai-interview-process`), and **`FaqSection`** (`#faq`).
- **`/resume-coach` & `/ai-interview-process` (`SessionWorkspace` + 5-Step Voice Interview):**
  - `/resume-coach`: Dedicated interactive recruiter/coach workspace hosting the centered (`max-w-2xl`) Arc-style **`ResumeDropzone`** (`#resume-upload`) and **`CandidateDashboard`** backed by shared `CandidateSessionContext` React `useState` memory—supporting drag-and-drop, file picker, clipboard paste, multiple PDFs with client + server validation (`.pdf`, MIME, 10 MB cap, `%PDF-`/`%%EOF`, SHA-256 deduplication), **`CircularBars`** pulsing ring progress, live search/filter, and the **`+`** (`"Add more"`) button.
  - `/ai-interview-process`: Full 5-step interactive workflow backed by `InterviewSessionContext` (React `useState`) and stateless HMAC-signed session tokens (`interviewToken`):
    - **Step 1 (`/ai-interview-process`):** Upload resume PDF and click **`Analyze Resume`** to advance directly to Step 2.
    - **Step 2 (`/ai-interview-process/[id]/analysis`):** Shows live extraction status and full structured details (`CandidateProfileView`), plus **`Next Step: Interview Configuration`**.
    - **Step 3 (`/ai-interview-process/[id]/configure`):** Select target role, resume-extracted focus technologies, difficulty (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`), duration (`5` / `15` / `30` / `45` min), and female Gemini interviewer voice (`Kore` default, or `Aoede`, `Zephyr`, `Leda`); configuration locks automatically while an interview is active.
    - **Step 4 (`/ai-interview-process/[id]/interview`):** Opens in a **"Ready to Start"** lobby (no auto-start spinner), then launches via `POST /api/interview/start` with Maya (AI Technical Interviewer), hybrid multiline text + optional microphone (`SpeechRecognition` + `AudioContext`), server-synthesized Gemini female voice playback via `POST /api/interview/tts` (`v1beta` `speechConfig` with `Audio` Blob URL cleanup and browser fallback), silent per-answer evaluation + dynamic follow-ups via `POST /api/interview/turn`, preserved answer draft + instant retry on transient `504` timeouts (separating retryable `TIMEOUT` from `410` `SESSION_EXPIRED`), server-verified duration timer, and Exit/Completion flow.
    - **Step 5 (`/ai-interview-process/[id]/report`):** Structured 6-dimension technical scores, question-by-question answer review with suggested improved answers, learning resources, suggested next difficulty, and improvement roadmap via `POST /api/interview/report`.
- **Footer, Info Pages & Button Motion (`SiteFooter`, `MagneticLiquidButton`):**
  - Multi-column footer (`src/components/layout/SiteFooter.tsx`) with `BrandLogo`, social links (Instagram & GitHub for Zenyne Labs), **Quick Links** & **Company** columns (`/about`, `/privacy-policy`, `/terms`, `/contact`), and bottom copyright bar (`© 2026 Zenyne TalentLens. All rights reserved.` / `A Zenyne Labs product`), alongside magnetic-pull and liquid-fill button animations (`src/components/ui/MagneticLiquidButton.tsx`) across primary CTAs and analyze actions.
- **`/candidates/[id]` (`CandidateDetailPage`):**
  - **8-Section Candidate Profile View (`CandidateProfileView`):** Personal info (with `http`/`https`-only link sanitization), education, work experience, technical skills, projects, achievements, experience summary (deterministically normalized by `experience-normalizer.ts`), and resume details (`File Name`, `File Size`, `Preview / Download PDF`—omitting internal hashes/model/storage clutter), plus `AI Extracted` vs. `Recruiter Edited` provenance labels, failure/scan notices when applicable, and original AI comparison toggle when edits exist.
  - **Manual Profile Editor (`CandidateEditForm`):** Edit all 7 candidate sections in memory while keeping `aiAnalysis` and `recruiterCorrections` separate so reanalysis never overwrites manual edits, plus a reset-to-AI action.
  - **Temporary PDF Preview (`ResumePreviewModal`):** Preview and download the in-memory PDF via temporary `URL.createObjectURL` handles that revoke immediately on close/unmount.
- **`POST /api/resumes/analyze`:**
  - Stateless server-only `@google/genai` integration (`gemini-3.5-flash-lite` primary with ordered fallback `gemini-3.1-flash-lite`; known stalling models filtered via `UNRELIABLE_GEMINI_MODELS` unless `GEMINI_ALLOW_UNRELIABLE_MODEL="true"`), SDK retries disabled (`retryOptions: { attempts: 1 }`), bounded overload recovery for temporary `503`/rate-limit `429` errors honoring `Retry-After` (never retrying quota exhaustion or timed-out requests), `maxOutputTokens: 8192` with `MAX_TOKENS` truncation detection, deterministic `temperature: 0` + `seed: 42` + date-anchored extraction (`normalizeExtractedCandidateExperience`), Zod validation, prompt-injection defense, sliding-window IP rate limiting, `maxDuration = 60`, and `Cache-Control: no-store`.
- **Security Headers & Verification:**
  - Configured `next.config.ts` with `poweredByHeader: false`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: strict-origin-when-cross-origin`.
  - Covered by automated unit, Route Handler, schema, provenance, and edge-case tests (`bun test`).

---

## Technology Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 6
- **Styling:** Tailwind CSS v4 (high-contrast black `#000000` background with crisp white `#ffffff` foreground, responsive across mobile `320px+`, tablet, and desktop viewports)
- **Runtime & Package Manager:** Bun (`bun`, never `npm`)
- **AI SDK & Validation:** `@google/genai` (server-only) + `zod`
- **Icons & Motion:** `lucide-react` (minimal functional icons only) + `motion` (`motion/react` for `ResumeDropzone` and `CircularBars`)
- **State Management:** React `useState` / Context (`CandidateSessionContext` — in-memory only, zero persistence)

---

## Prerequisites

- [Bun](https://bun.sh/) v1.3+ (verified on v1.4.4)
- A Google Gemini API key from Google AI Studio (`GEMINI_API_KEY` in `.env.local`)

---

## Installation & Setup

1. Install dependencies using Bun:
   ```bash
   bun install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` and set your server-side API key:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   ```
   Never commit `.env.local` or expose `GEMINI_API_KEY` with a `NEXT_PUBLIC_` prefix.

---

## Development, Test & Build Commands

Always run project scripts with **Bun**:

```bash
# Start local development server
bun run dev

# Run TypeScript type check
bun run typecheck

# Run ESLint
bun run lint

# Run unit & integration tests
bun test

# Build for production
bun run build

# Start production server
bun run start
```

---

## Data Lifecycle & Privacy Notice

- **Stateless Memory-Only Session:** Candidate profiles, extracted AI details, manual edits, and selected `File` references exist **only in temporary React application memory** for your current session. Refreshing or closing the browser clears all candidate data immediately, and nothing is written to IndexedDB, `localStorage`, `sessionStorage`, cookies, or any database.
- **Gemini Processing Disclosure:** Uploaded resumes stay in memory until you request AI analysis. When analysis is triggered, the PDF is sent to the stateless Next.js Route Handler (`/api/resumes/analyze`), which securely transmits it to Google Gemini for structured extraction without logging or caching resume data on the server.

---

## Documentation

- [AGENTS.md](./AGENTS.md) — Agent rules, boundaries, and change-impact workflow
- [docs/PROJECT_OVERVIEW.md](./docs/PROJECT_OVERVIEW.md) — Objectives, scope, and stateless constraints
- [docs/PRD.md](./docs/PRD.md) — Product & functional requirements
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Technical architecture & data flows
- [docs/DEVELOPMENT_GUIDELINES.md](./docs/DEVELOPMENT_GUIDELINES.md) — Coding, testing, and maintenance standards

---

## Deployment

Deploy on any Next.js-compatible Node/Bun hosting platform (such as Vercel or a self-hosted Next.js server):

1. Set the `GEMINI_API_KEY` environment variable in your hosting provider's server-side secrets.
2. Build with `bun run build` and start with `bun run start`.
3. Note serverless request body limits on some hosting providers (for example, 4.5 MB on standard serverless tiers) if deploying large PDF uploads.
