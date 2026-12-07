import { describe, expect, mock, test } from "bun:test";
import { EMPTY_EXTRACTED_DATA } from "@/lib/candidate/merge-profile";
import {
  processInterviewReportRequest,
  processInterviewStartRequest,
  processInterviewTurnRequest,
} from "@/lib/server/interview-handler";
import type {
  InterviewReportResponse,
  InterviewStartResponse,
  InterviewTurnResponse,
} from "@/types/interview";

void mock.module("server-only", () => ({}));

const TEST_SIGNING_SECRET = "test-hmac-secret-for-unit-tests-only";

function makeJsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Interview Route Handlers & Stateless HMAC Token Security", () => {
  test("POST /api/interview/start issues signed token and opening question", async () => {
    const startRes = await processInterviewStartRequest(
      makeJsonRequest("http://localhost/api/interview/start", {
        candidateProfile: EMPTY_EXTRACTED_DATA,
        config: {
          role: "Java Developer",
          selectedTechnologies: ["Java", "Spring Boot"],
          difficulty: "INTERMEDIATE",
          durationMinutes: 15,
        },
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_000_000,
        signingSecret: TEST_SIGNING_SECRET,
        runOpening: async () => ({
          ok: true,
          reply:
            "Hello! Welcome to your Java Developer interview. Walk me through your Spring Boot architecture.",
          topic: "Spring Boot Introduction",
          questionNumber: 1,
          model: "gemini-3.5-flash-lite",
        }),
      }
    );

    expect(startRes.status).toBe(200);
    expect(startRes.headers.get("Cache-Control")).toContain("no-store");
    const json = (await startRes.json()) as InterviewStartResponse;
    expect(json.ok).toBe(true);
    if (json.ok) {
      expect(json.expiresAtMs - json.startedAtMs).toBe(15 * 60_000);
      expect(json.interviewToken.split(".")).toHaveLength(2);
    }
  });

  test("POST /api/interview/turn rejects tampered, duplicate, and expired tokens", async () => {
    const startRes = await processInterviewStartRequest(
      makeJsonRequest("http://localhost/api/interview/start", {
        candidateProfile: EMPTY_EXTRACTED_DATA,
        config: {
          role: "Backend Engineer",
          selectedTechnologies: ["TypeScript"],
          difficulty: "BEGINNER",
          durationMinutes: 5,
        },
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_000_000,
        signingSecret: TEST_SIGNING_SECRET,
        runOpening: async () => ({
          ok: true,
          reply: "Welcome! What is TypeScript?",
          topic: "TypeScript Basics",
          questionNumber: 1,
          model: "gemini-3.5-flash-lite",
        }),
      }
    );

    const started = (await startRes.json()) as Extract<
      InterviewStartResponse,
      { ok: true }
    >;

    // 1. Tampered token rejected
    const tamperedRes = await processInterviewTurnRequest(
      makeJsonRequest("http://localhost/api/interview/turn", {
        interviewToken: `${started.interviewToken}tamper`,
        submissionId: "sub-1",
        latestAnswer: "Static typing over JavaScript.",
        messages: [
          { speaker: "AI", text: started.reply },
          { speaker: "CANDIDATE", text: "Static typing over JavaScript." },
        ],
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_010_000,
        signingSecret: TEST_SIGNING_SECRET,
        runTurn: async () => {
          throw new Error("Should not execute on tampered token");
        },
      }
    );
    expect(tamperedRes.status).toBe(401);

    // 2. Valid turn advances & updates token
    const validTurnRes = await processInterviewTurnRequest(
      makeJsonRequest("http://localhost/api/interview/turn", {
        interviewToken: started.interviewToken,
        submissionId: "sub-1",
        latestAnswer: "Static typing over JavaScript.",
        messages: [
          { speaker: "AI", text: started.reply },
          { speaker: "CANDIDATE", text: "Static typing over JavaScript." },
        ],
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_030_000,
        signingSecret: TEST_SIGNING_SECRET,
        runTurn: async () => ({
          ok: true,
          reply: "Good. How do interfaces differ from type aliases?",
          topic: "TypeScript Types",
          questionNumber: 2,
          shouldConclude: false,
          internalEvaluation: {
            questionNumber: 1,
            topic: "TypeScript Basics",
            technicalAccuracy: "STRONG",
            completeness: "COMPLETE",
            clarity: "CLEAR",
            notes: "Concise correct answer.",
          },
          model: "gemini-3.5-flash-lite",
        }),
      }
    );
    expect(validTurnRes.status).toBe(200);
    const turnJson = (await validTurnRes.json()) as Extract<
      InterviewTurnResponse,
      { ok: true }
    >;

    // 3. Duplicate submissionId rejected cleanly (409)
    const duplicateRes = await processInterviewTurnRequest(
      makeJsonRequest("http://localhost/api/interview/turn", {
        interviewToken: turnJson.interviewToken,
        submissionId: "sub-1",
        latestAnswer: "Static typing over JavaScript.",
        messages: [
          { speaker: "AI", text: started.reply },
          { speaker: "CANDIDATE", text: "Static typing over JavaScript." },
        ],
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_040_000,
        signingSecret: TEST_SIGNING_SECRET,
        runTurn: async () => {
          throw new Error("Should not execute on duplicate submission");
        },
      }
    );
    expect(duplicateRes.status).toBe(409);

    // 4. Expired session past grace window rejected cleanly (410)
    const expiredRes = await processInterviewTurnRequest(
      makeJsonRequest("http://localhost/api/interview/turn", {
        interviewToken: turnJson.interviewToken,
        submissionId: "sub-2",
        latestAnswer: "Interfaces support declaration merging.",
        messages: [
          { speaker: "AI", text: started.reply },
          { speaker: "CANDIDATE", text: "Static typing over JavaScript." },
          { speaker: "AI", text: turnJson.reply },
          {
            speaker: "CANDIDATE",
            text: "Interfaces support declaration merging.",
          },
        ],
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_400_000, // 400s elapsed (> 300s + 15s grace)
        signingSecret: TEST_SIGNING_SECRET,
        runTurn: async () => {
          throw new Error("Should not execute after duration expires");
        },
      }
    );
    expect(expiredRes.status).toBe(410);
    const expiredJson = (await expiredRes.json()) as InterviewTurnResponse;
    expect(expiredJson.ok).toBe(false);
    if (!expiredJson.ok) {
      expect(expiredJson.error.code).toBe("SESSION_EXPIRED");
      expect(expiredJson.error.retryable).toBe(false);
    }

    // 5. Report endpoint still accepts completed signed token after duration expiry
    const reportRes = await processInterviewReportRequest(
      makeJsonRequest("http://localhost/api/interview/report", {
        interviewToken: turnJson.interviewToken,
        messages: [
          { speaker: "AI", text: started.reply },
          { speaker: "CANDIDATE", text: "Static typing over JavaScript." },
        ],
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        nowMs: () => 1_700_000_400_000,
        signingSecret: TEST_SIGNING_SECRET,
        runReport: async ({ elapsedSeconds }) => ({
          ok: true,
          report: {
            overallScore: 84,
            readinessVerdict: "Ready for Next Round",
            executiveSummary: "Solid TypeScript fundamentals.",
            difficulty: "BEGINNER",
            durationMinutes: 5,
            elapsedSeconds,
            categoryScores: Array.from({ length: 6 }, (_, i) => ({
              category: `Dimension ${i + 1}`,
              score: 84,
              summary: "Good performance.",
            })),
            strongAreas: ["Core syntax"],
            weakAreas: ["Generics depth"],
            topicsRequiringImprovement: ["Utility types"],
            learningResources: ["TypeScript Handbook: Narrowing"],
            suggestedNextDifficulty: "INTERMEDIATE",
            questionFeedback: [
              {
                question: started.reply,
                candidateAnswer: "Static typing over JavaScript.",
                technicalEvaluation: "Correct core concept.",
                whatDidWell: "Concise framing.",
                whatWasMissingOrIncorrect: "No mention of compile-time erasure.",
                suggestedImprovedAnswer:
                  "TypeScript adds static type checking that compiles away to plain JS.",
              },
            ],
            improvementRoadmap: [
              {
                phase: "Immediate",
                focus: "Generics",
                action: "Practice constrained generic functions.",
              },
              {
                phase: "Week 1",
                focus: "Narrowing",
                action: "Review discriminated unions.",
              },
            ],
            generatedAt: "2026-12-07T09:00:00.000Z",
            model: "gemini-3.5-flash-lite",
          },
        }),
      }
    );
    expect(reportRes.status).toBe(200);
    const reportJson = (await reportRes.json()) as InterviewReportResponse;
    expect(reportJson.ok).toBe(true);
    if (reportJson.ok) {
      expect(reportJson.report.elapsedSeconds).toBe(300);
    }
  });

  test("evaluateAndAdvanceInterviewTurnWithClient handles temporary 503 retryable failover without retrying timed-out models", async () => {
    const { evaluateAndAdvanceInterviewTurnWithClient } = await import(
      "@/services/server/gemini-interview-service"
    );

    const tried: string[] = [];
    const fakeClient = {
      models: {
        generateContent: async ({ model }: { model: string }) => {
          tried.push(model);
          if (model === "gemini-3.5-flash-lite" && tried.length === 1) {
            throw Object.assign(new Error("503 UNAVAILABLE"), { status: 503 });
          }
          if (model === "slow-model") {
            const abortErr = new Error("Aborted");
            abortErr.name = "AbortError";
            throw abortErr;
          }
          return {
            text: JSON.stringify({
              reply: "Nice summary. How do you handle PostgreSQL connection pooling?",
              topic: "Database Pooling",
              questionNumber: 2,
              shouldConclude: false,
              internalEvaluation: {
                questionNumber: 1,
                topic: "Architecture",
                technicalAccuracy: "STRONG",
                completeness: "COMPLETE",
                clarity: "CLEAR",
                notes: "Clear high-level explanation.",
              },
            }),
          };
        },
      },
    };

    const result = await evaluateAndAdvanceInterviewTurnWithClient(
      {
        config: {
          role: "Backend Engineer",
          selectedTechnologies: ["Java", "PostgreSQL"],
          difficulty: "INTERMEDIATE",
          durationMinutes: 15,
        },
        resumeDigest: {
          candidateName: "Candidate",
          levelClassification: "FRESHER",
          totalProfessionalExperience: "0 years",
          skills: ["Java", "PostgreSQL"],
          workExperience: [],
          projects: [],
          education: [],
        },
        messages: [{ speaker: "AI", text: "Walk me through your backend." }],
        latestAnswer: "We use REST APIs backed by PostgreSQL.",
        remainingSeconds: 600,
        priorEvaluations: [],
      },
      fakeClient as never,
      ["gemini-3.5-flash-lite", "slow-model"],
      4_000,
      6_000
    );

    expect(result.ok).toBe(true);
    expect(tried).toEqual([
      "gemini-3.5-flash-lite",
      "slow-model",
      "gemini-3.5-flash-lite",
    ]);
  });
});
