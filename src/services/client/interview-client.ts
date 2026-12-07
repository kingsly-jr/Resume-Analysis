import { fetchApiJsonWithTimeout } from "@/services/client/fetch-api-json";
import type {
  InterviewReportApiPayload,
  InterviewReportResponse,
  InterviewStartApiPayload,
  InterviewStartResponse,
  InterviewTtsApiPayload,
  InterviewTurnApiPayload,
  InterviewTurnResponse,
} from "@/types/interview";

const INTERACTIVE_CLIENT_TIMEOUT_MS = 35_000;
const REPORT_CLIENT_TIMEOUT_MS = 45_000;

async function postJson<TPayload, TResponse extends { ok: boolean }>(
  url: string,
  payload: TPayload,
  options: {
    timeoutMs: number;
    timeoutMessage: string;
    networkErrorMessage: string;
  }
): Promise<
  | TResponse
  | {
      ok: false;
      error: { code: "TIMEOUT" | "AI_PROVIDER_ERROR" | "INTERNAL_ERROR"; message: string; retryable: boolean };
    }
> {
  return fetchApiJsonWithTimeout<TResponse>(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    options
  ) as Promise<
    | TResponse
    | {
        ok: false;
        error: {
          code: "TIMEOUT" | "AI_PROVIDER_ERROR" | "INTERNAL_ERROR";
          message: string;
          retryable: boolean;
        };
      }
  >;
}

export async function startInterviewSession(
  payload: InterviewStartApiPayload
): Promise<InterviewStartResponse> {
  return postJson<InterviewStartApiPayload, InterviewStartResponse>(
    "/api/interview/start",
    payload,
    {
      timeoutMs: INTERACTIVE_CLIENT_TIMEOUT_MS,
      timeoutMessage:
        "Starting the interview timed out while waiting for the AI interviewer. Please retry.",
      networkErrorMessage:
        "Network error while starting your AI interview. Check your connection and retry.",
    }
  );
}

export async function requestInterviewTurn(
  payload: InterviewTurnApiPayload
): Promise<InterviewTurnResponse> {
  return postJson<InterviewTurnApiPayload, InterviewTurnResponse>(
    "/api/interview/turn",
    payload,
    {
      timeoutMs: INTERACTIVE_CLIENT_TIMEOUT_MS,
      timeoutMessage:
        "Interview turn evaluation timed out while waiting for the AI provider. Please retry.",
      networkErrorMessage:
        "Network error while contacting the AI interviewer. Check your connection and retry.",
    }
  );
}

export async function requestInterviewReport(
  payload: InterviewReportApiPayload
): Promise<InterviewReportResponse> {
  return postJson<InterviewReportApiPayload, InterviewReportResponse>(
    "/api/interview/report",
    payload,
    {
      timeoutMs: REPORT_CLIENT_TIMEOUT_MS,
      timeoutMessage:
        "Performance report generation timed out while waiting for the AI provider. Please retry.",
      networkErrorMessage:
        "Network error while generating your performance report. Check your connection and retry.",
    }
  );
}

export async function fetchInterviewSpeechAudio(
  payload: InterviewTtsApiPayload
): Promise<{ ok: true; audioBlob: Blob } | { ok: false; message: string }> {
  try {
    const response = await fetch("/api/interview/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        message: "Unable to synthesize Gemini voice right now.",
      };
    }

    const audioBlob = await response.blob();
    if (audioBlob.size === 0) {
      return { ok: false, message: "Received empty audio stream." };
    }

    return { ok: true, audioBlob };
  } catch {
    return { ok: false, message: "Network error while loading AI voice." };
  }
}
