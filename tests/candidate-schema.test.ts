import { describe, expect, test } from "bun:test";
import { parseGeminiResumeResponse } from "@/lib/validation/candidate-schema";

function makeValidPayload(overrides?: Record<string, unknown>) {
  return {
    extracted: {
      personalInfo: {
        fullName: "Priya Nair",
        email: "priya@example.com",
        phone: "   ",
        location: "Bengaluru, India",
        linkedinUrl: null,
        githubUrl: "https://github.com/priya",
        portfolioUrl: null,
      },
      education: [
        {
          degree: "B.Tech",
          institution: "NIT Trichy",
          fieldOfStudy: "Computer Science",
          durationOrGraduationYear: "2020",
          gradeOrCgpa: "8.9 CGPA",
        },
      ],
      workExperience: [
        {
          company: "Acme Cloud",
          jobTitle: "Backend Engineer",
          duration: "2 years",
          startDate: "2021-01",
          endDate: "2023-01",
          responsibilities: ["Designed REST APIs", "  "],
          achievements: ["Cut p99 latency by 35%"],
        },
      ],
      technicalSkills: {
        programmingLanguages: ["TypeScript", "Go"],
        frameworks: ["Next.js"],
        libraries: ["Zod"],
        databases: ["PostgreSQL"],
        developerTools: ["Docker"],
        platformsAndTechnologies: ["GCP"],
      },
      projects: [],
      achievements: {
        certifications: ["AWS Certified Developer"],
        awards: [],
        publications: [],
        recognitions: [],
        other: [],
      },
      experienceSummary: {
        totalProfessionalExperience: "2 years",
        totalYearsEstimate: 2,
        relevantExperience: "Backend and full-stack engineering",
        levelClassification: "EXPERIENCED",
      },
    },
    diagnostics: {
      confidence: "HIGH",
      isLikelyScannedOrUnreadable: false,
      missingFields: ["personalInfo.phone"],
      ambiguousFields: [],
      warnings: [],
    },
    ...overrides,
  };
}

describe("Gemini resume schema validation", () => {
  test("parses valid structured payload and normalizes empty strings", () => {
    const raw = JSON.stringify(makeValidPayload());
    const result = parseGeminiResumeResponse(raw);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.analysis.personalInfo.fullName).toBe("Priya Nair");
    expect(result.data.analysis.personalInfo.phone).toBeNull();
    expect(
      result.data.analysis.workExperience[0].responsibilities
    ).toEqual(["Designed REST APIs"]);
    expect(result.data.meta.confidence).toBe("HIGH");
  });

  test("adds actionable warning for unreadable/scanned PDFs without core facts", () => {
    const raw = JSON.stringify(
      makeValidPayload({
        extracted: {
          personalInfo: {
            fullName: null,
            email: null,
            phone: null,
            location: null,
            linkedinUrl: null,
            githubUrl: null,
            portfolioUrl: null,
          },
          education: [],
          workExperience: [],
          technicalSkills: {
            programmingLanguages: [],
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
            totalProfessionalExperience: null,
            totalYearsEstimate: null,
            relevantExperience: null,
            levelClassification: "UNCLEAR",
          },
        },
        diagnostics: {
          confidence: "LOW",
          isLikelyScannedOrUnreadable: true,
          missingFields: ["all"],
          ambiguousFields: [],
          warnings: [],
        },
      })
    );

    const result = parseGeminiResumeResponse(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.meta.isLikelyScannedOrUnreadable).toBe(true);
    expect(result.data.meta.warnings.length).toBeGreaterThan(0);
  });

  test("rejects malformed JSON syntax", () => {
    const result = parseGeminiResumeResponse("{bad json");
    expect(result.ok).toBe(false);
  });

  test("rejects payload failing schema constraints", () => {
    const invalid = makeValidPayload();
    (
      invalid.extracted.experienceSummary as Record<string, unknown>
    ).levelClassification = "SENIOR_GURU";

    const result = parseGeminiResumeResponse(JSON.stringify(invalid));
    expect(result.ok).toBe(false);
  });
});
