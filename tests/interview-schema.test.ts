import { describe, expect, test } from "bun:test";
import {
  InterviewConfigSchema,
  InterviewReportRequestSchema,
  InterviewTurnRequestSchema,
  parseGeminiInterviewReportResponse,
  parseGeminiInterviewTurnResponse,
} from "@/lib/validation/interview-schema";
import { EMPTY_EXTRACTED_DATA } from "@/lib/candidate/merge-profile";

describe("Interview schemas & AI output validation", () => {
  test("validates interview config role, difficulty, and duration", () => {
    const valid = InterviewConfigSchema.safeParse({
      role: "Full-Stack Engineer",
      difficulty: "INTERMEDIATE",
      durationMinutes: 15,
    });
    expect(valid.success).toBe(true);

    const invalidDuration = InterviewConfigSchema.safeParse({
      role: "Backend Engineer",
      difficulty: "SENIOR",
      durationMinutes: 45,
    });
    expect(invalidDuration.success).toBe(false);
  });

  test("validates turn request and Gemini turn output", () => {
    const reqCheck = InterviewTurnRequestSchema.safeParse({
      candidateProfile: EMPTY_EXTRACTED_DATA,
      config: {
        role: "Frontend Engineer",
        difficulty: "BEGINNER",
        durationMinutes: 5,
      },
      messages: [],
      remainingSeconds: 300,
    });
    expect(reqCheck.success).toBe(true);

    const parsedTurn = parseGeminiInterviewTurnResponse(
      JSON.stringify({
        reply:
          "Welcome! Tell me about the React architecture in your latest project.",
        topic: "React Architecture",
        questionNumber: 1,
        shouldConclude: false,
      })
    );
    expect(parsedTurn.ok).toBe(true);
    if (parsedTurn.ok) {
      expect(parsedTurn.data.questionNumber).toBe(1);
    }

    const malformed = parseGeminiInterviewTurnResponse("not json");
    expect(malformed.ok).toBe(false);
  });

  test("rejects report request with empty message transcript and rounds valid scores", () => {
    const emptyTranscript = InterviewReportRequestSchema.safeParse({
      candidateProfile: EMPTY_EXTRACTED_DATA,
      config: {
        role: "Backend Engineer",
        difficulty: "SENIOR",
        durationMinutes: 10,
      },
      messages: [],
      elapsedSeconds: 120,
    });
    expect(emptyTranscript.success).toBe(false);

    const reportParsed = parseGeminiInterviewReportResponse(
      JSON.stringify({
        overallScore: 84.6,
        readinessVerdict: "Strong Fit",
        executiveSummary:
          "Candidate demonstrated solid system fundamentals and clear communication.",
        categoryScores: [
          {
            category: "Technical Depth",
            score: 85.4,
            summary: "Strong grasp of API design and caching.",
          },
          {
            category: "Problem Solving",
            score: 82.1,
            summary: "Reasoned systematically through edge cases.",
          },
          {
            category: "Communication Clarity",
            score: 87.2,
            summary: "Clear, concise explanations throughout.",
          },
        ],
        strengths: ["Clear REST API trade-off analysis"],
        areasToImprove: ["Quantify latency impact further"],
        questionFeedback: [
          {
            question: "How did you scale your API?",
            assessment: "Explained stateless caching well.",
            improvementTip: "Mention concrete p95 latency numbers.",
          },
        ],
        improvementRoadmap: [
          {
            phase: "Week 1",
            focus: "Metrics Storytelling",
            action: "Prepare benchmark numbers for top two projects.",
          },
          {
            phase: "Week 2",
            focus: "System Bottlenecks",
            action: "Drill database indexing and queue backpressure trade-offs.",
          },
        ],
      }),
      "gemini-3.5-flash-lite"
    );

    expect(reportParsed.ok).toBe(true);
    if (reportParsed.ok) {
      expect(reportParsed.report.overallScore).toBe(85);
      expect(reportParsed.report.model).toBe("gemini-3.5-flash-lite");
    }
  });
});
