import { describe, expect, mock, test } from "bun:test";
import { MAX_PDF_SIZE_BYTES } from "@/lib/config/ai";
import {
  applyCandidateAnalysis,
  removeCandidateFromSession,
  setCandidateStatus,
} from "@/lib/candidate/session-helpers";
import { processAnalyzeRequest } from "@/lib/server/analyze-handler";
import { parseGeminiResumeResponse } from "@/lib/validation/candidate-schema";
import { validatePdfFile } from "@/lib/validation/pdf";
import type { AnalyzeResumeResponse } from "@/types/api";
import type { AnalysisMeta, ExtractedCandidateData } from "@/types/candidate";

void mock.module("server-only", () => ({}));

function makeMultipartRequest(file: File): Request {
  const formData = new FormData();
  formData.append("file", file);
  return new Request("http://localhost/api/resumes/analyze", {
    method: "POST",
    body: formData,
  });
}

const allowLimit = () => ({ allowed: true, retryAfterSeconds: 0 });
const unusedAnalyze = async () => ({
  ok: false as const,
  status: 500,
  code: "INTERNAL_ERROR" as const,
  message: "Should not reach analyzer",
  retryable: false,
});

describe("Phase 4 edge-case & reliability suite", () => {
  test("accepts multi-page PDF structure cleanly", async () => {
    const multiPagePdf = new TextEncoder().encode(
      "%PDF-1.7\n1 0 obj << /Type /Pages /Count 3 >> endobj\n2 0 obj << /Type /Page >> endobj\n3 0 obj << /Type /Page >> endobj\n%%EOF\n"
    );
    const file = new File([multiPagePdf.slice()], "multipage.pdf", {
      type: "application/pdf",
    });

    const validation = await validatePdfFile(file);
    expect(validation.ok).toBe(true);
  });

  test("server rejects oversized (>10 MB), empty, wrong extension, wrong MIME, and truncated PDFs", async () => {
    // 1. Oversized PDF (>10 MB)
    const oversizedBytes = new Uint8Array(MAX_PDF_SIZE_BYTES + 1);
    oversizedBytes.set(new TextEncoder().encode("%PDF-1.4\n"), 0);
    oversizedBytes.set(
      new TextEncoder().encode("\n%%EOF"),
      oversizedBytes.length - 6
    );
    const oversizedRes = await processAnalyzeRequest(
      makeMultipartRequest(
        new File([oversizedBytes], "oversized.pdf", {
          type: "application/pdf",
        })
      ),
      { checkLimit: allowLimit, analyzePdf: unusedAnalyze }
    );
    expect(oversizedRes.status).toBe(413);
    const oversizedBody = (await oversizedRes.json()) as AnalyzeResumeResponse;
    expect(oversizedBody.ok).toBe(false);
    if (!oversizedBody.ok) {
      expect(oversizedBody.error.code).toBe("FILE_TOO_LARGE");
    }

    // 2. Empty 0-byte PDF
    const emptyRes = await processAnalyzeRequest(
      makeMultipartRequest(
        new File([], "empty.pdf", { type: "application/pdf" })
      ),
      { checkLimit: allowLimit, analyzePdf: unusedAnalyze }
    );
    expect(emptyRes.status).toBe(400);

    // 3. Wrong extension
    const wrongExtRes = await processAnalyzeRequest(
      makeMultipartRequest(
        new File([new TextEncoder().encode("%PDF-1.4\n%%EOF")], "cv.txt", {
          type: "application/pdf",
        })
      ),
      { checkLimit: allowLimit, analyzePdf: unusedAnalyze }
    );
    expect(wrongExtRes.status).toBe(400);

    // 4. Wrong MIME / unsupported non-PDF image payload
    const wrongMimeRes = await processAnalyzeRequest(
      makeMultipartRequest(
        new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "photo.jpg", {
          type: "image/jpeg",
        })
      ),
      { checkLimit: allowLimit, analyzePdf: unusedAnalyze }
    );
    expect(wrongMimeRes.status).toBe(400);

    // 5. Truncated PDF missing %%EOF
    const truncatedRes = await processAnalyzeRequest(
      makeMultipartRequest(
        new File(
          [new TextEncoder().encode("%PDF-1.4\n1 0 obj\n<<>>")],
          "broken.pdf",
          { type: "application/pdf" }
        )
      ),
      { checkLimit: allowLimit, analyzePdf: unusedAnalyze }
    );
    expect(truncatedRes.status).toBe(400);
    const truncatedBody = (await truncatedRes.json()) as AnalyzeResumeResponse;
    expect(truncatedBody.ok).toBe(false);
    if (!truncatedBody.ok) {
      expect(truncatedBody.error.code).toBe("INVALID_PDF");
    }
  });

  test("handles missing contact/education and ambiguous experience without fabrication", () => {
    const raw = JSON.stringify({
      extracted: {
        personalInfo: {
          fullName: "Candidate A",
          email: null,
          phone: null,
          location: null,
          linkedinUrl: null,
          githubUrl: null,
          portfolioUrl: null,
        },
        education: [],
        workExperience: [
          {
            company: "Unknown Startup",
            jobTitle: "Developer",
            duration: null,
            startDate: "2022",
            endDate: null,
            responsibilities: ["Built features"],
            achievements: [],
          },
        ],
        technicalSkills: {
          programmingLanguages: ["JavaScript"],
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
        confidence: "MEDIUM",
        isLikelyScannedOrUnreadable: false,
        missingFields: ["personalInfo.email", "personalInfo.phone", "education"],
        ambiguousFields: ["workExperience[0].endDate"],
        warnings: ["Employment end date is missing; total years unclear."],
      },
    });

    const parsed = parseGeminiResumeResponse(raw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.data.analysis.personalInfo.email).toBeNull();
    expect(parsed.data.analysis.education).toEqual([]);
    expect(parsed.data.analysis.experienceSummary.levelClassification).toBe(
      "UNCLEAR"
    );
    expect(parsed.data.meta.ambiguousFields).toContain(
      "workExperience[0].endDate"
    );
  });

  test("rate limiter enforces sliding-window limits and isolates client IPs", async () => {
    const { checkRateLimit, extractClientKey } = await import(
      "@/services/server/rate-limiter"
    );

    const headers = new Headers({
      "x-forwarded-for": "203.0.113.42, 10.0.0.1",
    });
    expect(extractClientKey(headers)).toBe("203.0.113.42");

    const testIp = `test-ip-${Date.now()}`;
    for (let i = 0; i < 15; i += 1) {
      expect(checkRateLimit(testIp).allowed).toBe(true);
    }

    const blocked = checkRateLimit(testIp);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // Different IP remains unaffected
    expect(checkRateLimit(`${testIp}-other`).allowed).toBe(true);
  });

  test("ignores late async analysis updates after candidate removal or session clear", () => {
    const sampleAnalysis: ExtractedCandidateData = {
      personalInfo: {
        fullName: "Ghost Candidate",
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
    };
    const sampleMeta: AnalysisMeta = {
      model: "gemini-3.8-flash",
      analyzedAt: "2026-12-03T12:30:00.000Z",
      confidence: "LOW",
      isLikelyScannedOrUnreadable: false,
      missingFields: [],
      ambiguousFields: [],
      warnings: [],
    };

    const emptyAfterClear = applyCandidateAnalysis(
      [],
      "removed-id",
      sampleAnalysis,
      sampleMeta
    );
    expect(emptyAfterClear).toEqual([]);

    const emptyStatus = setCandidateStatus([], "removed-id", "FAILED", {
      code: "TIMEOUT",
      message: "Timed out",
      retryable: true,
      occurredAt: "2026-12-03T12:30:00.000Z",
    });
    expect(emptyStatus).toEqual([]);

    expect(removeCandidateFromSession([], "missing-id")).toEqual([]);
  });
});
