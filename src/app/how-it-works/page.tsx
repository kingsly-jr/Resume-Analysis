import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";

export const metadata: Metadata = {
  title: "How It Works — Zenyne TalentLens",
  description:
    "See how Zenyne TalentLens validates PDF resumes, extracts structured candidate profiles with Gemini AI, and keeps session data strictly in browser memory.",
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 py-4 sm:py-6">
      <HowItWorksSection />

      <section className="flex flex-col items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5 text-center sm:flex-row sm:p-6 sm:text-left">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">
            Ready to analyze a candidate PDF?
          </h2>
          <p className="text-sm text-neutral-400">
            Upload or drag and drop a resume to extract structured details in
            seconds.
          </p>
        </div>
        <Link
          href="/#resume-upload"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Open Workspace
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
