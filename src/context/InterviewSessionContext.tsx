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

export type VoiceInterviewStatus =
  | "IDLE"
  | "CONFIGURED"
  | "ACTIVE"
  | "COMPLETED";

export interface CandidateInterviewSession {
  config: InterviewConfig | null;
  sessionId: string | null;
  interviewToken: string | null;
  startedAtMs: number | null;
  expiresAtMs: number | null;
  messages: InterviewMessage[];
  status: VoiceInterviewStatus;
  currentTopic: string | null;
  currentQuestionNumber: number;
  report: InterviewPerformanceReport | null;
}

const EMPTY_SESSION: CandidateInterviewSession = {
  config: null,
  sessionId: null,
  interviewToken: null,
  startedAtMs: null,
  expiresAtMs: null,
  messages: [],
  status: "IDLE",
  currentTopic: null,
  currentQuestionNumber: 0,
  report: null,
};

interface InterviewSessionContextValue {
  getInterviewSession: (candidateId: string) => CandidateInterviewSession;
  saveInterviewConfig: (candidateId: string, config: InterviewConfig) => void;
  beginActiveSession: (
    candidateId: string,
    payload: {
      sessionId: string;
      interviewToken: string;
      startedAtMs: number;
      expiresAtMs: number;
      openingMessage: InterviewMessage;
      topic: string;
      questionNumber: number;
    }
  ) => void;
  appendCandidateReply: (
    candidateId: string,
    message: InterviewMessage
  ) => void;
  applyAiTurnUpdate: (
    candidateId: string,
    payload: {
      interviewToken: string;
      aiMessage: InterviewMessage;
      topic: string;
      questionNumber: number;
      shouldConclude: boolean;
    }
  ) => void;
  completeInterviewSession: (candidateId: string) => void;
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
 * Stores interview configuration, signed session token, conversation transcript,
 * and evaluation report strictly in React in-memory state (never persisted).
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
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId];
        if (existing?.status === "ACTIVE") {
          return prev;
        }
        return {
          ...prev,
          [candidateId]: {
            ...EMPTY_SESSION,
            config,
            status: "CONFIGURED",
          },
        };
      });
    },
    []
  );

  const beginActiveSession = useCallback(
    (
      candidateId: string,
      payload: {
        sessionId: string;
        interviewToken: string;
        startedAtMs: number;
        expiresAtMs: number;
        openingMessage: InterviewMessage;
        topic: string;
        questionNumber: number;
      }
    ) => {
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId] ?? EMPTY_SESSION;
        return {
          ...prev,
          [candidateId]: {
            ...existing,
            sessionId: payload.sessionId,
            interviewToken: payload.interviewToken,
            startedAtMs: payload.startedAtMs,
            expiresAtMs: payload.expiresAtMs,
            status: "ACTIVE",
            currentTopic: payload.topic,
            currentQuestionNumber: payload.questionNumber,
            messages: [payload.openingMessage],
            report: null,
          },
        };
      });
    },
    []
  );

  const appendCandidateReply = useCallback(
    (candidateId: string, message: InterviewMessage) => {
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId] ?? EMPTY_SESSION;
        return {
          ...prev,
          [candidateId]: {
            ...existing,
            messages: [...existing.messages, message],
          },
        };
      });
    },
    []
  );

  const applyAiTurnUpdate = useCallback(
    (
      candidateId: string,
      payload: {
        interviewToken: string;
        aiMessage: InterviewMessage;
        topic: string;
        questionNumber: number;
        shouldConclude: boolean;
      }
    ) => {
      setSessionsByCandidate((prev) => {
        const existing = prev[candidateId] ?? EMPTY_SESSION;
        return {
          ...prev,
          [candidateId]: {
            ...existing,
            interviewToken: payload.interviewToken,
            status: payload.shouldConclude ? "COMPLETED" : existing.status,
            currentTopic: payload.topic,
            currentQuestionNumber: payload.questionNumber,
            messages: [...existing.messages, payload.aiMessage],
          },
        };
      });
    },
    []
  );

  const completeInterviewSession = useCallback((candidateId: string) => {
    setSessionsByCandidate((prev) => {
      const existing = prev[candidateId];
      if (!existing) return prev;
      return {
        ...prev,
        [candidateId]: {
          ...existing,
          status: "COMPLETED",
        },
      };
    });
  }, []);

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
      beginActiveSession,
      appendCandidateReply,
      applyAiTurnUpdate,
      completeInterviewSession,
      saveInterviewReport,
      resetInterviewSession,
    }),
    [
      getInterviewSession,
      saveInterviewConfig,
      beginActiveSession,
      appendCandidateReply,
      applyAiTurnUpdate,
      completeInterviewSession,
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
