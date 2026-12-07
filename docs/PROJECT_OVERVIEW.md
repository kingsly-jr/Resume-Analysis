# Zenyne TalentLens — Project Overview

## 1. Objectives

Provide recruiters with a fast, **stateless, database-free** Next.js web application to validate candidate resume PDFs, extract structured candidate information using Google Gemini, and manage temporary candidate profiles strictly in browser memory during an active session.

## 2. Target Users

- Technical and non-technical recruiters reviewing incoming PDF resumes during active screening sessions without storing candidate PII permanently.
- Hiring coordinators who want structured candidate extraction, manual correction, and temporary session comparison without any database or persistent client storage.

## 3. Functional Scope

1. **Resume Selection & Validation:** File picker and drag-and-drop via the browser File API with client and server validation (magic bytes, EOF marker, file size cap, SHA-256 in-session deduplication).
2. **AI Resume Analysis:** Stateless server-side Gemini integration via `@google/genai` extracting personal details, education, work experience, technical skills, projects, achievements, and experience summary.
3. **Temporary Session Management:** React `useState` session state holding candidate profiles, AI extractions, recruiter edits, statuses, and in-memory `File` references—wiped cleanly on refresh, tab close, or manual clear.
4. **Candidate Operations (Active Session):** Searchable dashboard, clean 8-section profile view with deterministic experience summary normalization, manual editing with provenance tracking, temporary Blob URL PDF preview, reanalysis, and removal.
5. **Responsive Sticky Navbar, Footer, Landing Overview & Dedicated Workspaces:** Sticky single-row header (`HeaderSlideTabs`) with a top-right mobile hamburger drawer (`< 768px`) and inline tablet/desktop (`>= 768px`) tabs (**Why Us**, **Resume Coach**, **AI Interview Process**, **FAQ**), paired with a clean `/` landing overview (`HomeLandingView`), dedicated interactive upload workspaces at `/resume-coach` and `/ai-interview-process`, magnetic liquid-fill action buttons (`MagneticLiquidButton`), and a multi-column `SiteFooter` linking to `/about`, `/privacy-policy`, `/terms`, and `/contact`.
6. **Interactive 5-Step AI Technical Interview Pipeline:** End-to-end dedicated routes (`/ai-interview-process` → `[id]/analysis` → `[id]/configure` → `[id]/interview` → `[id]/report`) combining resume extraction, technology/difficulty/duration configuration, Ready-gated hybrid text + voice interviewing (`POST /api/interview/start`, `POST /api/interview/turn` with stateless HMAC session enforcement), and 6-dimension performance evaluation (`POST /api/interview/report`) strictly in temporary React state.

## 4. Non-Functional Requirements

- **Security & Privacy:** `GEMINI_API_KEY` never leaves the server; PDFs are validated as untrusted inputs; AI responses are schema-validated; zero PII or resume data is logged, cached, or persisted.
- **Reliability:** Graceful handling of invalid/scanned PDFs, Gemini rate limits, network failures, and timeouts without corrupting active session records.
- **Maintainability:** Clear separation between UI (`src/components`), hooks/context (`src/hooks`, `src/context`), session/merge helpers (`src/lib/candidate`), validation (`src/lib/validation`), Route Handler boundary (`src/lib/server`, `src/app/api`), and server-only AI services (`src/services/server`).

## 5. Technology Choices & Constraints

- **Next.js App Router + TypeScript + Tailwind CSS + Bun** (`bun` only, never `npm`).
- **Google Gemini (`@google/genai`)** via stateless Next.js Route Handler API boundary.
- **React `useState` (Memory-Only)** — **no database, no IndexedDB, no `localStorage`/`sessionStorage`, no candidate cookies, no ORM, no separate backend**.

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [PRD.md](./PRD.md) for detailed specifications.
