import type {
  InterviewReportApiPayload,
  InterviewReportResponse,
  InterviewStartApiPayload,
  InterviewStartResponse,
  InterviewTtsApiPayload,
  InterviewTurnApiPayload,
  InterviewTurnResponse,
} from "@/types/interview";

async function postJson<TPayload, TResponse extends { ok: boolean }>(
  url: string,
  payload: TPayload,
  networkErrorMessage: string
): Promise<
  | TResponse
  | {
      ok: false;
      error: { code: "INTERNAL_ERROR"; message: string; retryable: true };
    }
> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const data = (await response.json()) as TResponse;
    if (
      typeof data !== "object" ||
      data === null ||
      typeof data.ok !== "boolean"
    ) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Received an unexpected response format from the server.",
          retryable: true,
        },
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: networkErrorMessage,
        retryable: true,
      },
    };
  }
}

export async function startInterviewSession(
  payload: InterviewStartApiPayload
): Promise<InterviewStartResponse> {
  return postJson<InterviewStartApiPayload, InterviewStartResponse>(
    "/api/interview/start",
    payload,
    "Network error while starting your AI interview. Check your connection and retry."
  );
}

export async function requestInterviewTurn(
  payload: InterviewTurnApiPayload
): Promise<InterviewTurnResponse> {
  return postJson<InterviewTurnApiPayload, InterviewTurnResponse>(
    "/api/interview/turn",
    payload,
    "Network error while contacting the AI interviewer. Check your connection and retry."
  );
}

export async function requestInterviewReport(
  payload: InterviewReportApiPayload
): Promise<InterviewReportResponse> {
  return postJson<InterviewReportApiPayload, InterviewReportResponse>(
    "/api/interview/report",
    payload,
    "Network error while generating your performance report. Check your connection and retry."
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
