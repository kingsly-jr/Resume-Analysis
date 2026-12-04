import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ResumeCoachSection } from "@/components/landing/ResumeCoachSection";

export const metadata: Metadata = {
  title: "Resume Coach — Zenyne TalentLens",
  description:
    "Understand how Zenyne TalentLens flags missing resume signals, ambiguous timelines, readability issues, and skill coverage without inventing facts.",
};

export default function ResumeCoachPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 py-4 sm:py-6">
      <ResumeCoachSection />

      <section className="flex flex-col items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5 text-center sm:flex-row sm:p-6 sm:text-left">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">
            Check a resume right now
          </h2>
          <p className="text-sm text-neutral-400">
            Upload a PDF to review structured skills, projects, and AI
            extraction diagnostics in your active session.
          </p>
        </div>
        <Link
          href="/#resume-upload"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Analyze a Resume
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
