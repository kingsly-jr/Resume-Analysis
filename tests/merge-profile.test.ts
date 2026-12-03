import { describe, expect, test } from "bun:test";
import {
  computeCorrectionDiff,
  EMPTY_EXTRACTED_DATA,
  mergeCandidateProfile,
} from "@/lib/candidate/merge-profile";
import {
  addCandidateToSession,
  applyCandidateAnalysis,
  applyRecruiterCorrections,
} from "@/lib/candidate/session-helpers";
import type { AnalysisMeta, ExtractedCandidateData } from "@/types/candidate";

function makeExtraction(): ExtractedCandidateData {
  return {
    personalInfo: {
      fullName: "Neha Kulkarni",
      email: "neha@example.com",
      phone: "+91-90000-11111",
      location: "Pune",
      linkedinUrl: "https://linkedin.com/in/neha",
      githubUrl: null,
      portfolioUrl: null,
    },
    education: [
      {
        degree: "B.E.",
        institution: "COEP",
        fieldOfStudy: "IT",
        durationOrGraduationYear: "2021",
        gradeOrCgpa: "8.7",
      },
    ],
    workExperience: [],
    technicalSkills: {
      programmingLanguages: ["TypeScript"],
      frameworks: ["React"],
      libraries: [],
      databases: ["MySQL"],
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
      totalProfessionalExperience: "3 years",
      totalYearsEstimate: 3,
      relevantExperience: "Frontend",
      levelClassification: "EXPERIENCED",
    },
  };
}

const sampleMeta: AnalysisMeta = {
  model: "gemini-3.8-flash",
  analyzedAt: "2026-12-03T12:20:00.000Z",
  confidence: "HIGH",
  isLikelyScannedOrUnreadable: false,
  missingFields: [],
  ambiguousFields: [],
  warnings: [],
};

describe("Profile merge & recruiter correction provenance", () => {
  test("merges AI extraction with recruiter overrides including intentional null clear", () => {
    const file = new File(["%PDF-1.4\n%%EOF"], "neha.pdf", {
      type: "application/pdf",
    });
    const added = addCandidateToSession([], {
      file,
      fileName: "neha.pdf",
      fileSize: file.size,
      mimeType: "application/pdf",
      sha256: "hash-neha",
    });
    if (!added.ok) throw new Error("expected add");

    let records = applyCandidateAnalysis(
      added.records,
      added.candidate.id,
      makeExtraction(),
      sampleMeta
    );

    const edited: ExtractedCandidateData = {
      ...makeExtraction(),
      personalInfo: {
        ...makeExtraction().personalInfo,
        fullName: "Neha S. Kulkarni",
        phone: null, // recruiter clears erroneous AI phone number
      },
    };

    const { corrections, correctedFields } = computeCorrectionDiff(
      records[0].aiAnalysis,
      edited
    );

    records = applyRecruiterCorrections(
      records,
      added.candidate.id,
      corrections,
      correctedFields
    );

    const merged = mergeCandidateProfile(records[0]);
    expect(merged.profile.personalInfo.fullName).toBe("Neha S. Kulkarni");
    expect(merged.profile.personalInfo.phone).toBeNull();
    expect(merged.profile.personalInfo.email).toBe("neha@example.com");

    expect(merged.personalInfoSources.fullName).toBe("RECRUITER");
    expect(merged.personalInfoSources.phone).toBe("RECRUITER");
    expect(merged.personalInfoSources.email).toBe("AI");
    expect(merged.personalInfoSources.githubUrl).toBe("MISSING");
    expect(merged.sectionSources.education).toBe("AI");
    expect(merged.hasRecruiterEdits).toBe(true);
  });

  test("preserves recruiter edits when resume is reanalyzed", () => {
    const file = new File(["%PDF-1.4\n%%EOF"], "neha.pdf", {
      type: "application/pdf",
    });
    const added = addCandidateToSession([], {
      file,
      fileName: "neha.pdf",
      fileSize: file.size,
      mimeType: "application/pdf",
      sha256: "hash-reanalyze",
    });
    if (!added.ok) throw new Error("expected add");

    let records = applyCandidateAnalysis(
      added.records,
      added.candidate.id,
      makeExtraction(),
      sampleMeta
    );

    const edited: ExtractedCandidateData = {
      ...makeExtraction(),
      personalInfo: {
        ...makeExtraction().personalInfo,
        location: "Hyderabad",
      },
    };
    const diff = computeCorrectionDiff(records[0].aiAnalysis, edited);
    records = applyRecruiterCorrections(
      records,
      added.candidate.id,
      diff.corrections,
      diff.correctedFields
    );

    const updatedAi: ExtractedCandidateData = {
      ...makeExtraction(),
      personalInfo: {
        ...makeExtraction().personalInfo,
        fullName: "Neha Kulkarni (AI v2)",
        location: "Mumbai",
      },
    };
    records = applyCandidateAnalysis(
      records,
      added.candidate.id,
      updatedAi,
      sampleMeta
    );

    const merged = mergeCandidateProfile(records[0]);
    expect(merged.profile.personalInfo.fullName).toBe("Neha Kulkarni (AI v2)");
    expect(merged.profile.personalInfo.location).toBe("Hyderabad");
    expect(merged.personalInfoSources.location).toBe("RECRUITER");
  });

  test("computeCorrectionDiff returns null when edits match baseline", () => {
    const diff = computeCorrectionDiff(null, EMPTY_EXTRACTED_DATA);
    expect(diff.corrections).toBeNull();
    expect(diff.correctedFields).toEqual([]);
  });
});
