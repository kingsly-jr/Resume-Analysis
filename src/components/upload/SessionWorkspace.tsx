"use client";

import { useCallback, useState } from "react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useCandidateAnalysis } from "@/hooks/useCandidateAnalysis";
import type { PdfFileValidationSuccess } from "@/lib/validation/pdf";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { CandidateDashboard } from "@/components/dashboard/CandidateDashboard";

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

  const isEmptySession = candidates.length === 0;
  const showDropzone = isEmptySession || isUploaderOpen;

  return (
    <div className="space-y-8">
      {showDropzone ? (
        <div id="resume-upload" className="scroll-mt-24">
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
    </div>
  );
}
