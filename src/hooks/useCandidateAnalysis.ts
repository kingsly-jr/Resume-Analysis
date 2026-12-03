"use client";

import { useCallback, useRef } from "react";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { analyzeResumeFile } from "@/services/client/analyze-resume";

/**
 * Shared client hook orchestrating stateless resume analysis and safe retry/reanalysis
 * transitions without duplicating async status handling across pages.
 */
export function useCandidateAnalysis() {
  const { updateStatus, saveAiAnalysis } = useCandidateSession();
  const activeRunsRef = useRef<Set<string>>(new Set());

  const runAnalysis = useCallback(
    async (candidateId: string, file: File) => {
      if (activeRunsRef.current.has(candidateId)) {
        return;
      }

      activeRunsRef.current.add(candidateId);
      updateStatus(candidateId, "PROCESSING", null);

      try {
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
      } finally {
        activeRunsRef.current.delete(candidateId);
      }
    },
    [saveAiAnalysis, updateStatus]
  );

  return { runAnalysis };
}
