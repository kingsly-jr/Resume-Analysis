import { NextResponse } from "next/server";
import { validatePdfBytes, validatePdfMetadata } from "@/lib/validation/pdf";
import type { ApiErrorCode, AnalyzeResumeResponse } from "@/types/api";
import type { AnalysisMeta, ExtractedCandidateData } from "@/types/candidate";

export type AnalyzePdfFn = (pdfBytes: Uint8Array) => Promise<
  | { ok: true; analysis: ExtractedCandidateData; meta: AnalysisMeta }
  | {
      ok: false;
      status: number;
      code: ApiErrorCode;
      message: string;
      retryable: boolean;
    }
>;

export type RateLimitCheckFn = (headers: Headers) => {
  allowed: boolean;
  retryAfterSeconds: number;
};

export interface AnalyzeHandlerDependencies {
  analyzePdf: AnalyzePdfFn;
  checkLimit: RateLimitCheckFn;
}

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
  const body: AnalyzeResumeResponse = {
    ok: false,
    error: { code, message, retryable },
  };
  return NextResponse.json(body, {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders },
  });
}

/**
 * Pure, stateless request processor shared by the Next.js Route Handler and unit tests.
 */
export async function processAnalyzeRequest(
  request: Request,
  deps: AnalyzeHandlerDependencies
): Promise<NextResponse<AnalyzeResumeResponse>> {
  const limit = deps.checkLimit(request.headers);
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many resume analysis requests. Please wait before retrying.",
      true,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Request must be multipart/form-data containing a PDF file.",
      false
    );
  }

  const uploaded = formData.get("file");
  if (!uploaded || !(uploaded instanceof File)) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Missing resume PDF file in request.",
      false
    );
  }

  const metaValidation = validatePdfMetadata({
    fileName: uploaded.name,
    mimeType: uploaded.type,
    byteLength: uploaded.size,
  });

  if (!metaValidation.ok) {
    const status = metaValidation.code === "FILE_TOO_LARGE" ? 413 : 400;
    const code: ApiErrorCode =
      metaValidation.code === "FILE_TOO_LARGE"
        ? "FILE_TOO_LARGE"
        : "INVALID_PDF";
    return jsonError(status, code, metaValidation.message, false);
  }

  let pdfBytes: Uint8Array;
  try {
    const buffer = await uploaded.arrayBuffer();
    pdfBytes = new Uint8Array(buffer);
  } catch {
    return jsonError(
      400,
      "INVALID_PDF",
      "Unable to read uploaded PDF file.",
      false
    );
  }

  const byteValidation = validatePdfBytes(pdfBytes);
  if (!byteValidation.ok) {
    const status = byteValidation.code === "FILE_TOO_LARGE" ? 413 : 400;
    const code: ApiErrorCode =
      byteValidation.code === "FILE_TOO_LARGE"
        ? "FILE_TOO_LARGE"
        : "INVALID_PDF";
    return jsonError(status, code, byteValidation.message, false);
  }

  try {
    const result = await deps.analyzePdf(pdfBytes);
    if (!result.ok) {
      return jsonError(
        result.status,
        result.code,
        result.message,
        result.retryable
      );
    }

    const body: AnalyzeResumeResponse = {
      ok: true,
      analysis: result.analysis,
      meta: result.meta,
    };

    return NextResponse.json(body, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Unexpected error while processing resume analysis. Please retry.",
      true
    );
  }
}
