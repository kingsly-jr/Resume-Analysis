import type { AnalyzeResumeResponse } from "@/types/api";

/**
 * Sends an in-memory PDF File to the stateless Next.js Route Handler for Gemini analysis.
 */
export async function analyzeResumeFile(
  file: File
): Promise<AnalyzeResumeResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);

  try {
    const response = await fetch("/api/resumes/analyze", {
      method: "POST",
      body: formData,
      cache: "no-store",
    });

    const data = (await response.json()) as AnalyzeResumeResponse;
    if (typeof data !== "object" || data === null || typeof data.ok !== "boolean") {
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
        message:
          "Network error while contacting the analysis service. Check your connection and retry.",
        retryable: true,
      },
    };
  }
}
