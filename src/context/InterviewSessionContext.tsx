"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  InterviewConfig,
  InterviewMessage,
  InterviewPerformanceReport,
} from "@/types/interview";

export type VoiceInterviewStatus = "IDLE" | "ACTIVE" | "COMPLETED";

export interface CandidateInterviewSession {
  config: InterviewConfig | null;
  messages: InterviewMessage[];
  status: VoiceInterviewStatus;
  elapsedSeconds: number;
  currentTopic: string | null;
  report: InterviewPerformanceReport | null;
}

const EMPTY_SESSION: CandidateInterviewSession = {
  config: null,
  messages: [],
  status: "IDLE",
  elapsedSeconds: 0,
  currentTopic: null,
  report: null,
};

interface InterviewSessionContextValue {
  getInterviewSession: (candidateId: string) => CandidateInterviewSession;
  saveInterviewConfig: (candidateId: string, config: InterviewConfig) => void;
  appendInterviewMessage: (
    candidateId: string,
    message: InterviewMessage,
    topic?: string
  ) => void;
  setInterviewStatus: (
    candidateId: string,
    status: VoiceInterviewStatus,
    elapsedSeconds?: number
  ) => void;
  saveInterviewReport: (
    candidateId: string,
    report: InterviewPerformanceReport
  ) => void;
  resetInterviewSession: (candidateId: string) => void;
}

const InterviewSessionContext = createContext<
  InterviewSessionContextValue | undefined
>(undefined);

/**
 * Stores interview configuration, voice transcript, and performance report
 * strictly in React in-memory state per candidate ID (never persisted).
 */
export function InterviewSessionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [sessionsByCandidate, setSessionsByCandidate] = useState<
    Record<string, CandidateInterviewSession>
  >({});

  const getInterviewSession = useCallback(
    (candidateId: string): CandidateInterviewSession =>
      sessionsByCandidate[candidateId] ?? EMPTY_SESSION,
    [sessionsByCandidate]
  );

  const saveInterviewConfig = useCallback(
    (candidateId: string, config: InterviewConfig) => {
      setSessionsByCandidate((prev) => ({
        ...prev,
        [candidateId]: {
          config,
          messages: [],
          status: "IDLE",
          elapsedSeconds: 0,
          currentTopic: null,
          report: null,
        },
      }));
    },
    []
  );

  const appendInterviewMessage = useCallback(
    (candidateId: string, message: InterviewMessage, topic?: string) => {
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId] ?? EMPTY_SESSION;
        return {
          ...prev,
          [candidateId]: {
            ...existing,
            status: existing.status === "IDLE" ? "ACTIVE" : existing.status,
            currentTopic: topic ?? existing.currentTopic,
            messages: [...existing.messages, message],
          },
        };
      });
    },
    []
  );

  const setInterviewStatus = useCallback(
    (
      candidateId: string,
      status: VoiceInterviewStatus,
      elapsedSeconds?: number
    ) => {
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId] ?? EMPTY_SESSION;
        return {
          ...prev,
          [candidateId]: {
            ...existing,
            status,
            elapsedSeconds: elapsedSeconds ?? existing.elapsedSeconds,
          },
        };
      });
    },
    []
  );

  const saveInterviewReport = useCallback(
    (candidateId: string, report: InterviewPerformanceReport) => {
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId] ?? EMPTY_SESSION;
        return {
          ...prev,
          [candidateId]: {
            ...existing,
            status: "COMPLETED",
            report,
          },
        };
      });
    },
    []
  );

  const resetInterviewSession = useCallback((candidateId: string) => {
    setSessionsByCandidate((prev) => {
      const next = { ...prev };
      delete next[candidateId];
      return next;
    });
  }, []);

  const value = useMemo<InterviewSessionContextValue>(
    () => ({
      getInterviewSession,
      saveInterviewConfig,
      appendInterviewMessage,
      setInterviewStatus,
      saveInterviewReport,
      resetInterviewSession,
    }),
    [
      getInterviewSession,
      saveInterviewConfig,
      appendInterviewMessage,
      setInterviewStatus,
      saveInterviewReport,
      resetInterviewSession,
    ]
  );

  return (
    <InterviewSessionContext.Provider value={value}>
      {children}
    </InterviewSessionContext.Provider>
  );
}

export function useInterviewSession(): InterviewSessionContextValue {
  const context = useContext(InterviewSessionContext);
  if (!context) {
    throw new Error(
      "useInterviewSession must be used within an InterviewSessionProvider."
    );
  }
  return context;
}
