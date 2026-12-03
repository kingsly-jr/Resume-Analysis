"use client";

import { FileText, X } from "lucide-react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { formatFileSize, type PdfFileValidationSuccess } from "@/lib/validation/pdf";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { StatusBadge } from "@/components/dashboard/StatusBadge";

export function SessionWorkspace() {
  const { candidates, addCandidate, removeCandidate, clearSession } =
    useCandidateSession();

  const handleStageCandidate = (validated: PdfFileValidationSuccess) => {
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

    return { ok: true };
  };

  return (
    <div className="space-y-6">
      <ResumeDropzone onStageCandidate={handleStageCandidate} />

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
            {candidates.map((candidate) => (
              <li
                key={candidate.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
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
                      {formatFileSize(candidate.resumeMeta.fileSize)} • Added{" "}
                      {new Date(
                        candidate.resumeMeta.selectedAt
                      ).toLocaleTimeString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <StatusBadge status={candidate.analysisStatus} />
                  <button
                    type="button"
                    onClick={() => removeCandidate(candidate.id)}
                    aria-label={`Remove ${candidate.resumeMeta.fileName}`}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
