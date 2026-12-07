import { z } from "zod";
import type {
  InterviewConfig,
  InterviewPerformanceReport,
} from "@/types/interview";
import type { ExtractedCandidateData } from "@/types/candidate";

const trimmedString = z.string().trim().min(1).max(4000);
const nullableTrimmed = z.string().trim().nullable();
const stringList = z.array(z.string().trim());

const candidateProfileInputSchema: z.ZodType<ExtractedCandidateData> = z.object({
  personalInfo: z.object({
    fullName: nullableTrimmed,
    email: nullableTrimmed,
    phone: nullableTrimmed,
    location: nullableTrimmed,
    linkedinUrl: nullableTrimmed,
    githubUrl: nullableTrimmed,
    portfolioUrl: nullableTrimmed,
  }),
  education: z.array(
    z.object({
      degree: nullableTrimmed,
      institution: nullableTrimmed,
      fieldOfStudy: nullableTrimmed,
      durationOrGraduationYear: nullableTrimmed,
      gradeOrCgpa: nullableTrimmed,
    })
  ),
  workExperience: z.array(
    z.object({
      company: nullableTrimmed,
      jobTitle: nullableTrimmed,
      duration: nullableTrimmed,
      startDate: nullableTrimmed,
      endDate: nullableTrimmed,
      responsibilities: stringList,
      achievements: stringList,
    })
  ),
  technicalSkills: z.object({
    programmingLanguages: stringList,
    frameworks: stringList,
    libraries: stringList,
    databases: stringList,
    developerTools: stringList,
    platformsAndTechnologies: stringList,
  }),
  projects: z.array(
    z.object({
      name: nullableTrimmed,
      description: nullableTrimmed,
      technologies: stringList,
      responsibilities: stringList,
      achievements: stringList,
    })
  ),
  achievements: z.object({
    certifications: stringList,
    awards: stringList,
    publications: stringList,
    recognitions: stringList,
    other: stringList,
  }),
  experienceSummary: z.object({
    totalProfessionalExperience: nullableTrimmed,
    totalYearsEstimate: z.number().min(0).max(80).nullable(),
    relevantExperience: nullableTrimmed,
    levelClassification: z.enum(["FRESHER", "EXPERIENCED", "UNCLEAR"]),
  }),
});

export const InterviewConfigSchema: z.ZodType<InterviewConfig> = z.object({
  role: z.string().trim().min(2).max(120),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "SENIOR"]),
  durationMinutes: z.union([
    z.literal(5),
    z.literal(10),
    z.literal(15),
    z.literal(30),
  ]),
});

const InterviewHistoryItemSchema = z.object({
  speaker: z.enum(["AI", "CANDIDATE"]),
  text: trimmedString,
});

export const InterviewTurnRequestSchema = z.object({
  candidateProfile: candidateProfileInputSchema,
  config: InterviewConfigSchema,
  messages: z.array(InterviewHistoryItemSchema).max(60),
  remainingSeconds: z.number().int().min(0).max(3600),
});

export const InterviewReportRequestSchema = z.object({
  candidateProfile: candidateProfileInputSchema,
  config: InterviewConfigSchema,
  messages: z.array(InterviewHistoryItemSchema).min(1).max(60),
  elapsedSeconds: z.number().int().min(0).max(3600),
});

const GeminiTurnOutputSchema = z.object({
  reply: z.string().trim().min(5).max(1800),
  topic: z.string().trim().min(2).max(120),
  questionNumber: z.number().int().min(1).max(40),
  shouldConclude: z.boolean(),
});

const GeminiReportOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  readinessVerdict: z.string().trim().min(2).max(120),
  executiveSummary: z.string().trim().min(10).max(1500),
  categoryScores: z
    .array(
      z.object({
        category: z.string().trim().min(2).max(80),
        score: z.number().min(0).max(100),
        summary: z.string().trim().min(4).max(400),
      })
    )
    .min(3)
    .max(6),
  strengths: z.array(z.string().trim().min(2)).min(1).max(8),
  areasToImprove: z.array(z.string().trim().min(2)).min(1).max(8),
  questionFeedback: z
    .array(
      z.object({
        question: z.string().trim().min(2).max(500),
        assessment: z.string().trim().min(4).max(600),
        improvementTip: z.string().trim().min(4).max(500),
      })
    )
    .max(20),
  improvementRoadmap: z
    .array(
      z.object({
        phase: z.string().trim().min(2).max(80),
        focus: z.string().trim().min(2).max(160),
        action: z.string().trim().min(4).max(500),
      })
    )
    .min(2)
    .max(6),
});

export function parseGeminiInterviewTurnResponse(rawText: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false as const, reason: "Model returned invalid JSON." };
  }

  const result = GeminiTurnOutputSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false as const,
      reason: "Interview turn output failed schema validation.",
    };
  }

  return { ok: true as const, data: result.data };
}

export function parseGeminiInterviewReportResponse(
  rawText: string,
  model: string
):
  | { ok: true; report: InterviewPerformanceReport }
  | { ok: false; reason: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false as const, reason: "Model returned invalid JSON." };
  }

  const result = GeminiReportOutputSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false as const,
      reason: "Performance report output failed schema validation.",
    };
  }

  return {
    ok: true,
    report: {
      ...result.data,
      overallScore: Math.round(result.data.overallScore),
      categoryScores: result.data.categoryScores.map((item) => ({
        ...item,
        score: Math.round(item.score),
      })),
      generatedAt: new Date().toISOString(),
      model,
    },
  };
}
