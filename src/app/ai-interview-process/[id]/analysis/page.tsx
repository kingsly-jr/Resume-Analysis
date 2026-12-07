"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowRight, Eye, RotateCw } from "lucide-react";
import { CandidateProfileView } from "@/components/candidate/CandidateProfileView";
import { ResumePreviewModal } from "@/components/candidate/ResumePreviewModal";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import {
  InterviewSessionMissingNotice,
  InterviewStepStepper,
} from "@/components/interview/InterviewStepStepper";
import { CircularBars } from "@/components/ui/CircularBars";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useCandidateAnalysis } from "@/hooks/useCandidateAnalysis";
import { mergeCandidateProfile } from "@/lib/candidate/merge-profile";

export default function InterviewResumeAnalysisPage() {
  const params = useParams<{ id: string }>();
  const candidateId = typeof params?.id === "string" ? params.id : "";
  const { getCandidateById } = useCandidateSession();
  const { runAnalysis } = useCandidateAnalysis();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const candidate = getCandidateById(candidateId);

  if (!candidate) {
    return <InterviewSessionMissingNotice />;
  }

  const merged = mergeCandidateProfile(candidate);
  const displayName =
    merged.profile.personalInfo.fullName ?? candidate.resumeMeta.fileName;
  const isProcessing = candidate.analysisStatus === "PROCESSING";
  const isCompleted = candidate.analysisStatus === "COMPLETED";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 py-4 sm:py-6">
      <InterviewStepStepper currentStep={2} candidateName={displayName} />

      <div className="flex flex-col gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold text-white">
              Step 2: AI Resume Analysis
            </h1>
            <StatusBadge status={candidate.analysisStatus} />
          </div>
          <p className="text-sm text-neutral-400">
            {isProcessing
              ? "Extracting skills, projects, education, and work experience from your resume..."
              : "Review your extracted resume details below before configuring your AI interview."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-black px-4 py-2 text-xs font-medium text-white hover:border-neutral-500 hover:bg-neutral-900"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Preview PDF
          </button>

          {candidate.analysisStatus === "PENDING" ||
          candidate.analysisStatus === "FAILED" ? (
            <MagneticLiquidButton
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void runAnalysis(candidate.id, candidate.resumeFile)}
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {candidate.analysisStatus === "FAILED"
                ? "Retry Analysis"
                : "Analyze Resume"}
            </MagneticLiquidButton>
          ) : null}

          {isCompleted ? (
            <MagneticLiquidButton
              href={`/ai-interview-process/${candidate.id}/configure`}
              variant="primary"
              size="sm"
            >
              Next Step: Interview Configuration
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </MagneticLiquidButton>
          ) : null}
        </div>
      </div>

      {isProcessing ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-neutral-800 bg-neutral-950 p-8">
          <CircularBars
            size="md"
            label="Analyzing resume with Google Gemini..."
          />
        </div>
      ) : null}

      {candidate.analysisStatus === "FAILED" && candidate.analysisError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-900 bg-red-950/60 p-4 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{candidate.analysisError.message}</span>
        </div>
      ) : null}

      {isCompleted ? (
        <>
          <CandidateProfileView
            candidate={candidate}
            onOpenPreview={() => setIsPreviewOpen(true)}
          />

          <div className="flex justify-end pt-2">
            <MagneticLiquidButton
              href={`/ai-interview-process/${candidate.id}/configure`}
              variant="primary"
            >
              Next Step: Interview Configuration
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticLiquidButton>
          </div>
        </>
      ) : null}

      <ResumePreviewModal
        file={candidate.resumeFile}
        fileName={candidate.resumeMeta.fileName}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
}
