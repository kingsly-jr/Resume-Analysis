import "server-only";

import type { GenerateContentParameters } from "@google/genai";
import { GeminiConfigError } from "@/services/server/gemini-client";
import type { ApiErrorCode } from "@/types/api";

export interface GeminiFailureResult {
  ok: false;
  status: number;
  code: ApiErrorCode;
  message: string;
  retryable: boolean;
}

export interface GeminiInlineAudioCandidate {
  content?: {
    parts?: Array<{
      inlineData?: {
        data?: string;
        mimeType?: string;
      };
    }>;
  };
}

export interface GeminiGenerateContentClient {
  models: {
    generateContent: (params: GenerateContentParameters) => Promise<{
      text?: string;
      candidates?: GeminiInlineAudioCandidate[];
    }>;
  };
}

export function mapGeminiProviderError(
  error: unknown,
  contextLabel = "AI request"
): GeminiFailureResult {
  if (error instanceof GeminiConfigError) {
    return {
      ok: false,
      status: 503,
      code: "AI_CONFIG_ERROR",
      message:
        "Resume analysis service is not configured yet. Please set GEMINI_API_KEY on the server.",
      retryable: false,
    };
  }

  if (error instanceof Error && error.name === "AbortError") {
    return {
      ok: false,
      status: 504,
      code: "TIMEOUT",
      message: `${contextLabel} timed out while waiting for the AI provider. Please retry.`,
      retryable: true,
    };
  }

  const maybeStatus =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : "";

  if (
    maybeStatus === 429 ||
    rawMessage.includes("429") ||
    rawMessage.includes("quota") ||
    rawMessage.includes("rate limit")
  ) {
    return {
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message:
        "AI provider rate limit reached. Please wait briefly and retry.",
      retryable: true,
    };
  }

  if (
    maybeStatus === 401 ||
    maybeStatus === 403 ||
    rawMessage.includes("api key") ||
    rawMessage.includes("unauthorized")
  ) {
    return {
      ok: false,
      status: 503,
      code: "AI_CONFIG_ERROR",
      message:
        "Server AI credentials could not be authenticated. Please verify server configuration.",
      retryable: false,
    };
  }

  if (
    maybeStatus === 503 ||
    rawMessage.includes("503") ||
    rawMessage.includes("unavailable") ||
    rawMessage.includes("high demand")
  ) {
    return {
      ok: false,
      status: 503,
      code: "AI_PROVIDER_ERROR",
      message:
        "Gemini AI models are currently experiencing high demand (503). Please retry in a moment.",
      retryable: true,
    };
  }

  return {
    ok: false,
    status: 502,
    code: "AI_PROVIDER_ERROR",
    message: `Unable to complete ${contextLabel.toLowerCase()} with the AI service right now. Please retry.`,
    retryable: true,
  };
}

export function shouldFallbackToNextModel(error: unknown): boolean {
  if (error instanceof GeminiConfigError) {
    return false;
  }
  if (error instanceof Error && error.name === "AbortError") {
    return true;
  }

  const maybeStatus =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : "";

  if (
    maybeStatus === 401 ||
    maybeStatus === 403 ||
    rawMessage.includes("api key") ||
    rawMessage.includes("unauthorized")
  ) {
    return false;
  }

  return (
    maybeStatus === 503 ||
    maybeStatus === 500 ||
    maybeStatus === 429 ||
    maybeStatus === 404 ||
    rawMessage.includes("503") ||
    rawMessage.includes("unavailable") ||
    rawMessage.includes("high demand") ||
    rawMessage.includes("rate limit") ||
    rawMessage.includes("not found") ||
    rawMessage.includes("fetch failed") ||
    rawMessage.includes("network")
  );
}

const MIN_FALLBACK_BUDGET_MS = 2_000;

export function computeBoundedAttemptTimeoutMs(
  attemptTimeoutMs: number,
  deadlineMs: number
): number | null {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs < Math.min(MIN_FALLBACK_BUDGET_MS, attemptTimeoutMs)) {
    return null;
  }
  return Math.max(250, Math.min(attemptTimeoutMs, remainingMs));
}

export async function waitBrieflyBeforeFallback(
  deadlineMs: number,
  maxDelayMs = 300
): Promise<void> {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= MIN_FALLBACK_BUDGET_MS + maxDelayMs) {
    return;
  }
  const delayMs = Math.min(maxDelayMs, Math.floor(150 + Math.random() * 150));
  await new Promise((resolve) => setTimeout(resolve, delayMs));
}
