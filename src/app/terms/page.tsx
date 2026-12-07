import type { Metadata } from "next";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";

export const metadata: Metadata = {
  title: "Terms of Use — Zenyne TalentLens",
  description:
    "Terms governing acceptable PDF uploads, AI-assisted candidate analysis, and stateless session usage on Zenyne TalentLens.",
};

const TERMS_SECTIONS = [
  {
    title: "1. Authorized Resume Uploads",
    body: "You confirm that you have permission to upload and analyze any PDF resume submitted through Zenyne TalentLens. Only valid .pdf documents up to 10 MB are accepted, and automated abuse is subject to sliding-window rate limiting.",
  },
  {
    title: "2. AI-Assisted Output & Verification",
    body: "Structured extractions, experience estimates, and diagnostic notes generated via Google Gemini are informational aids. You remain responsible for reviewing extracted fields and verifying details against the original resume PDF before making hiring or interview decisions.",
  },
  {
    title: "3. Stateless Session Responsibility",
    body: "Because Zenyne TalentLens intentionally stores no candidate history or database records, refreshing or closing the tab clears all session data permanently. Save or export any notes you wish to retain prior to leaving your session.",
  },
  {
    title: "4. Service Availability",
    body: "Zenyne TalentLens is provided as-is by Zenyne Labs. Upstream AI availability and network limits may affect analysis latency or throughput.",
  },
] as const;

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-4 sm:py-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Terms of Use
        </h1>
        <p className="text-sm text-neutral-400">
          Effective 2026 • Zenyne TalentLens (A Zenyne Labs product)
        </p>
      </header>

      <div className="space-y-4">
        {TERMS_SECTIONS.map((section) => (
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
          Open Resume Coach
        </MagneticLiquidButton>
      </div>
    </div>
  );
}
