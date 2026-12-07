"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { useCandidateAnalysis } from "@/hooks/useCandidateAnalysis";
import type { PdfFileValidationSuccess } from "@/lib/validation/pdf";
import { ResumeDropzone } from "@/components/upload/ResumeDropzone";
import { CandidateDashboard } from "@/components/dashboard/CandidateDashboard";

interface SessionWorkspaceProps {
  mode?: "recruiter" | "interview";
}

export function SessionWorkspace({ mode = "recruiter" }: SessionWorkspaceProps) {
  const router = useRouter();
  const { candidates, addCandidate, removeCandidate, clearSession } =
    useCandidateSession();
  const { resetInterviewSession } = useInterviewSession();
  const { runAnalysis } = useCandidateAnalysis();
  const [isUploaderOpen, setIsUploaderOpen] = useState(false);

  const stageCandidates = useCallback(
    (items: PdfFileValidationSuccess[], startAnalysis: boolean) => {
      const duplicates: string[] = [];
      let addedCount = 0;
      let firstAddedId: string | null = null;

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
        if (!firstAddedId) {
          firstAddedId = result.candidate.id;
        }

        if (startAnalysis) {
          void runAnalysis(result.candidate.id, result.candidate.resumeFile);
        }
      }

      if (addedCount > 0) {
        setIsUploaderOpen(false);
        if (mode === "interview" && startAnalysis && firstAddedId) {
          router.push(`/ai-interview-process/${firstAddedId}/analysis`);
        }
      }

      if (duplicates.length > 0 && addedCount === 0) {
        return {
          ok: false,
          errorMessage: `Already in the current session: ${duplicates.join(", ")}.`,
        };
      }

      return { ok: true };
    },
    [addCandidate, mode, router, runAnalysis]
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
      if (mode === "interview") {
        router.push(`/ai-interview-process/${candidateId}/analysis`);
      }
    },
    [mode, router, runAnalysis]
  );

  const handleRemoveCandidate = useCallback(
    (candidateId: string) => {
      removeCandidate(candidateId);
      resetInterviewSession(candidateId);
    },
    [removeCandidate, resetInterviewSession]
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
          mode={mode}
          onAddMore={() => setIsUploaderOpen(true)}
          onAnalyze={handleAnalyzeExisting}
          onRemove={handleRemoveCandidate}
          onClearSession={handleClearSession}
        />
      ) : null}
    </div>
  );
}
