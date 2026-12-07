import type { Metadata } from "next";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";

export const metadata: Metadata = {
  title: "Privacy Policy — Zenyne TalentLens",
  description:
    "How Zenyne TalentLens handles resume PDFs in temporary browser memory and stateless Google Gemini analysis without database storage.",
};

const PRIVACY_SECTIONS = [
  {
    title: "1. Temporary Browser Memory Only",
    body: "Zenyne TalentLens does not create user accounts and does not store candidate resumes or profiles in any database, IndexedDB, localStorage, sessionStorage, or persistent cookies. All selected PDF files, AI extractions, and manual edits stay solely in active browser memory (React state) and are erased automatically when you refresh or close the browser tab.",
  },
  {
    title: "2. On-Demand AI Analysis Transmission",
    body: "Selected PDF resumes remain strictly on your device until you explicitly click Analyze. When analysis is requested, the PDF is sent over HTTPS through our stateless Next.js Route Handler (/api/resumes/analyze) to Google Gemini using server-side credentials. Responses return with Cache-Control: no-store, without server temp-file writes, resume caching, or logging of personal information.",
  },
  {
    title: "3. Your Control During a Session",
    body: "You can preview your in-memory PDF via temporary browser object URLs, edit extracted fields manually without overwriting AI provenance, remove individual candidates, or clear the entire session at any moment.",
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-4 sm:py-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="text-sm text-neutral-400">
          Effective 2026 • Zenyne TalentLens (A Zenyne Labs product)
        </p>
      </header>

      <div className="space-y-4">
        {PRIVACY_SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6"
          >
            <h2 className="text-base font-semibold text-white">
              {section.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-300">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <div>
        <MagneticLiquidButton href="/resume-coach" variant="secondary">
          Back to Resume Coach
        </MagneticLiquidButton>
      </div>
    </div>
  );
}
