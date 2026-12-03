"use client";

import { useCallback } from "react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useCandidateAnalysis } from "@/hooks/useCandidateAnalysis";
import type { PdfFileValidationSuccess } from "@/lib/validation/pdf";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { CandidateDashboard } from "@/components/dashboard/CandidateDashboard";

export function SessionWorkspace() {
  const { candidates, addCandidate, removeCandidate, clearSession } =
    useCandidateSession();
  const { runAnalysis } = useCandidateAnalysis();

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

  const handleAnalyzeExisting = useCallback(
    (candidateId: string, file: File) => {
      void runAnalysis(candidateId, file);
    },
    [runAnalysis]
  );

  return (
    <div className="space-y-6">
      <ResumeDropzone
        onAnalyzeCandidate={handleAnalyzeCandidate}
        onQueueCandidate={handleQueueCandidate}
      />

      <CandidateDashboard
        candidates={candidates}
        onAnalyze={handleAnalyzeExisting}
        onRemove={removeCandidate}
        onClearSession={clearSession}
      />
    </div>
  );
}
