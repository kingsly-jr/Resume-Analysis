import type { ApiErrorCode } from "@/types/api";
import type { ExtractedCandidateData } from "@/types/candidate";

export type InterviewDifficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type InterviewDurationMinutes = 5 | 15 | 30 | 45;

export type GeminiFemaleVoice = "Kore" | "Aoede" | "Zephyr" | "Leda";

export interface InterviewConfig {
  role: string;
  selectedTechnologies: string[];
  difficulty: InterviewDifficulty;
  durationMinutes: InterviewDurationMinutes;
  voiceName?: GeminiFemaleVoice;
}

export interface InterviewMessage {
  id: string;
  speaker: "AI" | "CANDIDATE";
  text: string;
  questionNumber?: number;
  topic?: string;
  createdAt: string;
}

export interface InternalAnswerEvaluation {
  questionNumber: number;
  topic: string;
  technicalAccuracy: "STRONG" | "PARTIAL" | "WEAK";
  completeness: "COMPLETE" | "INCOMPLETE";
  clarity: "CLEAR" | "UNCLEAR";
  notes: string;
}

export interface CompactResumeDigest {
  candidateName: string | null;
  levelClassification: "FRESHER" | "EXPERIENCED" | "UNCLEAR";
  totalProfessionalExperience: string | null;
  skills: string[];
  workExperience: Array<{
    company: string | null;
    jobTitle: string | null;
    duration: string | null;
    highlights: string[];
  }>;
  projects: Array<{
    name: string | null;
    description: string | null;
    technologies: string[];
  }>;
  education: Array<{
    degree: string | null;
    fieldOfStudy: string | null;
    institution: string | null;
  }>;
}

export interface InterviewCategoryScore {
  category: string;
  score: number;
  summary: string;
}

export interface InterviewQuestionFeedback {
  question: string;
  candidateAnswer: string;
  technicalEvaluation: string;
  whatDidWell: string;
  whatWasMissingOrIncorrect: string;
  suggestedImprovedAnswer: string;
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
  difficulty: InterviewDifficulty;
  durationMinutes: InterviewDurationMinutes;
  elapsedSeconds: number;
  categoryScores: InterviewCategoryScore[];
  strongAreas: string[];
  weakAreas: string[];
  topicsRequiringImprovement: string[];
  learningResources: string[];
  suggestedNextDifficulty: InterviewDifficulty;
  questionFeedback: InterviewQuestionFeedback[];
  improvementRoadmap: InterviewRoadmapItem[];
  generatedAt: string;
  model: string;
}

export interface InterviewStartApiPayload {
  candidateProfile: ExtractedCandidateData;
  config: InterviewConfig;
}

export interface InterviewStartSuccessResponse {
  ok: true;
  sessionId: string;
  interviewToken: string;
  startedAtMs: number;
  expiresAtMs: number;
  reply: string;
  topic: string;
  questionNumber: number;
  model: string;
}

export interface InterviewTurnApiPayload {
  interviewToken: string;
  submissionId: string;
  latestAnswer: string;
  messages: Array<{ speaker: "AI" | "CANDIDATE"; text: string }>;
}

export interface InterviewTurnSuccessResponse {
  ok: true;
  interviewToken: string;
  reply: string;
  topic: string;
  questionNumber: number;
  shouldConclude: boolean;
  remainingSeconds: number;
  model: string;
}

export interface InterviewTtsApiPayload {
  interviewToken: string;
  text: string;
  voiceName?: GeminiFemaleVoice;
}

export interface InterviewReportApiPayload {
  interviewToken: string;
  messages: Array<{ speaker: "AI" | "CANDIDATE"; text: string }>;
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

export type InterviewStartResponse =
  | InterviewStartSuccessResponse
  | InterviewApiErrorResponse;

export type InterviewTurnResponse =
  | InterviewTurnSuccessResponse
  | InterviewApiErrorResponse;

export type InterviewReportResponse =
  | InterviewReportSuccessResponse
  | InterviewApiErrorResponse;
