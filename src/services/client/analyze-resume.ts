import { fetchApiJsonWithTimeout } from "@/services/client/fetch-api-json";
import type { AnalyzeResumeResponse } from "@/types/api";

const RESUME_ANALYZE_CLIENT_TIMEOUT_MS = 40_000;

/**
 * Sends an in-memory PDF File to the stateless Next.js Route Handler for Gemini analysis.
 */
export async function analyzeResumeFile(
  file: File,
  timeoutMs = RESUME_ANALYZE_CLIENT_TIMEOUT_MS
): Promise<AnalyzeResumeResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);

  return fetchApiJsonWithTimeout<AnalyzeResumeResponse>(
    "/api/resumes/analyze",
    {
      method: "POST",
      body: formData,
    },
    {
      timeoutMs,
      timeoutMessage:
        "Resume analysis timed out while waiting for the AI provider. Please retry.",
      networkErrorMessage:
        "Network error while contacting the analysis service. Check your connection and retry.",
    }
  );
}
