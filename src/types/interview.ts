import type { ApiErrorCode } from "@/types/api";
import type { ExtractedCandidateData } from "@/types/candidate";

export type InterviewDifficulty = "BEGINNER" | "INTERMEDIATE" | "SENIOR";

export type InterviewDurationMinutes = 5 | 10 | 15 | 30;

export interface InterviewConfig {
  role: string;
  difficulty: InterviewDifficulty;
  durationMinutes: InterviewDurationMinutes;
}

export interface InterviewMessage {
  id: string;
  speaker: "AI" | "CANDIDATE";
  text: string;
  createdAt: string;
}

export interface InterviewCategoryScore {
  category: string;
  score: number;
  summary: string;
}

export interface InterviewQuestionFeedback {
  question: string;
  assessment: string;
  improvementTip: string;
}

export interface InterviewRoadmapItem {
  phase: string;
  focus: string;
  action: string;
}

export interface InterviewPerformanceReport {
  overallScore: number;
  readinessVerdict: string;
  executiveSummary: string;
  categoryScores: InterviewCategoryScore[];
  strengths: string[];
  areasToImprove: string[];
  questionFeedback: InterviewQuestionFeedback[];
  improvementRoadmap: InterviewRoadmapItem[];
  generatedAt: string;
  model: string;
}

export interface InterviewTurnApiPayload {
  candidateProfile: ExtractedCandidateData;
  config: InterviewConfig;
  messages: Array<{ speaker: "AI" | "CANDIDATE"; text: string }>;
  remainingSeconds: number;
}

export interface InterviewTurnSuccessResponse {
  ok: true;
  reply: string;
  topic: string;
  questionNumber: number;
  shouldConclude: boolean;
  model: string;
}

export interface InterviewReportApiPayload {
  candidateProfile: ExtractedCandidateData;
  config: InterviewConfig;
  messages: Array<{ speaker: "AI" | "CANDIDATE"; text: string }>;
  elapsedSeconds: number;
}

export interface InterviewReportSuccessResponse {
  ok: true;
  report: InterviewPerformanceReport;
}

export interface InterviewApiErrorResponse {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    retryable: boolean;
  };
}

export type InterviewTurnResponse =
  | InterviewTurnSuccessResponse
  | InterviewApiErrorResponse;

export type InterviewReportResponse =
  | InterviewReportSuccessResponse
  | InterviewApiErrorResponse;
