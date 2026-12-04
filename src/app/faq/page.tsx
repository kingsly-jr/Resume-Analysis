import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqSection } from "@/components/landing/FaqSection";

export const metadata: Metadata = {
  title: "FAQ — Zenyne TalentLens",
  description:
    "Answers to common questions about temporary browser memory, Google Gemini PDF processing, supported file sizes, scanned resumes, and manual edits.",
};

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-2 sm:py-4">
      <FaqSection />

      <div className="flex justify-center pb-4">
        <Link
          href="/resume-coach"
          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-neutral-200"
        >
          Go to Resume Coach Workspace
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
