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
      <section className="rounded-lg border border-slate-200 bg-white p-6 text-center">
        <h1 className="text-base font-semibold text-slate-900">
          Candidate Not Found in Active Session
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
          Candidate profiles exist only in temporary browser memory for the
          active session. Refreshing the page or opening a direct link in a new
          tab clears prior session data.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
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
    router.push("/");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Dashboard
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-semibold text-slate-900">
                {displayName}
              </h1>
              <StatusBadge status={candidate.analysisStatus} />
              {merged.hasRecruiterEdits ? (
                <span className="text-xs font-medium text-amber-700">
                  • Recruiter Edited
                </span>
              ) : null}
            </div>

            {merged.hasRecruiterEdits ? (
              <p className="text-xs text-slate-500">
                Manual recruiter edits are preserved independently if you
                reanalyze this resume.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview PDF
            </button>

            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {isEditing ? "View Profile" : "Edit Profile"}
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void runAnalysis(candidate.id, candidate.resumeFile)}
              className="inline-flex items-center gap-1.5 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {isProcessing
                ? "Analyzing..."
                : candidate.analysisStatus === "COMPLETED"
                  ? "Reanalyze Resume"
                  : candidate.analysisStatus === "FAILED"
                    ? "Retry Analysis"
                    : "Analyze Resume"}
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirm Remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
        </div>

        {isProcessing ? (
          <div className="mt-4 flex items-center rounded border border-slate-200 bg-slate-50 px-3.5 py-3">
            <CircularBars
              size="sm"
              label="Analyzing resume with Google Gemini..."
            />
          </div>
        ) : null}

        {candidate.analysisStatus === "FAILED" && candidate.analysisError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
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
