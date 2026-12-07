# Zenyne TalentLens — Product Requirements Document (PRD)

Related documents: [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [DEVELOPMENT_GUIDELINES.md](./DEVELOPMENT_GUIDELINES.md)

---

## 1. User Workflows

1. **Navigate Responsive Sticky Header (`HeaderSlideTabs`):** Sticky single-row header keeps `Zenyne TalentLens` visible on scroll with a top-right hamburger drawer on mobile (`< 768px`) and inline sliding-pill tabs (**Why Us**, **Resume Coach**, **AI Interview Process**, **FAQ**) aligned straight beside the brand name on tablet and desktop (`>= 768px`). Clicking items on `/` smooth-scrolls to `#why-us`, `#resume-coach`, `#ai-interview-process`, or `#faq`; clicking from other routes returns to `/#...` while keeping in-memory candidate session state intact.
2. **Explore Home Overview & Launch Workspace (`/` → `/resume-coach` or `/ai-interview-process`):** Home `/` shows the interview-advantage hero (**`Resume Coach`** primary CTA → `/resume-coach`, **`AI Interview`** secondary CTA → `/ai-interview-process`), **Why Us** (platform advantages), **Resume Coach** overview, **AI Interview Process** 5-step flow, and **FAQ**. Uploading PDFs happens cleanly inside the dedicated `/resume-coach` and `/ai-interview-process` workspaces (`SessionWorkspace`), where client validation, SHA-256 deduplication, and `CandidateDashboard` with `+` (`"Add more"`) operate in React `useState`.
3. **Analyze Resume & Run 5-Step AI Interview Process:**
   - **Step 1 (`/ai-interview-process`):** Upload PDF and click `Analyze Resume` → starts `/api/resumes/analyze` and routes to `/ai-interview-process/[id]/analysis`.
   - **Step 2 (`/ai-interview-process/[id]/analysis`):** Displays full extracted resume details (`CandidateProfileView`) and **`Next Step: Interview Configuration`**.
   - **Step 3 (`/ai-interview-process/[id]/configure`):** Select target role, resume-extracted technologies, difficulty (`BEGINNER`/`INTERMEDIATE`/`ADVANCED`), duration (`5`/`15`/`30`/`45` min), and female Gemini voice (`Kore`, `Aoede`, `Zephyr`, `Leda`) in `InterviewSessionContext` (locked once interview becomes active).
   - **Step 4 (`/ai-interview-process/[id]/interview`):** Displays a Ready confirmation screen first, then runs `POST /api/interview/start` + `POST /api/interview/turn` + `POST /api/interview/tts` (`v1beta` female Gemini TTS audio with `Audio` Blob URL cleanup & fallback) with HMAC-signed server time validation (`410 SESSION_EXPIRED` on timer expiry vs. retryable `504 TIMEOUT` keeping the answer draft & active session intact), hybrid multiline text + optional voice microphone, silent per-answer grading, and Exit / Completion transition into **`View Result: Performance Report`**.
   - **Step 5 (`/ai-interview-process/[id]/report`):** Displays 6-dimension technical scores, full question-by-question answer review + suggested improved answers, learning recommendations, suggested next difficulty, and improvement roadmap via `POST /api/interview/report`.
4. **Manage Session Candidates (Phase 3):** Recruiter searches/filters active-session candidates on the dashboard → opens `/candidates/[id]` → reviews clean 8-section profile (omitting internal hash/model clutter), previews original PDF via temporary revoked Blob URL, edits fields manually while preserving original AI extraction, reanalyzes from the in-memory `File` without losing manual edits, returns to `/resume-coach`, or removes candidate / clears entire session.
5. **Footer & Info Pages (`SiteFooter`):** Multi-column footer provides `Quick Links` (`Home`, `Resume Coach`, `AI Interview Process`, `Why Us`, `FAQ`), `Company` (`/about`, `/privacy-policy`, `/terms`, `/contact`), and Zenyne Labs social channels.
6. **Session Termination:** Refreshing or closing the browser clears all candidate profiles and `File` references immediately.

---

## 2. Functional Requirements

### Resume Validation
- Accept `.pdf` files up to **10 MB** (`> 0` bytes).
- Validate extension, MIME type, `%PDF-` header signature, and `%%EOF` structure on both client and server.
- Detect duplicate PDF uploads within the active session using SHA-256 content hashes.

### AI Structured Extraction (Phase 2)
Extract without fabricating missing details:
- **Personal Information:** full name, email, phone, location, LinkedIn, GitHub, portfolio/website.
- **Education:** degree, institution, field of study, graduation year/duration, CGPA/GPA/percentage.
- **Work Experience:** company, job title, duration, start/end dates, responsibilities, achievements, total years estimate.
- **Technical Skills:** programming languages, frameworks, libraries, databases, developer tools, platforms/technologies.
- **Projects:** name, description, technologies, responsibilities, achievements.
- **Achievements:** certifications, awards, publications, recognitions, other.
- **Experience Summary:** total professional experience, relevant experience, fresher vs. experienced classification.

### Temporary Candidate Management & Corrections (Phase 3)
- Search by merged/edited name, email, phone, location, skills, education, work history, or filename; filter by `AnalysisStatus`.
- Preserve `aiAnalysis` and `recruiterCorrections` separately in React state with `AI Extracted` vs. `Recruiter Edited` provenance and an option to compare or reset manual edits.
- Preview and download the in-memory PDF via temporary Blob URLs revoked on close/unmount.
- Remove individual candidates (confirmation-gated) or clear all session candidates cleanly.

---

## 3. Error Scenarios & Handling

- **Invalid/Empty/Corrupted/Oversized PDF:** Rejected immediately with actionable validation message before adding to session or calling AI.
- **Duplicate PDF in Session:** Prevent silent duplicate session entries; notify recruiter clearly.
- **Gemini Rate Limit / Network / Timeout / Invalid JSON:** Status set to `FAILED`, original in-memory `File` and prior recruiter edits preserved, retryable error message shown.
- **Scanned/Unreadable PDF:** Flagged cleanly instead of fabricating candidate details.
- **Direct Visit After Refresh (`/candidates/[id]`):** Gracefully displays session-cleared notice with navigation back to `/`.

---

## 4. Phase Acceptance Criteria

Acceptance criteria are enforced phase-by-phase per [AGENTS.md](../AGENTS.md):
- **Phase 1:** Valid PDF selection/drag-drop, invalid rejection, clear/replace, temporary in-memory session list clearing on browser refresh.
- **Phase 2:** Stateless server-only Gemini analysis, validated structured output, status transitions, zero data loss on failure.
- **Phase 3:** Full session dashboard, clean 8-section profile, manual edit preservation across reanalysis, temporary PDF preview, candidate removal & clear session.
- **Phase 4:** Zero-persistence & security audit, edge-case reliability, performance review, and passing `typecheck`, `lint`, `test`, and `build`.
