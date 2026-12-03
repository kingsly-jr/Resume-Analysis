import { describe, expect, test } from "bun:test";
import { processAnalyzeRequest } from "@/lib/server/analyze-handler";
import type { AnalyzeResumeResponse } from "@/types/api";
import type { AnalysisMeta, ExtractedCandidateData } from "@/types/candidate";

function makeValidPdfFile(name = "resume.pdf"): File {
  const bytes = new TextEncoder().encode(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n"
  );
  return new File([bytes.slice()], name, { type: "application/pdf" });
}

function makeMultipartRequest(file?: File): Request {
  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }
  return new Request("http://localhost/api/resumes/analyze", {
    method: "POST",
    body: formData,
  });
}

const sampleExtraction: ExtractedCandidateData = {
  personalInfo: {
    fullName: "Rahul Verma",
    email: "rahul@example.com",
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
    totalProfessionalExperience: "3 years",
    totalYearsEstimate: 3,
    relevantExperience: "Web development",
    levelClassification: "EXPERIENCED",
  },
};

const sampleMeta: AnalysisMeta = {
  model: "gemini-3.8-flash",
  analyzedAt: "2026-12-03T12:15:00.000Z",
  confidence: "HIGH",
  isLikelyScannedOrUnreadable: false,
  missingFields: [],
  ambiguousFields: [],
  warnings: [],
};

const allowAllLimits = () => ({ allowed: true, retryAfterSeconds: 0 });

describe("POST /api/resumes/analyze handler", () => {
  test("returns 429 with Retry-After and no-store when rate limited", async () => {
    const req = makeMultipartRequest(makeValidPdfFile());
    const res = await processAnalyzeRequest(req, {
      checkLimit: () => ({ allowed: false, retryAfterSeconds: 12 }),
      analyzePdf: async () => ({
        ok: true,
        analysis: sampleExtraction,
        meta: sampleMeta,
      }),
    });

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("12");
    expect(res.headers.get("Cache-Control")).toContain("no-store");

    const body = (await res.json()) as AnalyzeResumeResponse;
    expect(body.ok).toBe(false);
    if (!body.ok) {
      expect(body.error.code).toBe("RATE_LIMITED");
      expect(body.error.retryable).toBe(true);
    }
  });

  test("returns 400 when file is missing", async () => {
    const req = makeMultipartRequest();
    const res = await processAnalyzeRequest(req, {
      checkLimit: allowAllLimits,
      analyzePdf: async () => ({
        ok: true,
        analysis: sampleExtraction,
        meta: sampleMeta,
      }),
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as AnalyzeResumeResponse;
    expect(body.ok).toBe(false);
    if (!body.ok) {
      expect(body.error.code).toBe("INVALID_REQUEST");
    }
  });

  test("rejects spoofed PDF magic bytes on server", async () => {
    const badBytes = new TextEncoder().encode("Not a PDF %%EOF");
    const spoofedFile = new File([badBytes.slice()], "spoofed.pdf", {
      type: "application/pdf",
    });

    const req = makeMultipartRequest(spoofedFile);
    const res = await processAnalyzeRequest(req, {
      checkLimit: allowAllLimits,
      analyzePdf: async () => ({
        ok: true,
        analysis: sampleExtraction,
        meta: sampleMeta,
      }),
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as AnalyzeResumeResponse;
    expect(body.ok).toBe(false);
    if (!body.ok) {
      expect(body.error.code).toBe("INVALID_PDF");
    }
  });

  test("propagates server AI config errors safely without leaking secrets", async () => {
    const req = makeMultipartRequest(makeValidPdfFile());
    const res = await processAnalyzeRequest(req, {
      checkLimit: allowAllLimits,
      analyzePdf: async () => ({
        ok: false,
        status: 503,
        code: "AI_CONFIG_ERROR",
        message: "Resume analysis service is not configured yet.",
        retryable: false,
      }),
    });

    expect(res.status).toBe(503);
    const body = (await res.json()) as AnalyzeResumeResponse;
    expect(body.ok).toBe(false);
    if (!body.ok) {
      expect(body.error.code).toBe("AI_CONFIG_ERROR");
      expect(body.error.retryable).toBe(false);
    }
  });

  test("returns 200 with structured analysis and no-store cache headers", async () => {
    const req = makeMultipartRequest(makeValidPdfFile());
    const res = await processAnalyzeRequest(req, {
      checkLimit: allowAllLimits,
      analyzePdf: async () => ({
        ok: true,
        analysis: sampleExtraction,
        meta: sampleMeta,
      }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("no-store");

    const body = (await res.json()) as AnalyzeResumeResponse;
    expect(body.ok).toBe(true);
    if (body.ok) {
      expect(body.analysis.personalInfo.fullName).toBe("Rahul Verma");
      expect(body.meta.model).toBe("gemini-3.8-flash");
    }
  });
});
