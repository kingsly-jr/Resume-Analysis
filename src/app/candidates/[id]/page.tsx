"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, ArrowLeft, Eye, Pencil, RotateCw, Trash2 } from "lucide-react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useCandidateAnalysis } from "@/hooks/useCandidateAnalysis";
import {
  computeCorrectionDiff,
  mergeCandidateProfile,
} from "@/lib/candidate/merge-profile";
import { CandidateEditForm } from "@/components/candidate/CandidateEditForm";
import { CandidateProfileView } from "@/components/candidate/CandidateProfileView";
import { ResumePreviewModal } from "@/components/candidate/ResumePreviewModal";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { CircularBars } from "@/components/ui/CircularBars";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import type { ExtractedCandidateData } from "@/types/candidate";

export default function CandidateDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    getCandidateById,
    saveRecruiterCorrections,
    removeCandidate,
  } = useCandidateSession();
  const { runAnalysis } = useCandidateAnalysis();

  const [isEditing, setIsEditing] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const candidateId = typeof params?.id === "string" ? params.id : "";
  const candidate = getCandidateById(candidateId);

  if (!candidate) {
    return (
      <section className="rounded-lg border border-neutral-800 bg-neutral-950 p-6 text-center">
        <h1 className="text-base font-semibold text-white">
          Candidate Not Found in Active Session
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-400">
          Candidate profiles exist only in temporary browser memory for the
          active session. Refreshing the page or opening a direct link in a new
          tab clears prior session data.
        </p>
        <Link
          href="/resume-coach"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-medium text-black hover:bg-neutral-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Workspace
        </Link>
      </section>
    );
  }

  const merged = mergeCandidateProfile(candidate);
  const displayName =
    merged.profile.personalInfo.fullName ?? candidate.resumeMeta.fileName;
  const isProcessing = candidate.analysisStatus === "PROCESSING";

  const handleSaveEdits = (edited: ExtractedCandidateData) => {
    const { corrections, correctedFields } = computeCorrectionDiff(
      candidate.aiAnalysis,
      edited
    );
    saveRecruiterCorrections(candidate.id, corrections, correctedFields);
    setIsEditing(false);
  };

  const handleResetEdits = () => {
    saveRecruiterCorrections(candidate.id, null, []);
    setIsEditing(false);
  };

  const handleDelete = () => {
    removeCandidate(candidate.id);
    router.push("/resume-coach");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <Link
              href="/resume-coach"
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Dashboard
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="break-words text-lg font-semibold text-white">
                {displayName}
              </h1>
              <StatusBadge status={candidate.analysisStatus} />
              {merged.hasRecruiterEdits ? (
                <span className="text-xs font-medium text-amber-400">
                  • Recruiter Edited
                </span>
              ) : null}
            </div>

            {merged.hasRecruiterEdits ? (
              <p className="text-xs text-neutral-400">
                Manual recruiter edits are preserved independently if you
                reanalyze this resume.
              </p>
            ) : null}
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800 sm:py-1.5"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview PDF
            </button>

            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800 sm:py-1.5"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {isEditing ? "View Profile" : "Edit Profile"}
            </button>

            <MagneticLiquidButton
              type="button"
              variant="primary"
              size="sm"
              className="w-full"
              disabled={isProcessing}
              onClick={() => void runAnalysis(candidate.id, candidate.resumeFile)}
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {isProcessing
                ? "Analyzing..."
                : candidate.analysisStatus === "COMPLETED"
                  ? "Reanalyze Resume"
                  : candidate.analysisStatus === "FAILED"
                    ? "Retry Analysis"
                    : "Analyze Resume"}
            </MagneticLiquidButton>

            {confirmDelete ? (
              <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex-1 rounded bg-red-600 px-2.5 py-2 text-xs font-medium text-white hover:bg-red-700 sm:flex-initial sm:py-1.5"
                >
                  Confirm Remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 sm:flex-initial sm:py-1.5"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/60 disabled:opacity-50 sm:py-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
        </div>

        {isProcessing ? (
          <div className="mt-4 flex items-center rounded border border-neutral-800 bg-black px-3.5 py-3">
            <CircularBars
              size="sm"
              label="Analyzing resume with Google Gemini..."
            />
          </div>
        ) : null}

        {candidate.analysisStatus === "FAILED" && candidate.analysisError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded border border-red-900 bg-red-950/60 px-3 py-2 text-xs text-red-200"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>{candidate.analysisError.message}</span>
          </div>
        ) : null}
      </div>

      {isEditing ? (
        <CandidateEditForm
          initialProfile={merged.profile}
          hasRecruiterEdits={merged.hasRecruiterEdits}
          hasAiAnalysis={candidate.aiAnalysis !== null}
          onSave={handleSaveEdits}
          onResetEdits={handleResetEdits}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <CandidateProfileView
          candidate={candidate}
          onOpenPreview={() => setIsPreviewOpen(true)}
        />
      )}

      <ResumePreviewModal
        file={candidate.resumeFile}
        fileName={candidate.resumeMeta.fileName}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
}
