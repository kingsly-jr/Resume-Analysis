import { NextResponse } from "next/server";
import {
  InterviewReportRequestSchema,
  InterviewTurnRequestSchema,
} from "@/lib/validation/interview-schema";
import type { RateLimitCheckFn } from "@/lib/server/analyze-handler";
import type {
  InterviewReportServerResult,
  InterviewTurnServerResult,
} from "@/services/server/gemini-interview-service";
import type { ApiErrorCode } from "@/types/api";
import type {
  InterviewApiErrorResponse,
  InterviewReportApiPayload,
  InterviewReportResponse,
  InterviewTurnApiPayload,
  InterviewTurnResponse,
} from "@/types/interview";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
} as const;

function jsonError(
  status: number,
  code: ApiErrorCode,
  message: string,
  retryable: boolean,
  extraHeaders?: Record<string, string>
) {
  const body: InterviewApiErrorResponse = {
    ok: false,
    error: { code, message, retryable },
  };

  return NextResponse.json(body, {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders },
  });
}

async function parseJsonRequest<T>(
  request: Request
): Promise<{ ok: true; data: T } | { ok: false }> {
  try {
    const data = (await request.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}

export async function processInterviewTurnRequest(
  request: Request,
  deps: {
    checkLimit: RateLimitCheckFn;
    runTurn: (
      payload: InterviewTurnApiPayload
    ) => Promise<InterviewTurnServerResult>;
  }
): Promise<NextResponse<InterviewTurnResponse>> {
  const limit = deps.checkLimit(request.headers);
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many interview requests. Please pause briefly and retry.",
      true,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  const parsedJson = await parseJsonRequest<unknown>(request);
  if (!parsedJson.ok) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Request body must be valid JSON.",
      false
    );
  }

  const validated = InterviewTurnRequestSchema.safeParse(parsedJson.data);
  if (!validated.success) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Invalid interview turn payload.",
      false
    );
  }

  try {
    const result = await deps.runTurn(validated.data);
    if (!result.ok) {
      return jsonError(
        result.status,
        result.code,
        result.message,
        result.retryable
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Unexpected error while generating the next interview question.",
      true
    );
  }
}

export async function processInterviewReportRequest(
  request: Request,
  deps: {
    checkLimit: RateLimitCheckFn;
    runReport: (
      payload: InterviewReportApiPayload
    ) => Promise<InterviewReportServerResult>;
  }
): Promise<NextResponse<InterviewReportResponse>> {
  const limit = deps.checkLimit(request.headers);
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many report requests. Please pause briefly and retry.",
      true,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  const parsedJson = await parseJsonRequest<unknown>(request);
  if (!parsedJson.ok) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Request body must be valid JSON.",
      false
    );
  }

  const validated = InterviewReportRequestSchema.safeParse(parsedJson.data);
  if (!validated.success) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Invalid interview report payload. At least one message is required.",
      false
    );
  }

  try {
    const result = await deps.runReport(validated.data);
    if (!result.ok) {
      return jsonError(
        result.status,
        result.code,
        result.message,
        result.retryable
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Unexpected error while generating the performance report.",
      true
    );
  }
}
