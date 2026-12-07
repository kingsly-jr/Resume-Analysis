import { describe, expect, test } from "bun:test";
import {
  InterviewConfigSchema,
  InterviewReportRequestSchema,
  InterviewStartRequestSchema,
  InterviewTurnRequestSchema,
  parseGeminiInterviewReportResponse,
  parseGeminiOpeningResponse,
  parseGeminiTurnAdvanceResponse,
} from "@/lib/validation/interview-schema";
import { EMPTY_EXTRACTED_DATA } from "@/lib/candidate/merge-profile";

describe("Interview schemas & AI output validation", () => {
  test("validates interview config role, selectedTechnologies, difficulty, and duration", () => {
    const valid = InterviewConfigSchema.safeParse({
      role: "Full-Stack Developer",
      selectedTechnologies: ["TypeScript", "React", "Node.js"],
      difficulty: "ADVANCED",
      durationMinutes: 15,
    });
    expect(valid.success).toBe(true);

    const emptyTech = InterviewConfigSchema.safeParse({
      role: "Backend Engineer",
      selectedTechnologies: [],
      difficulty: "INTERMEDIATE",
      durationMinutes: 30,
    });
    expect(emptyTech.success).toBe(false);

    const invalidDuration = InterviewConfigSchema.safeParse({
      role: "Backend Engineer",
      selectedTechnologies: ["Java"],
      difficulty: "BEGINNER",
      durationMinutes: 10,
    });
    expect(invalidDuration.success).toBe(false);
  });

  test("validates start/turn requests and Gemini opening + follow-up responses", () => {
    const startReq = InterviewStartRequestSchema.safeParse({
      candidateProfile: EMPTY_EXTRACTED_DATA,
      config: {
        role: "Frontend Developer",
        selectedTechnologies: ["React", "TypeScript"],
        difficulty: "BEGINNER",
        durationMinutes: 5,
      },
    });
    expect(startReq.success).toBe(true);

    const openingParsed = parseGeminiOpeningResponse(
      JSON.stringify({
        reply:
          "Hello! Welcome to your Frontend Developer interview covering React and TypeScript. Tell me about a React project you built recently.",
        topic: "Introduction & React Background",
        questionNumber: 1,
      })
    );
    expect(openingParsed.ok).toBe(true);

    const turnReq = InterviewTurnRequestSchema.safeParse({
      interviewToken: "header.signature_payload",
      submissionId: "sub-1234",
      latestAnswer: "I built a stateless resume analyzer in Next.js.",
      messages: [
        { speaker: "AI", text: "Tell me about your project." },
        {
          speaker: "CANDIDATE",
          text: "I built a stateless resume analyzer in Next.js.",
        },
      ],
    });
    expect(turnReq.success).toBe(true);

    const turnAdvanceParsed = parseGeminiTurnAdvanceResponse(
      JSON.stringify({
        reply:
          "Interesting architecture. How did you keep API keys protected in your Next.js Route Handlers?",
        topic: "Next.js Security",
        questionNumber: 2,
        shouldConclude: false,
        internalEvaluation: {
          questionNumber: 1,
          topic: "Introduction & React Background",
          technicalAccuracy: "STRONG",
          completeness: "COMPLETE",
          clarity: "CLEAR",
          notes: "Candidate described stateless architecture accurately.",
        },
      })
    );
    expect(turnAdvanceParsed.ok).toBe(true);
  });

  test("validates expanded 6-dimension Step 5 report payload", () => {
    const invalidReportReq = InterviewReportRequestSchema.safeParse({
      interviewToken: "short",
      messages: [],
    });
    expect(invalidReportReq.success).toBe(false);

    const parsedReport = parseGeminiInterviewReportResponse(
      JSON.stringify({
        overallScore: 86.4,
        readinessVerdict: "Strong Technical Fit",
        executiveSummary:
          "Demonstrated solid understanding of full-stack TypeScript workflows and project architecture.",
        categoryScores: [
          {
            category: "Technical Knowledge",
            score: 88,
            summary: "Strong command of React and API boundaries.",
          },
          {
            category: "Conceptual Understanding",
            score: 85,
            summary: "Understands stateless execution clearly.",
          },
          {
            category: "Practical Application",
            score: 87,
            summary: "Applied schema validation thoughtfully.",
          },
          {
            category: "Problem-Solving Ability",
            score: 84,
            summary: "Reasoned cleanly through security limits.",
          },
          {
            category: "Project Knowledge",
            score: 90,
            summary: "Deep familiarity with project decisions.",
          },
          {
            category: "Communication & Answer Clarity",
            score: 84,
            summary: "Clear, concise, and structured replies.",
          },
        ],
        strongAreas: ["API security & stateless design"],
        weakAreas: ["Quantifying throughput metrics"],
        topicsRequiringImprovement: ["Latency benchmarking"],
        learningResources: [
          "Web Vitals & Next.js server performance profiling",
        ],
        suggestedNextDifficulty: "ADVANCED",
        questionFeedback: [
          {
            question: "How did you protect server credentials?",
            candidateAnswer: "Kept GEMINI_API_KEY strictly in Route Handlers.",
            technicalEvaluation: "Accurate server-boundary isolation.",
            whatDidWell: "Explained server-only separation clearly.",
            whatWasMissingOrIncorrect:
              "Could also mention response cache-control headers.",
            suggestedImprovedAnswer:
              "Combine server-only env reads with Cache-Control: no-store and input validation.",
          },
        ],
        improvementRoadmap: [
          {
            phase: "Week 1",
            focus: "Cache & Edge Limits",
            action: "Document serverless payload caps and no-store policies.",
          },
          {
            phase: "Week 2",
            focus: "System Scale",
            action: "Practice distributed rate limiting trade-offs.",
          },
        ],
      }),
      {
        model: "gemini-3.5-flash-lite",
        difficulty: "INTERMEDIATE",
        durationMinutes: 15,
        elapsedSeconds: 420,
      }
    );

    expect(parsedReport.ok).toBe(true);
    if (parsedReport.ok) {
      expect(parsedReport.report.overallScore).toBe(86);
      expect(parsedReport.report.categoryScores).toHaveLength(6);
      expect(parsedReport.report.questionFeedback[0]?.suggestedImprovedAnswer).toContain(
        "no-store"
      );
      expect(parsedReport.report.suggestedNextDifficulty).toBe("ADVANCED");
    }
  });
});
