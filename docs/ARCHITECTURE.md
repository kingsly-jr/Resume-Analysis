# System Architecture

Related documents: [AGENTS.md](../AGENTS.md) | [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | [DEVELOPMENT_GUIDELINES.md](./DEVELOPMENT_GUIDELINES.md)

---

## 1. High-Level Architecture

This project is a **stateless, database-free Next.js App Router full-stack application** written in TypeScript:
- **Client Layer (Browser):** React Client Components, browser File API, client PDF validation, and **React in-memory state (`useState`)** via `CandidateSessionContext`.
- **Server-Side API Boundary:** Stateless Next.js Route Handler (`src/app/api/resumes/analyze/route.ts`) and server-only Gemini service (`src/services/server/`).

> **Explicit Architectural Boundary:** The Next.js Route Handler is a **secure stateless API boundary** for communicating with Google Gemini and protecting `GEMINI_API_KEY`. It is **not** a separate backend application, and the application uses **zero databases, zero IndexedDB, zero `localStorage`/`sessionStorage`, and zero persistent storage**.

---

## 2. Server vs. Client Component Responsibilities

- **Server Components (`src/app/layout.tsx`, static shells):** Render layout shell and privacy notices without shipping server secrets.
- **Client Components (`src/context/`, `src/components/**`):** Manage temporary `useState` session records, file drag-and-drop, search/filtering, profile editing, and temporary `URL.createObjectURL` PDF previews.
- **Server-Only Modules (`src/services/server/**`):** Marked with `import 'server-only'` so Next.js fails the build immediately if a Client Component ever attempts to import them.

---

## 3. In-Memory Session Architecture (`src/context/` & `src/lib/candidate/`)

`CandidateSessionProvider` wraps the App Router tree in `src/app/layout.tsx` using `useState<CandidateSessionRecord[]>([])`:
- Holds temporary `CandidateSessionRecord` objects including the browser `File` reference (`resumeFile: File`).
- Preserves client-side navigation state across `/` and `/candidates/[id]` without writing anything to disk, IndexedDB, `localStorage`, `sessionStorage`, or cookies.
- Automatically resets to empty `[]` on browser refresh or tab close.
- Revokes any temporary `URL.createObjectURL(file)` handles immediately when previews close, candidates are removed, or the session unmounts.

---

## 4. Data Flows

### Phase 1: In-Memory Resume Selection & Validation
1. User drops/selects a PDF in `ResumeDropzone` via the browser File API.
2. `validatePdfFile()` verifies extension, MIME, size (`<= 10 MB`), `%PDF-` signature, `%%EOF` marker, and computes SHA-256.
3. `CandidateSessionContext` checks in-memory records for duplicate `sha256` and stores a `PENDING` `CandidateSessionRecord` in React `useState`.

### Phase 2: Stateless Resume Analysis Flow
1. Browser sets candidate status to `PROCESSING` in React state and POSTs `multipart/form-data` PDF to `/api/resumes/analyze`.
2. Route Handler enforces rate limits and re-validates PDF bytes in memory (`Uint8Array`).
3. `gemini-resume-analyzer.ts` calls `@google/genai` using `process.env.GEMINI_API_KEY` with structured JSON schema and untrusted-input system instructions (no temp files, no server caching, no PII logging).
4. Route Handler validates returned JSON with Zod and returns sanitized DTO with `Cache-Control: no-store`.
5. Browser updates the in-memory record with `aiAnalysis` + `aiAnalysisMeta` and sets status to `COMPLETED` (or `FAILED` on error, keeping the in-memory `File` and any prior recruiter edits intact).

---

## 5. Security Boundaries

- `GEMINI_API_KEY` is read strictly on the server from `process.env.GEMINI_API_KEY`.
- Server re-validates every uploaded file independently of client checks.
- Resume content is treated as untrusted input; system prompts instruct Gemini to ignore embedded instructions.
- API responses include `Cache-Control: no-store` and expose only safe error codes and user-friendly messages—never keys, PII logs, or stack traces.
