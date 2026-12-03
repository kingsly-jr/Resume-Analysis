import { z } from "zod";
import type { AnalysisMeta, ExtractedCandidateData } from "@/types/candidate";

const nullableString = z
  .string()
  .nullable()
  .transform((value) => {
    if (value === null) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  });

const stringList = z
  .array(z.string())
  .transform((items) =>
    items.map((item) => item.trim()).filter((item) => item.length > 0)
  );

export const PersonalInfoSchema = z.object({
  fullName: nullableString,
  email: nullableString,
  phone: nullableString,
  location: nullableString,
  linkedinUrl: nullableString,
  githubUrl: nullableString,
  portfolioUrl: nullableString,
});

export const EducationEntrySchema = z.object({
  degree: nullableString,
  institution: nullableString,
  fieldOfStudy: nullableString,
  durationOrGraduationYear: nullableString,
  gradeOrCgpa: nullableString,
});

export const WorkExperienceEntrySchema = z.object({
  company: nullableString,
  jobTitle: nullableString,
  duration: nullableString,
  startDate: nullableString,
  endDate: nullableString,
  responsibilities: stringList,
  achievements: stringList,
});

export const TechnicalSkillsSchema = z.object({
  programmingLanguages: stringList,
  frameworks: stringList,
  libraries: stringList,
  databases: stringList,
  developerTools: stringList,
  platformsAndTechnologies: stringList,
});

export const ProjectEntrySchema = z.object({
  name: nullableString,
  description: nullableString,
  technologies: stringList,
  responsibilities: stringList,
  achievements: stringList,
});

export const AchievementsSchema = z.object({
  certifications: stringList,
  awards: stringList,
  publications: stringList,
  recognitions: stringList,
  other: stringList,
});

export const ExperienceSummarySchema = z.object({
  totalProfessionalExperience: nullableString,
  totalYearsEstimate: z.number().min(0).max(80).nullable(),
  relevantExperience: nullableString,
  levelClassification: z.enum(["FRESHER", "EXPERIENCED", "UNCLEAR"]),
});

export const ExtractedCandidateSchema: z.ZodType<ExtractedCandidateData> =
  z.object({
    personalInfo: PersonalInfoSchema,
    education: z.array(EducationEntrySchema),
    workExperience: z.array(WorkExperienceEntrySchema),
    technicalSkills: TechnicalSkillsSchema,
    projects: z.array(ProjectEntrySchema),
    achievements: AchievementsSchema,
    experienceSummary: ExperienceSummarySchema,
  });

export const GeminiDiagnosticsSchema = z.object({
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
  isLikelyScannedOrUnreadable: z.boolean(),
  missingFields: stringList,
  ambiguousFields: stringList,
  warnings: stringList,
});

export const GeminiExtractionPayloadSchema = z.object({
  extracted: ExtractedCandidateSchema,
  diagnostics: GeminiDiagnosticsSchema,
});

export type GeminiExtractionPayload = z.infer<
  typeof GeminiExtractionPayloadSchema
>;

export interface ValidatedResumeExtraction {
  analysis: ExtractedCandidateData;
  meta: Omit<AnalysisMeta, "model" | "analyzedAt">;
}

/**
 * Parses and strictly validates raw JSON returned by Gemini before storing or rendering.
 */
export function parseGeminiResumeResponse(
  rawText: string
):
  | { ok: true; data: ValidatedResumeExtraction }
  | { ok: false; reason: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, reason: "Model returned invalid JSON." };
  }

  const result = GeminiExtractionPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    return {
      ok: false,
      reason: "Model output failed structured candidate schema validation.",
    };
  }

  const { extracted, diagnostics } = result.data;
  const warnings = [...diagnostics.warnings];

  const hasAnyCoreFact = Boolean(
    extracted.personalInfo.fullName ||
      extracted.personalInfo.email ||
      extracted.education.length > 0 ||
      extracted.workExperience.length > 0 ||
      extracted.projects.length > 0
  );

  if (diagnostics.isLikelyScannedOrUnreadable && !hasAnyCoreFact) {
    warnings.push(
      "This PDF appears to be scanned or image-based with insufficient readable text for reliable extraction."
    );
  }

  return {
    ok: true,
    data: {
      analysis: extracted,
      meta: {
        confidence: diagnostics.confidence,
        isLikelyScannedOrUnreadable: diagnostics.isLikelyScannedOrUnreadable,
        missingFields: diagnostics.missingFields,
        ambiguousFields: diagnostics.ambiguousFields,
        warnings: Array.from(new Set(warnings)),
      },
    },
  };
}
