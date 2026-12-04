"use client";

import { useCallback, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useCandidateAnalysis } from "@/hooks/useCandidateAnalysis";
import type { PdfFileValidationSuccess } from "@/lib/validation/pdf";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { CandidateDashboard } from "@/components/dashboard/CandidateDashboard";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { ResumeCoachSection } from "@/components/landing/ResumeCoachSection";
import { AiInterviewProcessSection } from "@/components/landing/AiInterviewProcessSection";
import { FaqSection } from "@/components/landing/FaqSection";

export function SessionWorkspace() {
  const { candidates, addCandidate, removeCandidate, clearSession } =
    useCandidateSession();
  const { runAnalysis } = useCandidateAnalysis();
  const [isUploaderOpen, setIsUploaderOpen] = useState(false);

  const stageCandidates = useCallback(
    (items: PdfFileValidationSuccess[], startAnalysis: boolean) => {
      const duplicates: string[] = [];
      let addedCount = 0;

      for (const validated of items) {
        const result = addCandidate({
          file: validated.file,
          fileName: validated.fileName,
          fileSize: validated.fileSize,
          mimeType: validated.mimeType,
          sha256: validated.sha256,
        });

        if (!result.ok) {
          duplicates.push(result.existingCandidate.resumeMeta.fileName);
          continue;
        }

        addedCount += 1;
        if (startAnalysis) {
          void runAnalysis(result.candidate.id, result.candidate.resumeFile);
        }
      }

      if (addedCount > 0) {
        setIsUploaderOpen(false);
      }

      if (duplicates.length > 0 && addedCount === 0) {
        return {
          ok: false,
          errorMessage: `Already in the current session: ${duplicates.join(", ")}.`,
        };
      }

      return { ok: true };
    },
    [addCandidate, runAnalysis]
  );

  const handleAnalyzeCandidates = useCallback(
    (items: PdfFileValidationSuccess[]) => stageCandidates(items, true),
    [stageCandidates]
  );

  const handleQueueCandidates = useCallback(
    (items: PdfFileValidationSuccess[]) => stageCandidates(items, false),
    [stageCandidates]
  );

  const handleAnalyzeExisting = useCallback(
    (candidateId: string, file: File) => {
      void runAnalysis(candidateId, file);
    },
    [runAnalysis]
  );

  const handleClearSession = useCallback(() => {
    clearSession();
    setIsUploaderOpen(false);
  }, [clearSession]);

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isEmptySession = candidates.length === 0;
  const showDropzone = isEmptySession || isUploaderOpen;

  return (
    <div className="space-y-12">
      {isEmptySession ? (
        <section className="mx-auto max-w-4xl space-y-5 pt-2 text-center sm:pt-6">
          <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-5xl">
            Turn Your Resume Into Your Next Interview Advantage.
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            Upload your resume and let AI transform your skills, projects, and
            experience into personalized mock interviews. Practice technical
            questions, receive instant feedback, and build the confidence to ace
            your next interview.
          </p>

          <p className="text-xs font-medium tracking-wide text-neutral-400 sm:text-sm">
            AI Resume Analysis{" "}
            <span className="px-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>{" "}
            Personalized Interviews{" "}
            <span className="px-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>{" "}
            Instant Feedback
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => scrollToSection("resume-upload")}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              Start Free Interview
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <a
              href="#how-it-works"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection("how-it-works");
              }}
              className="inline-flex items-center rounded-full border border-neutral-700 bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-neutral-500 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              Explore Features
            </a>
          </div>

          <p className="text-xs text-neutral-400">
            Practice smarter. Improve faster. Interview with confidence.
          </p>
        </section>
      ) : null}

      {showDropzone ? (
        <div id="resume-upload" className="scroll-mt-28 sm:scroll-mt-24">
          <ResumeDropzone
            onAnalyzeCandidates={handleAnalyzeCandidates}
            onQueueCandidates={handleQueueCandidates}
            onClose={!isEmptySession ? () => setIsUploaderOpen(false) : undefined}
          />
        </div>
      ) : null}

      {!isEmptySession ? (
        <CandidateDashboard
          candidates={candidates}
          isUploaderOpen={showDropzone}
          onAddMore={() => setIsUploaderOpen(true)}
          onAnalyze={handleAnalyzeExisting}
          onRemove={removeCandidate}
          onClearSession={handleClearSession}
        />
      ) : null}

      <div className="space-y-14 border-t border-neutral-900 pt-10">
        <HowItWorksSection />
        <ResumeCoachSection />
        <AiInterviewProcessSection />
        <FaqSection />
      </div>
    </div>
  );
}
