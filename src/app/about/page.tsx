import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";

export const metadata: Metadata = {
  title: "About — Zenyne TalentLens",
  description:
    "Learn about Zenyne TalentLens, a stateless AI resume analysis and interview readiness platform built by Zenyne Labs.",
};

const PRINCIPLES = [
  {
    title: "Built for Fast Resume Clarity",
    description:
      "Zenyne TalentLens transforms raw multi-page PDF resumes into organized skills, education, work experience, project highlights, and experience-level summaries in seconds.",
  },
  {
    title: "Honest Diagnostics Over Guesswork",
    description:
      "Our extraction pipeline treats PDF contents as untrusted input, avoids fabricating missing candidate history, and flags scanned or unreadable documents transparently.",
  },
  {
    title: "Zero-Storage Session Workflow",
    description:
      "Built as a product by Zenyne Labs without user databases or browser persistence—so every uploaded resume and edit lives strictly inside your active session.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-4 sm:py-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          About Zenyne TalentLens
        </h1>
        <p className="text-sm leading-relaxed text-neutral-300 sm:text-base">
          Zenyne TalentLens is a stateless AI resume analysis and interview
          preparation workspace built by{" "}
          <a
            href="https://zenyne.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-white underline underline-offset-4 hover:text-neutral-300"
          >
            Zenyne Labs
          </a>
          . It helps candidates and recruiters move seamlessly from PDF upload to
          structured talent profiles, Resume Coach diagnostics, and the 5-step
          AI Interview Process.
        </p>
      </header>

      <section aria-label="Core platform principles" className="grid gap-4 md:grid-cols-3">
        {PRINCIPLES.map((item) => (
          <article
            key={item.title}
            className="rounded-xl border border-neutral-800 bg-neutral-950 p-5"
          >
            <h2 className="text-base font-semibold text-white">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              {item.description}
            </p>
          </article>
        ))}
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <MagneticLiquidButton href="/resume-coach" variant="primary">
          Open Resume Coach
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </MagneticLiquidButton>
        <MagneticLiquidButton href="/ai-interview-process" variant="secondary">
          AI Interview Process
        </MagneticLiquidButton>
      </div>
    </div>
  );
}
