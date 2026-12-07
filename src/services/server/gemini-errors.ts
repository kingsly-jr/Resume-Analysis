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
  finishReason?: string;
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

  const maybeStatus = getHttpStatus(error);
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : "";

  if (isQuotaExhaustedError(error)) {
    return {
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message:
        "AI provider quota has been exhausted. Please verify billing or quota limits before retrying.",
      retryable: false,
    };
  }

  if (
    maybeStatus === 429 ||
    rawMessage.includes("429") ||
    rawMessage.includes("rate limit") ||
    rawMessage.includes("resource exhausted")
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

function getHttpStatus(error: unknown): number | undefined {
  return typeof error === "object" && error !== null && "status" in error
    ? Number((error as { status?: unknown }).status)
    : undefined;
}

/**
 * Distinguishes hard quota exhaustion (non-retryable) from temporary 429 rate-limit bursts.
 */
export function isQuotaExhaustedError(error: unknown): boolean {
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : "";
  return (
    rawMessage.includes("exceeded your current quota") ||
    rawMessage.includes("quota exceeded") ||
    rawMessage.includes("plan and billing") ||
    rawMessage.includes("daily limit") ||
    rawMessage.includes("limit: 0") ||
    rawMessage.includes("billing")
  );
}

/**
 * Returns true only for temporary provider overload / rate-limit / transient network hiccups
 * that are safe to retry once within the request budget (excludes AbortError, 4xx, and quota exhaustion).
 */
export function isTemporaryOverloadError(error: unknown): boolean {
  if (error instanceof GeminiConfigError) {
    return false;
  }
  if (error instanceof Error && error.name === "AbortError") {
    return false;
  }
  if (isQuotaExhaustedError(error)) {
    return false;
  }

  const maybeStatus = getHttpStatus(error);
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : "";

  if (
    maybeStatus === 400 ||
    maybeStatus === 401 ||
    maybeStatus === 403 ||
    maybeStatus === 404
  ) {
    return false;
  }

  return (
    maybeStatus === 503 ||
    maybeStatus === 500 ||
    maybeStatus === 429 ||
    rawMessage.includes("503") ||
    rawMessage.includes("unavailable") ||
    rawMessage.includes("high demand") ||
    rawMessage.includes("rate limit") ||
    rawMessage.includes("resource exhausted") ||
    rawMessage.includes("fetch failed") ||
    rawMessage.includes("network")
  );
}

function readHeaderValue(headers: unknown, name: string): string | null {
  if (!headers || typeof headers !== "object") return null;
  if ("get" in headers && typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name);
  }
  const target = name.toLowerCase();
  for (const [key, val] of Object.entries(headers as Record<string, unknown>)) {
    if (key.toLowerCase() === target && typeof val === "string") {
      return val;
    }
  }
  return null;
}

/**
 * Parses `Retry-After` (seconds or HTTP-date) or message delay hint into milliseconds.
 */
export function extractRetryAfterMs(error: unknown): number | null {
  if (typeof error === "object" && error !== null) {
    const record = error as {
      headers?: unknown;
      response?: { headers?: unknown };
    };
    const rawHeader =
      readHeaderValue(record.response?.headers, "retry-after") ??
      readHeaderValue(record.headers, "retry-after");
    if (rawHeader) {
      const trimmed = rawHeader.trim();
      const asSeconds = Number(trimmed);
      if (Number.isFinite(asSeconds) && asSeconds >= 0) {
        return Math.round(asSeconds * 1000);
      }
      const asDate = Date.parse(trimmed);
      if (Number.isFinite(asDate)) {
        return Math.max(0, asDate - Date.now());
      }
    }
  }

  const rawMessage = error instanceof Error ? error.message : "";
  const hintMatch = /retry\s+(?:in|after)\s+(\d+(?:\.\d+)?)\s*s/i.exec(
    rawMessage
  );
  if (hintMatch?.[1]) {
    const sec = Number.parseFloat(hintMatch[1]);
    if (Number.isFinite(sec) && sec >= 0) {
      return Math.round(sec * 1000);
    }
  }

  return null;
}

export function shouldFallbackToNextModel(error: unknown): boolean {
  if (error instanceof GeminiConfigError) {
    return false;
  }
  if (isQuotaExhaustedError(error)) {
    return false;
  }
  if (error instanceof Error && error.name === "AbortError") {
    return true;
  }

  const maybeStatus = getHttpStatus(error);
  const rawMessage =
    error instanceof Error ? error.message.toLowerCase() : "";

  if (
    maybeStatus === 400 ||
    maybeStatus === 401 ||
    maybeStatus === 403 ||
    rawMessage.includes("api key") ||
    rawMessage.includes("unauthorized")
  ) {
    return false;
  }

  return (
    maybeStatus === 404 ||
    rawMessage.includes("not found") ||
    isTemporaryOverloadError(error)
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

/**
 * Waits before a Pass-2 overload retry, honoring Retry-After when available.
 * Returns `false` if waiting would exceed the remaining request deadline budget.
 */
export async function waitBeforeOverloadRetry(
  deadlineMs: number,
  retryAfterMs: number | null,
  defaultDelayMs = 800
): Promise<boolean> {
  const waitMs =
    retryAfterMs !== null ? Math.max(200, retryAfterMs) : defaultDelayMs;
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= MIN_FALLBACK_BUDGET_MS + waitMs) {
    return false;
  }
  await new Promise((resolve) => setTimeout(resolve, waitMs));
  return true;
}

export async function executeWithGeminiFallback<T>(params: {
  client: GeminiGenerateContentClient;
  models: string[];
  contextLabel: string;
  attemptTimeoutMs: number;
  totalBudgetMs: number;
  buildRequest: (
    model: string,
    abortSignal: AbortSignal
  ) => GenerateContentParameters;
  parseResponse: (
    response: { text?: string; candidates?: GeminiInlineAudioCandidate[] },
    model: string
  ) => { ok: true; value: T } | { ok: false; failure?: GeminiFailureResult };
}): Promise<T | GeminiFailureResult> {
  const {
    client,
    models,
    contextLabel,
    attemptTimeoutMs,
    totalBudgetMs,
    buildRequest,
    parseResponse,
  } = params;

  const deadlineMs = Date.now() + totalBudgetMs;
  const timedOutModels = new Set<string>();
  const overloadCandidates: Array<{
    model: string;
    retryAfterMs: number | null;
  }> = [];
  const queuedOverloadSet = new Set<string>();
  let lastError: unknown = null;

  const trySingleModel = async (
    model: string,
    recordOverloadForRetry: boolean
  ): Promise<
    | { status: "SUCCESS"; value: T }
    | { status: "TERMINAL"; failure: GeminiFailureResult }
    | { status: "BUDGET_EXHAUSTED" }
    | { status: "FALLBACK" }
  > => {
    const boundedTimeoutMs = computeBoundedAttemptTimeoutMs(
      attemptTimeoutMs,
      deadlineMs
    );
    if (boundedTimeoutMs === null) {
      return { status: "BUDGET_EXHAUSTED" };
    }

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), boundedTimeoutMs);

    try {
      const response = await client.models.generateContent(
        buildRequest(model, controller.signal)
      );

      if (response.candidates?.[0]?.finishReason === "MAX_TOKENS") {
        return {
          status: "TERMINAL",
          failure: {
            ok: false,
            status: 502,
            code: "AI_INVALID_RESPONSE",
            message: `${contextLabel} output was truncated before completion. Please retry.`,
            retryable: true,
          },
        };
      }

      const parsed = parseResponse(response, model);
      if (!parsed.ok) {
        return {
          status: "TERMINAL",
          failure: parsed.failure ?? {
            ok: false,
            status: 502,
            code: "AI_INVALID_RESPONSE",
            message: "AI output did not pass structured validation. Please retry.",
            retryable: true,
          },
        };
      }

      return { status: "SUCCESS", value: parsed.value };
    } catch (error) {
      lastError = error;
      if (!shouldFallbackToNextModel(error)) {
        return {
          status: "TERMINAL",
          failure: mapGeminiProviderError(error, contextLabel),
        };
      }

      if (error instanceof Error && error.name === "AbortError") {
        timedOutModels.add(model);
      } else if (
        recordOverloadForRetry &&
        isTemporaryOverloadError(error) &&
        !queuedOverloadSet.has(model)
      ) {
        queuedOverloadSet.add(model);
        overloadCandidates.push({
          model,
          retryAfterMs: extractRetryAfterMs(error),
        });
      }

      return { status: "FALLBACK" };
    } finally {
      clearTimeout(timeoutHandle);
    }
  };

  // Pass 1: try each configured model once in order.
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i]!;
    const attempt = await trySingleModel(model, true);
    if (attempt.status === "SUCCESS") {
      return attempt.value;
    }
    if (attempt.status === "TERMINAL") {
      return attempt.failure;
    }
    if (attempt.status === "BUDGET_EXHAUSTED") {
      break;
    }
    if (i + 1 < models.length) {
      await waitBrieflyBeforeFallback(deadlineMs);
    }
  }

  // Pass 2: bounded recovery ONLY for models that hit temporary 503/rate-limit errors (never timed-out models).
  const defaultRetryDelayMs = totalBudgetMs >= 5_000 ? 600 : 10;
  for (const candidate of overloadCandidates) {
    if (timedOutModels.has(candidate.model)) {
      continue;
    }
    const canWait = await waitBeforeOverloadRetry(
      deadlineMs,
      candidate.retryAfterMs,
      defaultRetryDelayMs
    );
    if (!canWait) {
      break;
    }
    const attempt = await trySingleModel(candidate.model, false);
    if (attempt.status === "SUCCESS") {
      return attempt.value;
    }
    if (attempt.status === "TERMINAL") {
      return attempt.failure;
    }
    if (attempt.status === "BUDGET_EXHAUSTED") {
      break;
    }
  }

  return mapGeminiProviderError(lastError, contextLabel);
}
