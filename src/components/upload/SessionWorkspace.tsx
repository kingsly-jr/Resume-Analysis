"use client";

import { useCallback } from "react";
import { AlertCircle, FileText, RotateCw, X } from "lucide-react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import {
  formatFileSize,
  type PdfFileValidationSuccess,
} from "@/lib/validation/pdf";
import { analyzeResumeFile } from "@/services/client/analyze-resume";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import type { CandidateSessionRecord } from "@/types/candidate";

export function SessionWorkspace() {
  const {
    candidates,
    addCandidate,
    updateStatus,
    saveAiAnalysis,
    removeCandidate,
    clearSession,
  } = useCandidateSession();

  const runAnalysis = useCallback(
    async (candidateId: string, file: File) => {
      updateStatus(candidateId, "PROCESSING", null);

      const response = await analyzeResumeFile(file);
      if (response.ok) {
        saveAiAnalysis(candidateId, response.analysis, response.meta);
        return;
      }

      updateStatus(candidateId, "FAILED", {
        code: response.error.code,
        message: response.error.message,
        retryable: response.error.retryable,
        occurredAt: new Date().toISOString(),
      });
    },
    [saveAiAnalysis, updateStatus]
  );

  const stageCandidate = useCallback(
    (validated: PdfFileValidationSuccess, startAnalysis: boolean) => {
      const result = addCandidate({
        file: validated.file,
        fileName: validated.fileName,
        fileSize: validated.fileSize,
        mimeType: validated.mimeType,
        sha256: validated.sha256,
      });

      if (!result.ok) {
        return {
          ok: false,
          errorMessage: `"${result.existingCandidate.resumeMeta.fileName}" is already in the current session.`,
        };
      }

      if (startAnalysis) {
        void runAnalysis(result.candidate.id, result.candidate.resumeFile);
      }

      return { ok: true };
    },
    [addCandidate, runAnalysis]
  );

  const handleAnalyzeCandidate = useCallback(
    (validated: PdfFileValidationSuccess) => stageCandidate(validated, true),
    [stageCandidate]
  );

  const handleQueueCandidate = useCallback(
    (validated: PdfFileValidationSuccess) => stageCandidate(validated, false),
    [stageCandidate]
  );

  const renderExtractionPreview = (candidate: CandidateSessionRecord) => {
    if (!candidate.aiAnalysis) {
      return null;
    }

    const { personalInfo, experienceSummary, technicalSkills } =
      candidate.aiAnalysis;
    const topSkills = [
      ...technicalSkills.programmingLanguages,
      ...technicalSkills.frameworks,
      ...technicalSkills.databases,
    ].slice(0, 6);

    return (
      <div className="mt-2.5 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-semibold text-slate-900">
            {personalInfo.fullName ?? "Name not extracted"}
          </span>
          {personalInfo.email ? <span>{personalInfo.email}</span> : null}
          {personalInfo.phone ? <span>{personalInfo.phone}</span> : null}
          <span>
            Level: {experienceSummary.levelClassification}
            {experienceSummary.totalProfessionalExperience
              ? ` (${experienceSummary.totalProfessionalExperience})`
              : ""}
          </span>
        </div>

        {topSkills.length > 0 ? (
          <p className="mt-1 text-slate-600">
            <span className="font-medium text-slate-700">Top Skills:</span>{" "}
            {topSkills.join(", ")}
          </p>
        ) : null}

        {candidate.aiAnalysisMeta &&
        candidate.aiAnalysisMeta.warnings.length > 0 ? (
          <p className="mt-1 text-amber-700">
            Warning: {candidate.aiAnalysisMeta.warnings.join(" ")}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <ResumeDropzone
        onAnalyzeCandidate={handleAnalyzeCandidate}
        onQueueCandidate={handleQueueCandidate}
      />

      <section
        aria-labelledby="session-queue-heading"
        className="rounded-lg border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2
              id="session-queue-heading"
              className="text-base font-semibold text-slate-900"
            >
              Active Session Resumes ({candidates.length})
            </h2>
            <p className="text-xs text-slate-500">
              Temporary in-memory list. Refreshing the page clears all items.
            </p>
          </div>

          {candidates.length > 0 ? (
            <button
              type="button"
              onClick={clearSession}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Clear Session
            </button>
          ) : null}
        </div>

        {candidates.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No resumes in the current session. Select or drop a PDF above to
            begin.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {candidates.map((candidate) => {
              const isProcessing = candidate.analysisStatus === "PROCESSING";
              return (
                <li key={candidate.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        className="h-4 w-4 shrink-0 text-slate-500"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {candidate.resumeMeta.fileName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatFileSize(candidate.resumeMeta.fileSize)} •
                          Added{" "}
                          {new Date(
                            candidate.resumeMeta.selectedAt
                          ).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={candidate.analysisStatus} />

                      {candidate.analysisStatus === "PENDING" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void runAnalysis(candidate.id, candidate.resumeFile)
                          }
                          className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          Analyze
                        </button>
                      ) : null}

                      {candidate.analysisStatus === "FAILED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void runAnalysis(candidate.id, candidate.resumeFile)
                          }
                          className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          <RotateCw className="h-3 w-3" aria-hidden="true" />
                          Retry
                        </button>
                      ) : null}

                      {candidate.analysisStatus === "COMPLETED" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void runAnalysis(candidate.id, candidate.resumeFile)
                          }
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <RotateCw className="h-3 w-3" aria-hidden="true" />
                          Reanalyze
                        </button>
                      ) : null}

                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => removeCandidate(candidate.id)}
                        aria-label={`Remove ${candidate.resumeMeta.fileName}`}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>

                  {candidate.analysisStatus === "FAILED" &&
                  candidate.analysisError ? (
                    <div
                      role="alert"
                      className="mt-2.5 flex items-start gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                    >
                      <AlertCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{candidate.analysisError.message}</span>
                    </div>
                  ) : null}

                  {renderExtractionPreview(candidate)}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
