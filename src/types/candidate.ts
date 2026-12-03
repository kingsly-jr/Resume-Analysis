export type AnalysisStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type AnalysisConfidence = "HIGH" | "MEDIUM" | "LOW";

export interface PersonalInfo {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
}

export interface EducationEntry {
  degree: string | null;
  institution: string | null;
  fieldOfStudy: string | null;
  durationOrGraduationYear: string | null;
  gradeOrCgpa: string | null;
}

export interface WorkExperienceEntry {
  company: string | null;
  jobTitle: string | null;
  duration: string | null;
  startDate: string | null;
  endDate: string | null;
  responsibilities: string[];
  achievements: string[];
}

export interface TechnicalSkills {
  programmingLanguages: string[];
  frameworks: string[];
  libraries: string[];
  databases: string[];
  developerTools: string[];
  platformsAndTechnologies: string[];
}

export interface ProjectEntry {
  name: string | null;
  description: string | null;
  technologies: string[];
  responsibilities: string[];
  achievements: string[];
}

export interface Achievements {
  certifications: string[];
  awards: string[];
  publications: string[];
  recognitions: string[];
  other: string[];
}

export interface ExperienceSummary {
  totalProfessionalExperience: string | null;
  totalYearsEstimate: number | null;
  relevantExperience: string | null;
  levelClassification: "FRESHER" | "EXPERIENCED" | "UNCLEAR";
}

export interface ExtractedCandidateData {
  personalInfo: PersonalInfo;
  education: EducationEntry[];
  workExperience: WorkExperienceEntry[];
  technicalSkills: TechnicalSkills;
  projects: ProjectEntry[];
  achievements: Achievements;
  experienceSummary: ExperienceSummary;
}

export interface AnalysisMeta {
  model: string;
  analyzedAt: string;
  confidence: AnalysisConfidence;
  isLikelyScannedOrUnreadable: boolean;
  missingFields: string[];
  ambiguousFields: string[];
  warnings: string[];
}

export interface AnalysisErrorInfo {
  code: string;
  message: string;
  retryable: boolean;
  occurredAt: string;
}

export interface ResumeMeta {
  fileName: string;
  fileSize: number;
  mimeType: string;
  sha256: string;
  selectedAt: string;
}

/**
 * Ephemeral candidate record stored solely in React in-memory state for the active session.
 * Never persisted to IndexedDB, localStorage, sessionStorage, cookies, or any database.
 */
export interface CandidateSessionRecord {
  id: string;
  resumeFile: File;
  resumeMeta: ResumeMeta;
  analysisStatus: AnalysisStatus;
  analysisError: AnalysisErrorInfo | null;
  aiAnalysis: ExtractedCandidateData | null;
  aiAnalysisMeta: AnalysisMeta | null;
  recruiterCorrections: Partial<ExtractedCandidateData> | null;
  correctedFields: string[];
  lastCorrectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
