import type { AnalysisMeta, ExtractedCandidateData } from "@/types/candidate";

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "INVALID_PDF"
  | "FILE_TOO_LARGE"
  | "RATE_LIMITED"
  | "AI_CONFIG_ERROR"
  | "AI_PROVIDER_ERROR"
  | "AI_INVALID_RESPONSE"
  | "TIMEOUT"
  | "SESSION_EXPIRED"
  | "INTERNAL_ERROR";

export interface AnalyzeResumeSuccessResponse {
  ok: true;
  analysis: ExtractedCandidateData;
  meta: AnalysisMeta;
}

export interface AnalyzeResumeErrorResponse {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    retryable: boolean;
  };
}

export type AnalyzeResumeResponse =
  | AnalyzeResumeSuccessResponse
  | AnalyzeResumeErrorResponse;
