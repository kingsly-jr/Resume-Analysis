import { describe, expect, mock, test } from "bun:test";

void mock.module("server-only", () => ({}));

const VALID_GEMINI_JSON = JSON.stringify({
  extracted: {
    personalInfo: {
      fullName: "Fallback Candidate",
      email: "fallback@example.com",
      phone: null,
      location: null,
      linkedinUrl: null,
      githubUrl: null,
      portfolioUrl: null,
    },
    education: [],
    workExperience: [],
    technicalSkills: {
      programmingLanguages: ["TypeScript"],
      frameworks: [],
      libraries: [],
      databases: [],
      developerTools: [],
      platformsAndTechnologies: [],
    },
    projects: [],
    achievements: {
      certifications: [],
      awards: [],
      publications: [],
      recognitions: [],
      other: [],
    },
    experienceSummary: {
      totalProfessionalExperience: "2 years",
      totalYearsEstimate: 2,
      relevantExperience: "Engineering",
      levelClassification: "EXPERIENCED",
    },
  },
  diagnostics: {
    confidence: "HIGH",
    isLikelyScannedOrUnreadable: false,
    missingFields: [],
    ambiguousFields: [],
    warnings: [],
  },
});

const samplePdfBytes = new TextEncoder().encode("%PDF-1.4\n%%EOF\n");

describe("Gemini model fallback and error mapping", () => {
  test("falls back to secondary model when primary returns 503 UNAVAILABLE", async () => {
    const { analyzeResumeWithClient } = await import(
      "@/services/server/gemini-resume-analyzer"
    );

    const tried: string[] = [];
    const client = {
      models: {
        generateContent: async ({ model }: { model: string }) => {
          tried.push(model);
          if (model === "gemini-3.8-flash") {
            throw Object.assign(new Error("503 UNAVAILABLE high demand"), {
              status: 503,
            });
          }
          return { text: VALID_GEMINI_JSON };
        },
      },
    };

    const result = await analyzeResumeWithClient(samplePdfBytes, client, [
      "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
    ]);

    expect(tried).toEqual(["gemini-3.8-flash", "gemini-3.5-flash-lite"]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.meta.model).toBe("gemini-3.5-flash-lite");
      expect(result.analysis.personalInfo.fullName).toBe("Fallback Candidate");
    }
  });

  test("falls back when primary model times out with AbortError", async () => {
    const { analyzeResumeWithClient } = await import(
      "@/services/server/gemini-resume-analyzer"
    );

    const tried: string[] = [];
    const client = {
      models: {
        generateContent: async ({ model }: { model: string }) => {
          tried.push(model);
          if (model === "slow-model") {
            const abortErr = new Error("Aborted");
            abortErr.name = "AbortError";
            throw abortErr;
          }
          return { text: VALID_GEMINI_JSON };
        },
      },
    };

    const result = await analyzeResumeWithClient(samplePdfBytes, client, [
      "slow-model",
      "gemini-3.5-flash-lite",
    ]);

    expect(tried).toEqual(["slow-model", "gemini-3.5-flash-lite"]);
    expect(result.ok).toBe(true);
  });

  test("fails fast on 401/403 authentication errors without calling fallback models", async () => {
    const { analyzeResumeWithClient } = await import(
      "@/services/server/gemini-resume-analyzer"
    );

    const tried: string[] = [];
    const client = {
      models: {
        generateContent: async ({ model }: { model: string }) => {
          tried.push(model);
          throw Object.assign(new Error("API key invalid"), { status: 401 });
        },
      },
    };

    const result = await analyzeResumeWithClient(samplePdfBytes, client, [
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ]);

    expect(tried).toEqual(["gemini-3.5-flash-lite"]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("AI_CONFIG_ERROR");
      expect(result.retryable).toBe(false);
    }
  });

  test("maps 503 UNAVAILABLE to HTTP 503 instead of 502 when all models are overloaded", async () => {
    const { analyzeResumeWithClient } = await import(
      "@/services/server/gemini-resume-analyzer"
    );

    const client = {
      models: {
        generateContent: async () => {
          throw Object.assign(
            new Error("This model is currently experiencing high demand"),
            { status: 503 }
          );
        },
      },
    };

    const result = await analyzeResumeWithClient(samplePdfBytes, client, [
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(503);
      expect(result.code).toBe("AI_PROVIDER_ERROR");
      expect(result.retryable).toBe(true);
    }
  });

  test("enforces total deadline budget and stops fallback chain when budget expires", async () => {
    const { GEMINI_FALLBACK_MODELS } = await import("@/lib/config/ai");
    const { analyzeResumeWithClient } = await import(
      "@/services/server/gemini-resume-analyzer"
    );

    expect(GEMINI_FALLBACK_MODELS).not.toContain("gemini-3.5-flash");

    const tried: string[] = [];
    const client = {
      models: {
        generateContent: async ({ model }: { model: string }) => {
          tried.push(model);
          await new Promise((resolve) => setTimeout(resolve, 60));
          const abortErr = new Error("Aborted");
          abortErr.name = "AbortError";
          throw abortErr;
        },
      },
    };

    const result = await analyzeResumeWithClient(
      samplePdfBytes,
      client,
      ["model-a", "model-b", "model-c"],
      40,
      50
    );

    expect(tried).toEqual(["model-a"]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(504);
      expect(result.code).toBe("TIMEOUT");
      expect(result.retryable).toBe(true);
    }
  });
});
