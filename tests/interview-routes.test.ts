import { describe, expect, mock, test } from "bun:test";
import {
  processInterviewReportRequest,
  processInterviewTurnRequest,
} from "@/lib/server/interview-handler";
import { EMPTY_EXTRACTED_DATA } from "@/lib/candidate/merge-profile";
import type { InterviewReportResponse, InterviewTurnResponse } from "@/types/interview";

void mock.module("server-only", () => ({}));

function makeJsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Interview Route Handlers", () => {
  test("POST /api/interview/turn returns 429 with Retry-After and no-store when rate limited", async () => {
    const res = await processInterviewTurnRequest(
      makeJsonRequest("http://localhost/api/interview/turn", {}),
      {
        checkLimit: () => ({ allowed: false, retryAfterSeconds: 25 }),
        runTurn: async () => {
          throw new Error("Should not run");
        },
      }
    );

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("25");
    expect(res.headers.get("Cache-Control")).toContain("no-store");
  });

  test("POST /api/interview/turn returns 200 with structured question turn", async () => {
    const res = await processInterviewTurnRequest(
      makeJsonRequest("http://localhost/api/interview/turn", {
        candidateProfile: EMPTY_EXTRACTED_DATA,
        config: {
          role: "Frontend Engineer",
          difficulty: "INTERMEDIATE",
          durationMinutes: 10,
        },
        messages: [],
        remainingSeconds: 600,
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        runTurn: async () => ({
          ok: true,
          reply: "Welcome! Walk me through your main TypeScript project.",
          topic: "Project Architecture",
          questionNumber: 1,
          shouldConclude: false,
          model: "gemini-3.5-flash-lite",
        }),
      }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    const json = (await res.json()) as InterviewTurnResponse;
    expect(json.ok).toBe(true);
    if (json.ok) {
      expect(json.questionNumber).toBe(1);
    }
  });

  test("POST /api/interview/report rejects empty transcript and returns 200 on valid transcript", async () => {
    const invalidRes = await processInterviewReportRequest(
      makeJsonRequest("http://localhost/api/interview/report", {
        candidateProfile: EMPTY_EXTRACTED_DATA,
        config: {
          role: "Backend Engineer",
          difficulty: "SENIOR",
          durationMinutes: 15,
        },
        messages: [],
        elapsedSeconds: 30,
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        runReport: async () => {
          throw new Error("Should not run");
        },
      }
    );

    expect(invalidRes.status).toBe(400);

    const validRes = await processInterviewReportRequest(
      makeJsonRequest("http://localhost/api/interview/report", {
        candidateProfile: EMPTY_EXTRACTED_DATA,
        config: {
          role: "Backend Engineer",
          difficulty: "SENIOR",
          durationMinutes: 15,
        },
        messages: [
          { speaker: "AI", text: "Explain database connection pooling." },
          { speaker: "CANDIDATE", text: "It reuses idle connections cleanly." },
        ],
        elapsedSeconds: 240,
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        runReport: async () => ({
          ok: true,
          report: {
            overallScore: 82,
            readinessVerdict: "Ready for Technical Screen",
            executiveSummary: "Solid backend fundamentals.",
            categoryScores: [
              {
                category: "Technical Depth",
                score: 82,
                summary: "Accurate connection pooling explanation.",
              },
              {
                category: "Problem Solving",
                score: 80,
                summary: "Clear mental model.",
              },
              {
                category: "Communication",
                score: 84,
                summary: "Direct and concise.",
              },
            ],
            strengths: ["Concise explanation"],
            areasToImprove: ["Cover pool sizing limits"],
            questionFeedback: [],
            improvementRoadmap: [
              {
                phase: "Immediate",
                focus: "Pool Sizing",
                action: "Review Postgres connection overhead.",
              },
              {
                phase: "Next Week",
                focus: "Failure Modes",
                action: "Practice circuit breaker scenarios.",
              },
            ],
            generatedAt: "2026-12-07T08:00:00.000Z",
            model: "gemini-3.5-flash-lite",
          },
        }),
      }
    );

    expect(validRes.status).toBe(200);
    expect(validRes.headers.get("Cache-Control")).toContain("no-store");
    const body = (await validRes.json()) as InterviewReportResponse;
    expect(body.ok).toBe(true);
    if (body.ok) {
      expect(body.report.overallScore).toBe(82);
    }
  });
});
