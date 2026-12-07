# Zenyne TalentLens — Development Guidelines

Related documents: [AGENTS.md](../AGENTS.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [PRD.md](./PRD.md)

---

## 1. Toolchain & Package Rules

- **Always use `bun` / `bunx`. Never use `npm` or `npx`.**
- `package.json` scripts invoke local binaries directly via `./node_modules/...`.
- Inspect `package.json` before adding any package; avoid unnecessary dependencies.

---

## 2. TypeScript & Code Organization

- Enable strict TypeScript (`strict: true`); avoid `any` (use `unknown` and narrow explicitly).
- Keep concerns strictly separated:
  - `src/types/` — Shared domain & API DTO interfaces.
  - `src/lib/config/` — Centralized AI model, timeout, and upload size constants.
  - `src/lib/validation/` — Pure PDF and Zod schema validation shared by client & server.
  - `src/lib/candidate/` — Pure in-memory session state transitions, AI/recruiter profile merging, and deterministic experience normalization (`session-helpers.ts`, `merge-profile.ts`, `experience-normalizer.ts`).
  - `src/lib/server/` — Pure Route Handler request validation/orchestration (`analyze-handler.ts`).
  - `src/context/` — React `useState` session provider (`CandidateSessionContext`).
  - `src/hooks/` — Shared client orchestration hooks (`useCandidateAnalysis.ts`).
  - `src/services/client/` — Browser API client (`analyze-resume.ts`).
  - `src/services/server/` — `'server-only'` Gemini SDK integration and rate limiting.
  - `src/components/` — Focused, small UI components (`ui/CircularBars.tsx`, `landing/`, `upload/`, `dashboard/`, `candidate/`).

---

## 3. UI, Responsiveness & Icon Restraint

- **Responsive Across All Devices:** Ensure all layouts, forms, modals, dropzones, and dashboards work cleanly from `320px` mobile screens through tablet (`640px+`) and desktop (`1024px+`) with zero horizontal overflow, stacked mobile controls, and touch-friendly tap targets.
- Use standard functional icons sparingly where they clarify an action (upload, file, warning, remove). Never clutter interfaces with decorative sparkles icons, unnecessary symbols, or excessive pill styling.

---

## 4. Stateless & Memory-Safety Standards

- **Never** import or call `indexedDB`, `localStorage`, `sessionStorage`, or persistence cookies for candidate data.
- Never log resume contents, extracted candidate PII, or `GEMINI_API_KEY`.
- Always revoke `URL.createObjectURL` handles when closing previews, removing candidates, or clearing the session.
- Never silently swallow validation or API errors; surface clear, actionable messages in UI states.

---

## 5. Change-Impact & Regression-Safety Workflow

Before implementing any new feature or fixing any bug:
1. **Reproduce & Pinpoint Layer:** Identify exact layer(s) impacted.
2. **Trace Callers & Dependencies:** Search all imports, types, and `CandidateSessionContext` consumers across `src/`.
3. **Verify Contracts:** Ensure TypeScript types, Zod schemas, API DTOs, and `CandidateSessionRecord` shapes stay consistent.
4. **Minimal Blast Radius:** List exact files to change and confirm unrelated workflows stay untouched.
5. **Protect Invariants:** Keep `GEMINI_API_KEY` server-only, zero persistence, dual client+server PDF validation, untrusted-input prompt guards, and separate `aiAnalysis` vs. `recruiterCorrections`.
6. **Verify:** Run `bun run typecheck`, `bun run lint`, `bun test`, and `bun run build`.
7. **Update Corresponding `.md` Files & Sync Git:** Update all affected documentation (`README.md`, `docs/*`, and `AGENTS.md` when rules change) so documentation accurately matches the implemented features before committing and pushing to `main` (within `e:\Resume Analysis` only).

---

## 6. Testing & Performance Standards

- Test runner: `bun test` (unit, schema, provenance, Route Handler, and edge-case tests in `tests/`).
- Every PDF validation rule, session helper, merge/provenance helper, schema parser, rate-limiter path, and Route Handler error path must have automated tests.
- Memoize derived session lists and merged candidate summaries (`useMemo` in `CandidateDashboard.tsx`) to avoid unnecessary recomputation on search/filter interactions.
