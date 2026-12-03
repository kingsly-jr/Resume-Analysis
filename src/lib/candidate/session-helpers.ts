import type {
  AnalysisErrorInfo,
  AnalysisMeta,
  AnalysisStatus,
  CandidateSessionRecord,
  ExtractedCandidateData,
} from "@/types/candidate";

export interface AddSessionCandidateInput {
  file: File;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sha256: string;
}

export type AddSessionCandidateResult =
  | { ok: true; records: CandidateSessionRecord[]; candidate: CandidateSessionRecord }
  | { ok: false; existingCandidate: CandidateSessionRecord };

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Adds a validated resume File to the temporary session list,
 * preventing accidental duplicate entries with the same SHA-256 hash.
 */
export function addCandidateToSession(
  records: CandidateSessionRecord[],
  input: AddSessionCandidateInput
): AddSessionCandidateResult {
  const existing = records.find((r) => r.resumeMeta.sha256 === input.sha256);
  if (existing) {
    return { ok: false, existingCandidate: existing };
  }

  const now = new Date().toISOString();
  const candidate: CandidateSessionRecord = {
    id: generateSessionId(),
    resumeFile: input.file,
    resumeMeta: {
      fileName: input.fileName,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      sha256: input.sha256,
      selectedAt: now,
    },
    analysisStatus: "PENDING",
    analysisError: null,
    aiAnalysis: null,
    aiAnalysisMeta: null,
    recruiterCorrections: null,
    correctedFields: [],
    lastCorrectedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  return {
    ok: true,
    records: [candidate, ...records],
    candidate,
  };
}

export function setCandidateStatus(
  records: CandidateSessionRecord[],
  candidateId: string,
  status: AnalysisStatus,
  error: AnalysisErrorInfo | null = null
): CandidateSessionRecord[] {
  const now = new Date().toISOString();
  return records.map((record) =>
    record.id === candidateId
      ? {
          ...record,
          analysisStatus: status,
          analysisError: error,
          updatedAt: now,
        }
      : record
  );
}

/**
 * Stores validated Gemini analysis results while preserving any existing recruiterCorrections.
 */
export function applyCandidateAnalysis(
  records: CandidateSessionRecord[],
  candidateId: string,
  analysis: ExtractedCandidateData,
  meta: AnalysisMeta
): CandidateSessionRecord[] {
  const now = new Date().toISOString();
  return records.map((record) =>
    record.id === candidateId
      ? {
          ...record,
          analysisStatus: "COMPLETED",
          analysisError: null,
          aiAnalysis: analysis,
          aiAnalysisMeta: meta,
          updatedAt: now,
        }
      : record
  );
}

export function applyRecruiterCorrections(
  records: CandidateSessionRecord[],
  candidateId: string,
  corrections: Partial<ExtractedCandidateData>,
  correctedFields: string[]
): CandidateSessionRecord[] {
  const now = new Date().toISOString();
  return records.map((record) =>
    record.id === candidateId
      ? {
          ...record,
          recruiterCorrections: corrections,
          correctedFields,
          lastCorrectedAt: now,
          updatedAt: now,
        }
      : record
  );
}

export function removeCandidateFromSession(
  records: CandidateSessionRecord[],
  candidateId: string
): CandidateSessionRecord[] {
  return records.filter((record) => record.id !== candidateId);
}

export function filterSessionCandidates(
  records: CandidateSessionRecord[],
  searchQuery: string,
  statusFilter: AnalysisStatus | "ALL"
): CandidateSessionRecord[] {
  const query = searchQuery.trim().toLowerCase();

  return records.filter((record) => {
    if (statusFilter !== "ALL" && record.analysisStatus !== statusFilter) {
      return false;
    }

    if (!query) {
      return true;
    }

    const effectiveName =
      record.recruiterCorrections?.personalInfo?.fullName ??
      record.aiAnalysis?.personalInfo.fullName ??
      "";
    const effectiveEmail =
      record.recruiterCorrections?.personalInfo?.email ??
      record.aiAnalysis?.personalInfo.email ??
      "";

    const skills = record.recruiterCorrections?.technicalSkills ??
      record.aiAnalysis?.technicalSkills;
    const allSkills = skills
      ? [
          ...skills.programmingLanguages,
          ...skills.frameworks,
          ...skills.libraries,
          ...skills.databases,
          ...skills.developerTools,
          ...skills.platformsAndTechnologies,
        ].join(" ")
      : "";

    const haystack = [
      record.resumeMeta.fileName,
      effectiveName,
      effectiveEmail,
      allSkills,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });
}
