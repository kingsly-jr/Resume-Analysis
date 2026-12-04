import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AiInterviewProcessSection } from "@/components/landing/AiInterviewProcessSection";

export const metadata: Metadata = {
  title: "AI Interview Process — Zenyne TalentLens",
  description:
    "Explore the 5-step AI Interview Process: Upload Resume, AI Resume Analysis, Interview Configuration, AI Conducts Interview, and Performance Report.",
};

export default function AiInterviewProcessPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-4 sm:py-6">
      <AiInterviewProcessSection />

      <div className="flex justify-center">
        <Link
          href="/#resume-upload"
          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Start with Step 1: Upload Resume
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
