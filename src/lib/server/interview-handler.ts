import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildCompactResumeDigest,
  signInterviewToken,
  verifyInterviewToken,
} from "@/lib/server/interview-session-token";
import {
  InterviewReportRequestSchema,
  InterviewStartRequestSchema,
  InterviewTtsRequestSchema,
  InterviewTurnRequestSchema,
} from "@/lib/validation/interview-schema";
import type { RateLimitCheckFn } from "@/lib/server/analyze-handler";
import type {
  InterviewReportServerResult,
  InterviewTurnAdvanceServerResult,
  OpeningQuestionServerResult,
} from "@/services/server/gemini-interview-service";
import type { InterviewTtsServerResult } from "@/services/server/gemini-tts-service";
import type { ApiErrorCode } from "@/types/api";
import type {
  CompactResumeDigest,
  GeminiFemaleVoice,
  InternalAnswerEvaluation,
  InterviewApiErrorResponse,
  InterviewConfig,
  InterviewReportResponse,
  InterviewStartResponse,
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

export async function processInterviewStartRequest(
  request: Request,
  deps: {
    checkLimit: RateLimitCheckFn;
    runOpening: (params: {
      config: InterviewConfig;
      resumeDigest: CompactResumeDigest;
    }) => Promise<OpeningQuestionServerResult>;
    nowMs?: () => number;
    signingSecret?: string;
  }
): Promise<NextResponse<InterviewStartResponse>> {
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

  const validated = InterviewStartRequestSchema.safeParse(parsedJson.data);
  if (!validated.success) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Invalid interview start configuration or resume profile.",
      false
    );
  }

  const { candidateProfile, config } = validated.data;
  const resumeDigest = buildCompactResumeDigest(
    candidateProfile,
    config.selectedTechnologies
  );

  try {
    const opening = await deps.runOpening({ config, resumeDigest });
    if (!opening.ok) {
      return jsonError(
        opening.status,
        opening.code,
        opening.message,
        opening.retryable
      );
    }

    const startedAtMs = deps.nowMs ? deps.nowMs() : Date.now();
    const expiresAtMs = startedAtMs + config.durationMinutes * 60_000;
    const sessionId = randomUUID();

    const interviewToken = signInterviewToken(
      {
        sessionId,
        startedAtMs,
        expiresAtMs,
        config,
        resumeDigest,
        seenSubmissionIds: [],
        internalEvaluations: [],
      },
      deps.signingSecret
    );

    return NextResponse.json(
      {
        ok: true,
        sessionId,
        interviewToken,
        startedAtMs,
        expiresAtMs,
        reply: opening.reply,
        topic: opening.topic,
        questionNumber: opening.questionNumber,
        model: opening.model,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Unexpected error while initializing your AI interview.",
      true
    );
  }
}

export async function processInterviewTurnRequest(
  request: Request,
  deps: {
    checkLimit: RateLimitCheckFn;
    runTurn: (params: {
      config: InterviewConfig;
      resumeDigest: CompactResumeDigest;
      messages: Array<{ speaker: "AI" | "CANDIDATE"; text: string }>;
      latestAnswer: string;
      remainingSeconds: number;
      priorEvaluations: InternalAnswerEvaluation[];
    }) => Promise<InterviewTurnAdvanceServerResult>;
    nowMs?: () => number;
    signingSecret?: string;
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

  const nowMs = deps.nowMs ? deps.nowMs() : Date.now();
  const verification = verifyInterviewToken(validated.data.interviewToken, {
    nowMs,
    enforceActiveWindow: true,
    secretOverride: deps.signingSecret,
  });

  if (!verification.ok) {
    if (verification.reason === "EXPIRED") {
      return jsonError(
        410,
        "SESSION_EXPIRED",
        "The configured interview duration has expired. You can now view your performance report.",
        false
      );
    }
    return jsonError(
      401,
      "INVALID_REQUEST",
      "Invalid or tampered interview session token.",
      false
    );
  }

  const { claims } = verification;
  if (claims.seenSubmissionIds.includes(validated.data.submissionId)) {
    return jsonError(
      409,
      "INVALID_REQUEST",
      "Duplicate answer submission detected and ignored.",
      false
    );
  }

  const remainingSeconds = Math.max(
    0,
    Math.floor((claims.expiresAtMs - nowMs) / 1000)
  );

  try {
    const result = await deps.runTurn({
      config: claims.config,
      resumeDigest: claims.resumeDigest,
      messages: validated.data.messages,
      latestAnswer: validated.data.latestAnswer,
      remainingSeconds,
      priorEvaluations: claims.internalEvaluations,
    });

    if (!result.ok) {
      return jsonError(
        result.status,
        result.code,
        result.message,
        result.retryable
      );
    }

    const updatedToken = signInterviewToken(
      {
        ...claims,
        seenSubmissionIds: [
          ...claims.seenSubmissionIds,
          validated.data.submissionId,
        ],
        internalEvaluations: [
          ...claims.internalEvaluations,
          result.internalEvaluation,
        ],
      },
      deps.signingSecret
    );

    return NextResponse.json(
      {
        ok: true,
        interviewToken: updatedToken,
        reply: result.reply,
        topic: result.topic,
        questionNumber: result.questionNumber,
        shouldConclude: result.shouldConclude || remainingSeconds <= 5,
        remainingSeconds,
        model: result.model,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Unexpected error while processing your interview response.",
      true
    );
  }
}

export async function processInterviewReportRequest(
  request: Request,
  deps: {
    checkLimit: RateLimitCheckFn;
    runReport: (params: {
      config: InterviewConfig;
      resumeDigest: CompactResumeDigest;
      messages: Array<{ speaker: "AI" | "CANDIDATE"; text: string }>;
      internalEvaluations: InternalAnswerEvaluation[];
      elapsedSeconds: number;
    }) => Promise<InterviewReportServerResult>;
    nowMs?: () => number;
    signingSecret?: string;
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

  const nowMs = deps.nowMs ? deps.nowMs() : Date.now();
  const verification = verifyInterviewToken(validated.data.interviewToken, {
    nowMs,
    enforceActiveWindow: false,
    secretOverride: deps.signingSecret,
  });

  if (!verification.ok) {
    return jsonError(
      401,
      "INVALID_REQUEST",
      "Invalid or missing interview session token for report generation.",
      false
    );
  }

  const { claims } = verification;
  const maxDurationSeconds = claims.config.durationMinutes * 60;
  const elapsedSeconds = Math.min(
    maxDurationSeconds,
    Math.max(1, Math.floor((nowMs - claims.startedAtMs) / 1000))
  );

  try {
    const result = await deps.runReport({
      config: claims.config,
      resumeDigest: claims.resumeDigest,
      messages: validated.data.messages,
      internalEvaluations: claims.internalEvaluations,
      elapsedSeconds,
    });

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

export async function processInterviewTtsRequest(
  request: Request,
  deps: {
    checkLimit: RateLimitCheckFn;
    runTts: (params: {
      text: string;
      voiceName?: GeminiFemaleVoice;
    }) => Promise<InterviewTtsServerResult>;
    nowMs?: () => number;
    signingSecret?: string;
  }
): Promise<Response> {
  const limit = deps.checkLimit(request.headers);
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many voice synthesis requests. Please pause briefly and retry.",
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

  const validated = InterviewTtsRequestSchema.safeParse(parsedJson.data);
  if (!validated.success) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Invalid voice synthesis payload.",
      false
    );
  }

  const nowMs = deps.nowMs ? deps.nowMs() : Date.now();
  const verification = verifyInterviewToken(validated.data.interviewToken, {
    nowMs,
    enforceActiveWindow: false,
    secretOverride: deps.signingSecret,
  });

  if (!verification.ok) {
    return jsonError(
      401,
      "INVALID_REQUEST",
      "Invalid or missing interview session token for voice playback.",
      false
    );
  }

  const voiceName: GeminiFemaleVoice =
    validated.data.voiceName ?? verification.claims.config.voiceName ?? "Kore";

  try {
    const result = await deps.runTts({
      text: validated.data.text,
      voiceName,
    });

    if (!result.ok) {
      return jsonError(
        result.status,
        result.code,
        result.message,
        result.retryable
      );
    }

    return new Response(Buffer.from(result.audioBytes), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": result.contentType,
      },
    });
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Unexpected error while synthesizing interview voice.",
      true
    );
  }
}
