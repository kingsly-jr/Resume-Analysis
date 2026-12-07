import { afterEach, describe, expect, test } from "bun:test";
import { analyzeResumeFile } from "@/services/client/analyze-resume";
import { fetchApiJsonWithTimeout } from "@/services/client/fetch-api-json";
import { requestInterviewTurn } from "@/services/client/interview-client";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("Client API Timeout & Non-JSON 504 Resilience", () => {
  test("analyzeResumeFile maps non-JSON 504 gateway timeout responses to retryable TIMEOUT", async () => {
    globalThis.fetch = (async () =>
      new Response("<html>504 Gateway Timeout</html>", {
        status: 504,
        headers: { "Content-Type": "text/html" },
      })) as unknown as typeof fetch;

    const fakePdf = new File(["%PDF-1.4\n%%EOF\n"], "resume.pdf", {
      type: "application/pdf",
    });

    const result = await analyzeResumeFile(fakePdf, 2_000);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("TIMEOUT");
      expect(result.error.retryable).toBe(true);
    }
  });

  test("fetchApiJsonWithTimeout maps client AbortError timeout to retryable TIMEOUT", async () => {
    globalThis.fetch = (async (
      _url: RequestInfo | URL,
      init?: RequestInit
    ) => {
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const abortErr = new Error("Aborted");
          abortErr.name = "AbortError";
          reject(abortErr);
        });
      });
    }) as unknown as typeof fetch;

    const result = await fetchApiJsonWithTimeout<{ ok: true }>(
      "/api/interview/turn",
      { method: "POST", body: "{}" },
      {
        timeoutMs: 25,
        timeoutMessage: "Timed out waiting for server.",
        networkErrorMessage: "Network failure.",
      }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("TIMEOUT");
      expect(result.error.retryable).toBe(true);
    }
  });

  test("requestInterviewTurn maps non-JSON 503 HTML proxy error to retryable AI_PROVIDER_ERROR", async () => {
    globalThis.fetch = (async () =>
      new Response("Service Unavailable", { status: 503 })) as unknown as typeof fetch;

    const nonJson503 = await requestInterviewTurn({
      interviewToken: "tok.sig",
      submissionId: "sub-2",
      latestAnswer: "Test answer",
      messages: [{ speaker: "AI", text: "Question?" }],
    });

    expect(nonJson503.ok).toBe(false);
    if (!nonJson503.ok) {
      expect(nonJson503.error.code).toBe("AI_PROVIDER_ERROR");
      expect(nonJson503.error.retryable).toBe(true);
    }
  });
});
