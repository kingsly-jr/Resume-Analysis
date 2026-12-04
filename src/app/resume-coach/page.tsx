import type { Metadata } from "next";
import { ResumeCoachSection } from "@/components/landing/ResumeCoachSection";
import { SessionWorkspace } from "@/components/upload/SessionWorkspace";

export const metadata: Metadata = {
  title: "Resume Coach — Zenyne TalentLens",
  description:
    "Upload PDF resumes to inspect structured skills, projects, experience, education, and readability diagnostics in temporary browser memory.",
};

export default function ResumeCoachPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 py-4 sm:py-6">
      <section className="mx-auto max-w-3xl space-y-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Resume Coach Workspace
        </h1>
        <p className="text-sm leading-relaxed text-neutral-400 sm:text-base">
          Upload candidate resume PDFs to extract structured skills, experience,
          projects, and readability diagnostics in temporary browser memory.
        </p>
      </section>

      <SessionWorkspace />

      <div className="border-t border-neutral-900 pt-8">
        <ResumeCoachSection />
      </div>
    </div>
  );
}
