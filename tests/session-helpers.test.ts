import { describe, expect, test } from "bun:test";
import {
  addCandidateToSession,
  applyCandidateAnalysis,
  applyRecruiterCorrections,
  filterSessionCandidates,
  removeCandidateFromSession,
  setCandidateStatus,
} from "@/lib/candidate/session-helpers";
import type {
  AnalysisMeta,
  CandidateSessionRecord,
  ExtractedCandidateData,
} from "@/types/candidate";

function makeSampleExtraction(fullName = "Alice Smith"): ExtractedCandidateData {
  return {
    personalInfo: {
      fullName,
      email: "alice@example.com",
      phone: "+1-555-0100",
      location: "Austin, TX",
      linkedinUrl: null,
      githubUrl: null,
      portfolioUrl: null,
    },
    education: [],
    workExperience: [],
    technicalSkills: {
      programmingLanguages: ["TypeScript", "Python"],
      frameworks: ["Next.js"],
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
      totalProfessionalExperience: "4 years",
      totalYearsEstimate: 4,
      relevantExperience: "Full-stack web development",
      levelClassification: "EXPERIENCED",
    },
  };
}

const sampleMeta: AnalysisMeta = {
  model: "gemini-3.8-flash",
  analyzedAt: "2026-12-03T12:00:00.000Z",
  confidence: "HIGH",
  isLikelyScannedOrUnreadable: false,
  missingFields: [],
  ambiguousFields: [],
  warnings: [],
};

describe("In-memory session candidate helpers", () => {
  test("adds a new candidate as PENDING and rejects duplicate sha256", () => {
    const file = new File(["%PDF-1.4\n%%EOF"], "alice.pdf", {
      type: "application/pdf",
    });

    const first = addCandidateToSession([], {
      file,
      fileName: "alice.pdf",
      fileSize: file.size,
      mimeType: "application/pdf",
      sha256: "abc123",
    });

    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(first.records).toHaveLength(1);
    expect(first.candidate.analysisStatus).toBe("PENDING");
    expect(first.candidate.resumeFile).toBe(file);

    const duplicate = addCandidateToSession(first.records, {
      file,
      fileName: "alice-copy.pdf",
      fileSize: file.size,
      mimeType: "application/pdf",
      sha256: "abc123",
    });

    expect(duplicate.ok).toBe(false);
  });

  test("preserves recruiterCorrections across AI reanalysis", () => {
    const file = new File(["%PDF-1.4\n%%EOF"], "alice.pdf", {
      type: "application/pdf",
    });
    const added = addCandidateToSession([], {
      file,
      fileName: "alice.pdf",
      fileSize: file.size,
      mimeType: "application/pdf",
      sha256: "hash1",
    });
    if (!added.ok) throw new Error("Expected add to succeed");

    let records: CandidateSessionRecord[] = applyCandidateAnalysis(
      added.records,
      added.candidate.id,
      makeSampleExtraction("Alice Smith"),
      sampleMeta
    );

    records = applyRecruiterCorrections(
      records,
      added.candidate.id,
      {
        personalInfo: {
          fullName: "Alice M. Smith",
          email: "alice.m@example.com",
          phone: null,
          location: null,
          linkedinUrl: null,
          githubUrl: null,
          portfolioUrl: null,
        },
      },
      ["personalInfo.fullName", "personalInfo.email"]
    );

    // Simulate reanalysis updating AI extraction
    records = applyCandidateAnalysis(
      records,
      added.candidate.id,
      makeSampleExtraction("Alice Smith (Reanalyzed)"),
      sampleMeta
    );

    expect(records[0].aiAnalysis?.personalInfo.fullName).toBe(
      "Alice Smith (Reanalyzed)"
    );
    expect(records[0].recruiterCorrections?.personalInfo?.fullName).toBe(
      "Alice M. Smith"
    );
    expect(records[0].correctedFields).toEqual([
      "personalInfo.fullName",
      "personalInfo.email",
    ]);
  });

  test("updates status, filters, and removes candidate cleanly", () => {
    const file1 = new File(["%PDF-1.4\n%%EOF"], "one.pdf", {
      type: "application/pdf",
    });
    const file2 = new File(["%PDF-1.4\n%%EOF"], "two.pdf", {
      type: "application/pdf",
    });

    const r1 = addCandidateToSession([], {
      file: file1,
      fileName: "one.pdf",
      fileSize: file1.size,
      mimeType: "application/pdf",
      sha256: "h1",
    });
    if (!r1.ok) throw new Error("fail");

    const r2 = addCandidateToSession(r1.records, {
      file: file2,
      fileName: "two.pdf",
      fileSize: file2.size,
      mimeType: "application/pdf",
      sha256: "h2",
    });
    if (!r2.ok) throw new Error("fail");

    let records = applyCandidateAnalysis(
      r2.records,
      r1.candidate.id,
      makeSampleExtraction("Bob Builder"),
      sampleMeta
    );
    records = setCandidateStatus(records, r2.candidate.id, "FAILED", {
      code: "TIMEOUT",
      message: "Timed out",
      retryable: true,
      occurredAt: "2026-12-03T12:00:00.000Z",
    });

    expect(filterSessionCandidates(records, "TypeScript", "ALL")).toHaveLength(1);
    expect(filterSessionCandidates(records, "+1-555-0100", "ALL")).toHaveLength(1);
    expect(filterSessionCandidates(records, "", "FAILED")).toHaveLength(1);

    records = applyRecruiterCorrections(
      records,
      r1.candidate.id,
      {
        personalInfo: {
          fullName: "Robert Builder",
          email: "alice@example.com",
          phone: "+1-555-0100",
          location: "Austin, TX",
          linkedinUrl: null,
          githubUrl: null,
          portfolioUrl: null,
        },
      },
      ["personalInfo.fullName"]
    );
    expect(filterSessionCandidates(records, "Robert Builder", "COMPLETED")).toHaveLength(1);

    const afterRemove = removeCandidateFromSession(records, r1.candidate.id);
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].id).toBe(r2.candidate.id);
  });
});
