# Zenyne TalentLens — System Architecture

Related documents: [AGENTS.md](../AGENTS.md) | [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | [DEVELOPMENT_GUIDELINES.md](./DEVELOPMENT_GUIDELINES.md)

---

## 1. High-Level Architecture

This project is a **stateless, database-free Next.js App Router full-stack application** written in TypeScript:
- **Client Layer (Browser):** React Client Components, browser File API, client PDF validation, and **React in-memory state (`useState`)** via `CandidateSessionContext`.
- **Server-Side API Boundary:** Stateless Next.js Route Handlers (`src/app/api/resumes/analyze/route.ts`, `src/app/api/interview/start/route.ts`, `src/app/api/interview/turn/route.ts`, `src/app/api/interview/tts/route.ts`, `src/app/api/interview/report/route.ts`) and server-only Gemini services (`src/services/server/`), paired with stateless HMAC-SHA256 session token validation (`src/lib/server/interview-session-token.ts`).

> **Explicit Architectural Boundary:** The Next.js Route Handler is a **secure stateless API boundary** for communicating with Google Gemini and protecting `GEMINI_API_KEY`. It is **not** a separate backend application, and the application uses **zero databases, zero IndexedDB, zero `localStorage`/`sessionStorage`, and zero persistent storage**.

---

## 2. Server vs. Client Component Responsibilities

- **Server Components (`src/app/layout.tsx`, `src/app/page.tsx`, `src/app/resume-coach/page.tsx`, `src/app/ai-interview-process/page.tsx`, `src/app/about/page.tsx`, `src/app/privacy-policy/page.tsx`, `src/app/terms/page.tsx`, `src/app/contact/page.tsx`):** Render SEO/Open Graph/Twitter metadata (`public/og-image.jpg`), sticky single-row header (`BrandLogo` + `Zenyne TalentLens` + responsive `HeaderSlideTabs`), landing overview (`HomeLandingView` on `/`), dedicated interactive pages (`/resume-coach` and `/ai-interview-process`), company/legal pages (`/about`, `/privacy-policy`, `/terms`, `/contact`), workspace container, and multi-column footer (`SiteFooter`) without shipping server secrets.
- **Client Components (`src/context/`, `src/hooks/`, `src/components/**`, `src/app/candidates/[id]/page.tsx`, `src/app/ai-interview-process/[id]/*/page.tsx`):** Manage sticky `HeaderSlideTabs` mobile hamburger (`< 768px`), inline tablet/desktop (`>= 768px`) scrollspy + smooth anchor pill navigation (`src/components/navigation/HeaderSlideTabs.tsx`), magnetic-pull + liquid-fill buttons (`src/components/ui/MagneticLiquidButton.tsx`), temporary `useState` session records (`CandidateSessionContext` + `InterviewSessionContext`), dedicated `SessionWorkspace` (`ResumeDropzone` + `CandidateDashboard`), 5-step interview UI (`InterviewStepStepper`, `InterviewConfigForm`, `VoiceInterviewStage` preserving unsent answers and separating retryable `504` `TIMEOUT` from `410` `SESSION_EXPIRED`, `PerformanceReportView`), shared `useCandidateAnalysis` transitions, `+` (`"Add more"`) action, `CircularBars` loading progress (`src/components/ui/CircularBars.tsx`), clean 8-section profile viewing, manual editing, and temporary `URL.createObjectURL` PDF previews.
- **Server-Only Modules (`src/services/server/**`, `src/app/api/resumes/analyze/route.ts`, `src/app/api/interview/turn/route.ts`, `src/app/api/interview/report/route.ts`):** Marked with `import 'server-only'` so Next.js fails the build immediately if a Client Component ever attempts to import them. Pure request validation/dispatch (`src/lib/server/analyze-handler.ts`, `src/lib/server/interview-handler.ts`) is injected into Route Handlers for clean testability.

---

## 3. In-Memory Session Architecture (`src/context/` & `src/lib/candidate/`)

`CandidateSessionProvider` and `InterviewSessionProvider` wrap the App Router tree in `src/app/layout.tsx` using pure React `useState`:
- Holds temporary `CandidateSessionRecord` objects (including `resumeFile: File`) alongside per-candidate `CandidateInterviewSession` objects (role/difficulty/duration config, voice transcript messages, timer state, and performance report).
- Preserves client-side navigation state across `/`, `/resume-coach`, `/ai-interview-process/*`, and `/candidates/[id]` without writing anything to disk, IndexedDB, `localStorage`, `sessionStorage`, or cookies.
- Automatically resets to empty on browser refresh or tab close.
- Revokes any temporary `URL.createObjectURL(file)` handles and releases microphone streams / `AudioContext` handles immediately when closed or unmounted.

---

## 4. Data Flows

### Phase 1: In-Memory Resume Selection & Validation
1. User drops/selects a PDF in `ResumeDropzone` via the browser File API.
2. `validatePdfFile()` verifies extension, MIME, size (`<= 10 MB`), `%PDF-` signature, `%%EOF` marker, and computes SHA-256.
3. `CandidateSessionContext` checks in-memory records for duplicate `sha256` and stores a `PENDING` `CandidateSessionRecord` in React `useState`.

### Phase 2: Stateless Resume Analysis Flow
1. Browser sets candidate status to `PROCESSING` via `useCandidateAnalysis` and POSTs `multipart/form-data` PDF to `/api/resumes/analyze`.
2. Route Handler (`src/app/api/resumes/analyze/route.ts` → `processAnalyzeRequest`) enforces sliding-window IP rate limits (`15` requests / 60s) and re-validates PDF bytes in memory (`Uint8Array`).
3. `gemini-resume-analyzer.ts` calls `@google/genai` (`gemini-3.5-flash-lite` primary with ordered fallback `gemini-3.1-flash-lite` filtered via `UNRELIABLE_GEMINI_MODELS` unless `GEMINI_ALLOW_UNRELIABLE_MODEL="true"`, bounded `16s` per-attempt timeout / `34s` total budget, `retryOptions: { attempts: 1 }`, bounded `503`/temporary `429` recovery honoring `Retry-After` without retrying quota exhaustion or timed-out attempts, `maxOutputTokens: 8192` with `MAX_TOKENS` truncation check, `temperature: 0`, `seed: 42`, and `REFERENCE_DATE` anchor; interactive interview & TTS calls use `12s` per-attempt / `28s` & `24s` total budgets, with `createGeminiTtsClient()` configured on `v1beta` for `speechConfig` and `maxDuration = 60` exported on API routes) using `process.env.GEMINI_API_KEY` with structured `responseSchema` and untrusted-input system instructions (no temp files, no server caching, no PII logging). Client fetch wrappers (`analyze-resume.ts`, `interview-client.ts`) enforce bounded timeouts and convert non-JSON `504`/`503` responses into clean retryable DTOs.
4. `parseGeminiResumeResponse` validates returned JSON with Zod (`ExtractedCandidateSchema` + `GeminiDiagnosticsSchema`), `normalizeExtractedCandidateExperience` deterministically computes non-overlapping work/internship experience totals from explicit dates, and the Route Handler returns a sanitized DTO with `Cache-Control: no-store`.
5. Browser updates the in-memory record with `aiAnalysis` + `aiAnalysisMeta` and sets status to `COMPLETED` (or `FAILED` on error, keeping the in-memory `File` and any prior recruiter edits intact).

### Phase 3: Candidate Dashboard, Provenance Merge & Temporary PDF Preview
1. `CandidateDashboard` filters active-session records via `filterSessionCandidates` (using `mergeCandidateProfile`) across merged/edited names, contact details, skills, education, work history, and file names.
2. `/candidates/[id]` reads the candidate from `CandidateSessionContext` (showing a clean session-reset fallback if refreshed or visited directly).
3. `mergeCandidateProfile` combines `aiAnalysis` and `recruiterCorrections` deterministically (handling intentional `null` clears) and reports `AI` vs. `Recruiter Edited` provenance; `computeCorrectionDiff` computes minimal overrides when saving in `CandidateEditForm`.
4. `ResumePreviewModal` creates a temporary `URL.createObjectURL` directly on iframe/anchor refs when opened and revokes it via `URL.revokeObjectURL` immediately on close or unmount.

---

## 5. Security Boundaries

- `GEMINI_API_KEY` is read strictly on the server from `process.env.GEMINI_API_KEY` inside `src/services/server/gemini-client.ts`.
- Server re-validates every uploaded file independently of client checks.
- Resume content is treated as untrusted input; system prompts instruct Gemini to ignore embedded instructions.
- `CandidateProfileView` sanitizes extracted LinkedIn/GitHub/Portfolio URLs to allow `http:` and `https:` protocols only.
- `rate-limiter.ts` enforces sliding-window IP rate limits on `/api/resumes/analyze`.
- `next.config.ts` disables `X-Powered-By` (`poweredByHeader: false`) and applies `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` (supporting same-origin `blob:` PDF preview frames), and `Referrer-Policy: strict-origin-when-cross-origin`.
- API responses include `Cache-Control: no-store` and expose only safe error codes and user-friendly messages—never keys, PII logs, or stack traces.
