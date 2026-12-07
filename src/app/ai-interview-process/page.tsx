import type { Metadata } from "next";
import { AiInterviewProcessSection } from "@/components/landing/AiInterviewProcessSection";
import { SessionWorkspace } from "@/components/upload/SessionWorkspace";

export const metadata: Metadata = {
  title: "AI Interview Process — Zenyne TalentLens",
  description:
    "Upload your PDF resume and explore the 5-step AI Interview Process: Upload Resume, AI Resume Analysis, Interview Configuration, AI Conducts Interview, and Performance Report.",
};

export default function AiInterviewProcessPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 py-4 sm:py-6">
      <section className="mx-auto max-w-3xl space-y-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          AI Interview Process
        </h1>
        <p className="text-sm leading-relaxed text-neutral-400 sm:text-base">
          Start with Step 1 below—upload your PDF resume to extract skills,
          projects, education, and experience for interview preparation.
        </p>
      </section>

      <SessionWorkspace mode="interview" />

      <div className="border-t border-neutral-900 pt-8">
        <AiInterviewProcessSection />
      </div>
    </div>
  );
}
