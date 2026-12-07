import { describe, expect, test } from "bun:test";
import { normalizeExtractedCandidateExperience } from "@/lib/candidate/experience-normalizer";
import { EMPTY_EXTRACTED_DATA } from "@/lib/candidate/merge-profile";
import type { ExtractedCandidateData } from "@/types/candidate";

function buildCandidate(
  overrides: Partial<ExtractedCandidateData>
): ExtractedCandidateData {
  return {
    ...EMPTY_EXTRACTED_DATA,
    ...overrides,
  };
}

describe("Deterministic Candidate Experience Normalizer", () => {
  const referenceDate = new Date(Date.UTC(2026, 11, 7)); // 2026-12

  test("computes exact non-overlapping full-time months including Present anchor", () => {
    const candidate = buildCandidate({
      workExperience: [
        {
          company: "Acme Corp",
          jobTitle: "Java Developer",
          duration: "Jan 2025 - Present",
          startDate: "Jan 2025",
          endDate: "Present",
          responsibilities: [],
          achievements: [],
        },
        {
          company: "Beta Systems",
          jobTitle: "Junior Backend Developer",
          duration: "Jun 2023 - Jun 2025",
          startDate: "2023-06",
          endDate: "2025-06",
          responsibilities: [],
          achievements: [],
        },
      ],
    });

    const normalized = normalizeExtractedCandidateExperience(
      candidate,
      referenceDate
    );

    // 2023-06 through 2026-12 = 42 months = 3 years 6 months (3.5 yrs)
    expect(normalized.experienceSummary.levelClassification).toBe("EXPERIENCED");
    expect(normalized.experienceSummary.totalYearsEstimate).toBe(3.5);
    expect(normalized.experienceSummary.totalProfessionalExperience).toBe(
      "3 years 6 months"
    );
  });

  test("classifies internship-only candidate (<12 months) deterministically as FRESHER", () => {
    const candidate = buildCandidate({
      workExperience: [
        {
          company: "TechLabs",
          jobTitle: "Software Engineer Intern",
          duration: "Jan 2026 - Jun 2026",
          startDate: "Jan 2026",
          endDate: "Jun 2026",
          responsibilities: [],
          achievements: [],
        },
      ],
      projects: [
        {
          name: "LMS Platform",
          description: "Spring Boot LMS",
          technologies: ["Java", "Spring Boot"],
          responsibilities: [],
          achievements: [],
        },
      ],
    });

    const normalized = normalizeExtractedCandidateExperience(
      candidate,
      referenceDate
    );

    expect(normalized.experienceSummary.levelClassification).toBe("FRESHER");
    expect(normalized.experienceSummary.totalYearsEstimate).toBe(0.4);
    expect(normalized.experienceSummary.totalProfessionalExperience).toBe(
      "0 years (5 months internship)"
    );
  });

  test("sets deterministic 0 years (Fresher) when zero workExperience roles exist alongside education/projects", () => {
    const candidate = buildCandidate({
      education: [
        {
          degree: "B.E.",
          institution: "Example Institute",
          fieldOfStudy: "Computer Science",
          durationOrGraduationYear: "2022 - 2026",
          gradeOrCgpa: "8.4 CGPA",
        },
      ],
      workExperience: [],
      projects: [],
    });

    const normalized = normalizeExtractedCandidateExperience(
      candidate,
      referenceDate
    );

    expect(normalized.experienceSummary.levelClassification).toBe("FRESHER");
    expect(normalized.experienceSummary.totalYearsEstimate).toBe(0);
    expect(normalized.experienceSummary.totalProfessionalExperience).toBe(
      "0 years (Fresher)"
    );
  });

  test("preserves Gemini output untouched when roles lack parseable dates", () => {
    const candidate = buildCandidate({
      workExperience: [
        {
          company: "Studio",
          jobTitle: "Developer",
          duration: null,
          startDate: null,
          endDate: null,
          responsibilities: [],
          achievements: [],
        },
      ],
      experienceSummary: {
        totalProfessionalExperience: "Duration unclear",
        totalYearsEstimate: null,
        relevantExperience: "Backend work",
        levelClassification: "UNCLEAR",
      },
    });

    const normalized = normalizeExtractedCandidateExperience(
      candidate,
      referenceDate
    );

    expect(normalized.experienceSummary).toEqual(candidate.experienceSummary);
  });
});
