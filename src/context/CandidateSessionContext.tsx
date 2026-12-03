"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  addCandidateToSession,
  applyCandidateAnalysis,
  applyRecruiterCorrections,
  removeCandidateFromSession,
  setCandidateStatus,
  type AddSessionCandidateInput,
  type AddSessionCandidateResult,
} from "@/lib/candidate/session-helpers";
import type {
  AnalysisErrorInfo,
  AnalysisMeta,
  AnalysisStatus,
  CandidateSessionRecord,
  ExtractedCandidateData,
} from "@/types/candidate";

interface CandidateSessionContextValue {
  candidates: CandidateSessionRecord[];
  addCandidate: (input: AddSessionCandidateInput) => AddSessionCandidateResult;
  getCandidateById: (id: string) => CandidateSessionRecord | undefined;
  updateStatus: (
    id: string,
    status: AnalysisStatus,
    error?: AnalysisErrorInfo | null
  ) => void;
  saveAiAnalysis: (
    id: string,
    analysis: ExtractedCandidateData,
    meta: AnalysisMeta
  ) => void;
  saveRecruiterCorrections: (
    id: string,
    corrections: Partial<ExtractedCandidateData> | null,
    correctedFields: string[]
  ) => void;
  removeCandidate: (id: string) => void;
  clearSession: () => void;
}

const CandidateSessionContext = createContext<
  CandidateSessionContextValue | undefined
>(undefined);

/**
 * Holds temporary candidate profiles and in-memory File references in React state only.
 * Zero persistence: refreshing or closing the browser resets all state automatically.
 */
export function CandidateSessionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [candidates, setCandidates] = useState<CandidateSessionRecord[]>([]);
  const candidatesRef = useRef<CandidateSessionRecord[]>([]);

  const commitRecords = useCallback(
    (updater: (prev: CandidateSessionRecord[]) => CandidateSessionRecord[]) => {
      const next = updater(candidatesRef.current);
      candidatesRef.current = next;
      setCandidates(next);
    },
    []
  );

  const addCandidate = useCallback(
    (input: AddSessionCandidateInput): AddSessionCandidateResult => {
      const result = addCandidateToSession(candidatesRef.current, input);
      if (result.ok) {
        candidatesRef.current = result.records;
        setCandidates(result.records);
      }
      return result;
    },
    []
  );

  const getCandidateById = useCallback(
    (id: string) => candidates.find((c) => c.id === id),
    [candidates]
  );

  const updateStatus = useCallback(
    (
      id: string,
      status: AnalysisStatus,
      error: AnalysisErrorInfo | null = null
    ) => {
      commitRecords((prev) => setCandidateStatus(prev, id, status, error));
    },
    [commitRecords]
  );

  const saveAiAnalysis = useCallback(
    (id: string, analysis: ExtractedCandidateData, meta: AnalysisMeta) => {
      commitRecords((prev) =>
        applyCandidateAnalysis(prev, id, analysis, meta)
      );
    },
    [commitRecords]
  );

  const saveRecruiterCorrections = useCallback(
    (
      id: string,
      corrections: Partial<ExtractedCandidateData> | null,
      correctedFields: string[]
    ) => {
      commitRecords((prev) =>
        applyRecruiterCorrections(prev, id, corrections, correctedFields)
      );
    },
    [commitRecords]
  );

  const removeCandidate = useCallback(
    (id: string) => {
      commitRecords((prev) => removeCandidateFromSession(prev, id));
    },
    [commitRecords]
  );

  const clearSession = useCallback(() => {
    candidatesRef.current = [];
    setCandidates([]);
  }, []);

  const value = useMemo<CandidateSessionContextValue>(
    () => ({
      candidates,
      addCandidate,
      getCandidateById,
      updateStatus,
      saveAiAnalysis,
      saveRecruiterCorrections,
      removeCandidate,
      clearSession,
    }),
    [
      candidates,
      addCandidate,
      getCandidateById,
      updateStatus,
      saveAiAnalysis,
      saveRecruiterCorrections,
      removeCandidate,
      clearSession,
    ]
  );

  return (
    <CandidateSessionContext.Provider value={value}>
      {children}
    </CandidateSessionContext.Provider>
  );
}

export function useCandidateSession(): CandidateSessionContextValue {
  const context = useContext(CandidateSessionContext);
  if (!context) {
    throw new Error(
      "useCandidateSession must be used within a CandidateSessionProvider."
    );
  }
  return context;
}
