# Zenyne TalentLens

A **stateless, database-free** Next.js App Router full-stack AI resume analysis and candidate management application for recruiters to validate and upload candidate PDF resumes, analyze them securely with Google Gemini (`@google/genai`), and manage temporary candidate profiles in browser memory (`React useState`) during an active session.

> **Architecture Note:** There is **no database, no IndexedDB, no `localStorage`/`sessionStorage`, and no separate backend server**. Next.js Route Handlers act solely as a stateless server-side API boundary for Google Gemini requests, while candidate profiles and `File` references exist only in temporary application memory and clear automatically when you refresh or close the browser.

---

## Implemented Features & Routes

- **Global Sticky Header Navigation (`HeaderSlideTabs`):**
  - Sticky header (`sticky top-0 z-40 bg-black/90 backdrop-blur-md`) keeping the `Zenyne TalentLens` wordmark and sliding-pill navbar (`How It Works`, `Resume Coach`, `AI Interview Process`, `FAQ`) visible while scrolling. Links target `/#how-it-works`, `/#resume-coach`, `/#ai-interview-process`, and `/#faq` with smooth home scrolling and `IntersectionObserver` scrollspy tracking (moving only on selection/scroll, never hover), while preserving active in-memory session state across navigation.
- **`/` (`SessionWorkspace`):**
  - **Hero, Centered PDF Dropzone (`ResumeDropzone`) & Scrollable Landing Sections:** Displays the interview-advantage hero headline (`"Turn Your Resume Into Your Next Interview Advantage."`), subheadline, monochrome highlights (`AI Resume Analysis · Personalized Interviews · Instant Feedback`), `Start Free Interview` / `Explore Features` actions, and centered (`max-w-2xl`) Arc-style file dropzone (`#resume-upload`), followed vertically by all four reusable navbar sections (`HowItWorksSection`, `ResumeCoachSection`, `AiInterviewProcessSection`, `FaqSection`). Hero and dropzone collapse cleanly once resumes are staged, with the dashboard **`+`** (`"Add more"`) button to add more resumes anytime.
  - **Temporary Candidate Dashboard (`CandidateDashboard`):** Appears full-width once candidates are added in React `useState` (`CandidateSessionContext`) with **`CircularBars`** pulsing ring progress during analysis, live search, status filter (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`), confirmation-gated candidate removal, and confirmation-gated session reset.
- **`/how-it-works`, `/resume-coach`, `/ai-interview-process`, `/faq`:**
  - Dedicated routes reusing the same landing section components (`HowItWorksSection`, `ResumeCoachSection`, `AiInterviewProcessSection`, `FaqSection`) with quick return links back to `/#resume-upload`.
- **`/candidates/[id]` (`CandidateDetailPage`):**
  - **9-Section Profile View (`CandidateProfileView`):** Personal info (with `http`/`https`-only link sanitization), education, work experience, technical skills, projects, achievements, experience summary, resume details, and AI analysis diagnostics/warnings—with `AI Extracted` vs. `Recruiter Edited` provenance labels and original AI comparison toggle.
  - **Manual Profile Editor (`CandidateEditForm`):** Edit all 7 candidate sections in memory while keeping `aiAnalysis` and `recruiterCorrections` separate so reanalysis never overwrites manual edits, plus a reset-to-AI action.
  - **Temporary PDF Preview (`ResumePreviewModal`):** Preview and download the in-memory PDF via temporary `URL.createObjectURL` handles that revoke immediately on close/unmount.
- **`POST /api/resumes/analyze`:**
  - Stateless server-only `@google/genai` integration (`gemini-3.5-flash-lite` primary with ordered fallbacks `gemini-3.1-flash-lite`, `gemini-3.5-flash`, `gemini-3.8-flash`, configurable via `GEMINI_MODEL`) with Zod output validation, prompt-injection defense, sliding-window IP rate limiting, and `Cache-Control: no-store`.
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
