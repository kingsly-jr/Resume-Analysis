import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import type { ExtractedCandidateData } from "@/types/candidate";
import type {
  CompactResumeDigest,
  InternalAnswerEvaluation,
  InterviewConfig,
} from "@/types/interview";

export interface InterviewTokenClaims {
  sessionId: string;
  startedAtMs: number;
  expiresAtMs: number;
  config: InterviewConfig;
  resumeDigest: CompactResumeDigest;
  seenSubmissionIds: string[];
  internalEvaluations: InternalAnswerEvaluation[];
}

export type TokenVerifyResult =
  | { ok: true; claims: InterviewTokenClaims }
  | {
      ok: false;
      reason: "MISSING_SECRET" | "MALFORMED" | "INVALID_SIGNATURE" | "EXPIRED";
    };

const EXPIRATION_GRACE_MS = 15_000;
const MAX_TRACKED_SUBMISSIONS = 60;

function resolveSigningSecret(secretOverride?: string): string | null {
  const secret =
    secretOverride?.trim() ||
    process.env.INTERVIEW_SESSION_SECRET?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    "";
  return secret.length > 0 ? secret : null;
}

function signEncodedPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

export function buildCompactResumeDigest(
  profile: ExtractedCandidateData,
  selectedTechnologies: string[]
): CompactResumeDigest {
  const resumeSkills = [
    ...profile.technicalSkills.programmingLanguages,
    ...profile.technicalSkills.frameworks,
    ...profile.technicalSkills.libraries,
    ...profile.technicalSkills.databases,
    ...profile.technicalSkills.developerTools,
    ...profile.technicalSkills.platformsAndTechnologies,
  ];
  const mergedSkills = Array.from(
    new Set([...selectedTechnologies, ...resumeSkills])
  ).slice(0, 35);

  return {
    candidateName: profile.personalInfo.fullName,
    levelClassification: profile.experienceSummary.levelClassification,
    totalProfessionalExperience:
      profile.experienceSummary.totalProfessionalExperience,
    skills: mergedSkills,
    workExperience: profile.workExperience.slice(0, 5).map((entry) => ({
      company: entry.company,
      jobTitle: entry.jobTitle,
      duration: entry.duration,
      highlights: [...entry.responsibilities, ...entry.achievements].slice(
        0,
        4
      ),
    })),
    projects: profile.projects.slice(0, 5).map((proj) => ({
      name: proj.name,
      description: proj.description,
      technologies: proj.technologies.slice(0, 8),
    })),
    education: profile.education.slice(0, 3).map((edu) => ({
      degree: edu.degree,
      fieldOfStudy: edu.fieldOfStudy,
      institution: edu.institution,
    })),
  };
}

export function signInterviewToken(
  claims: InterviewTokenClaims,
  secretOverride?: string
): string {
  const secret = resolveSigningSecret(secretOverride);
  if (!secret) {
    throw new Error("Server signing secret is not configured.");
  }

  const trimmedClaims: InterviewTokenClaims = {
    ...claims,
    seenSubmissionIds: claims.seenSubmissionIds.slice(-MAX_TRACKED_SUBMISSIONS),
    internalEvaluations: claims.internalEvaluations.slice(-40),
  };

  const encoded = Buffer.from(JSON.stringify(trimmedClaims), "utf8").toString(
    "base64url"
  );
  const sig = signEncodedPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifyInterviewToken(
  token: string,
  options?: {
    nowMs?: number;
    enforceActiveWindow?: boolean;
    secretOverride?: string;
  }
): TokenVerifyResult {
  const secret = resolveSigningSecret(options?.secretOverride);
  if (!secret) {
    return { ok: false, reason: "MISSING_SECRET" };
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, reason: "MALFORMED" };
  }

  const [encodedPayload, providedSig] = parts;
  const expectedSig = signEncodedPayload(encodedPayload, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as InterviewTokenClaims;

    if (
      !decoded ||
      typeof decoded.sessionId !== "string" ||
      typeof decoded.startedAtMs !== "number" ||
      typeof decoded.expiresAtMs !== "number" ||
      !decoded.config ||
      !decoded.resumeDigest
    ) {
      return { ok: false, reason: "MALFORMED" };
    }

    const nowMs = options?.nowMs ?? Date.now();
    if (
      options?.enforceActiveWindow &&
      nowMs > decoded.expiresAtMs + EXPIRATION_GRACE_MS
    ) {
      return { ok: false, reason: "EXPIRED" };
    }

    return { ok: true, claims: decoded };
  } catch {
    return { ok: false, reason: "MALFORMED" };
  }
}
