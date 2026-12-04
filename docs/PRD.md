# Zenyne TalentLens — Product Requirements Document (PRD)

Related documents: [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [DEVELOPMENT_GUIDELINES.md](./DEVELOPMENT_GUIDELINES.md)

---

## 1. User Workflows

1. **Navigate Sticky Header Sections (`HeaderSlideTabs`):** Sticky top header keeps `Zenyne TalentLens` and the 4 navbar tabs (**How It Works**, **Resume Coach**, **AI Interview Process**, **FAQ**) visible on scroll. Clicking a tab on `/` smooth-scrolls to `#how-it-works`, `#resume-coach`, `#ai-interview-process`, or `#faq` (with scrollspy tracking active sections during scroll, never moving the pill on hover), and clicking from `/candidates/[id]` navigates back to `/#...` while keeping in-memory candidate session state intact.
2. **Select & Validate Resume:** Visitor sees the interview-advantage hero section (`Start Free Interview` / `Explore Features`), centered (`max-w-2xl`) file dropzone (`#resume-upload`), and all 4 scrollable home sections below, selects/drops/pastes one or more PDF resumes via the File API → client validates format, magic bytes, EOF marker, and size (<= 10 MB) → visitor removes/queues/analyzes staged files → hero and dropzone collapse cleanly after adding resumes, revealing the full-width dashboard with a **`+`** (`"Add more"`) button to add more resumes anytime.
3. **Analyze Resume with Gemini:** Recruiter initiates analysis → status updates to `PROCESSING` with a **`CircularBars`** circular progress indicator → PDF is posted to `/api/resumes/analyze` → Gemini extracts structured data → validated JSON is stored in React state (`COMPLETED`) or error details are recorded (`FAILED`) with 1-click retry.
4. **Manage Session Candidates (Phase 3):** Recruiter searches/filters active-session candidates on the dashboard → opens `/candidates/[id]` → reviews 9 profile sections, previews original PDF via temporary revoked Blob URL, edits fields manually while preserving original AI extraction, reanalyzes from the in-memory `File` without losing manual edits, or removes candidate / clears entire session.
5. **Session Termination:** Refreshing or closing the browser clears all candidate profiles and `File` references immediately.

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
- **Phase 3:** Full session dashboard, 9-section profile, manual edit preservation across reanalysis, temporary PDF preview, candidate removal & clear session.
- **Phase 4:** Zero-persistence & security audit, edge-case reliability, performance review, and passing `typecheck`, `lint`, `test`, and `build`.
