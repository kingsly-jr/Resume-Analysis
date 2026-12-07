import { z } from "zod";
import type { ExtractedCandidateData } from "@/types/candidate";
import type {
  InternalAnswerEvaluation,
  InterviewConfig,
  InterviewDifficulty,
  InterviewDurationMinutes,
  InterviewPerformanceReport,
} from "@/types/interview";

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

export const GeminiFemaleVoiceSchema = z.enum([
  "Kore",
  "Aoede",
  "Zephyr",
  "Leda",
]);

export const InterviewConfigSchema: z.ZodType<InterviewConfig> = z.object({
  role: z.string().trim().min(2).max(120),
  selectedTechnologies: z
    .array(z.string().trim().min(1).max(80))
    .min(1)
    .max(30),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  durationMinutes: z.union([
    z.literal(5),
    z.literal(15),
    z.literal(30),
    z.literal(45),
  ]),
  voiceName: GeminiFemaleVoiceSchema.optional(),
});

const InterviewHistoryItemSchema = z.object({
  speaker: z.enum(["AI", "CANDIDATE"]),
  text: trimmedString,
});

export const InterviewStartRequestSchema = z.object({
  candidateProfile: candidateProfileInputSchema,
  config: InterviewConfigSchema,
});

export const InterviewTurnRequestSchema = z.object({
  interviewToken: z.string().trim().min(10).max(20_000),
  submissionId: z.string().trim().min(4).max(100),
  latestAnswer: z.string().trim().min(1).max(4000),
  messages: z.array(InterviewHistoryItemSchema).min(1).max(60),
});

export const InterviewReportRequestSchema = z.object({
  interviewToken: z.string().trim().min(10).max(20_000),
  messages: z.array(InterviewHistoryItemSchema).min(1).max(60),
});

export const InterviewTtsRequestSchema = z.object({
  interviewToken: z.string().trim().min(10).max(20_000),
  text: z.string().trim().min(1).max(2500),
  voiceName: GeminiFemaleVoiceSchema.optional().default("Kore"),
});

const GeminiOpeningOutputSchema = z.object({
  reply: z.string().trim().min(10).max(2000),
  topic: z.string().trim().min(2).max(120),
  questionNumber: z.number().int().min(1).max(1),
});

const InternalEvaluationSchema: z.ZodType<InternalAnswerEvaluation> = z.object({
  questionNumber: z.number().int().min(1).max(50),
  topic: z.string().trim().min(2).max(120),
  technicalAccuracy: z.enum(["STRONG", "PARTIAL", "WEAK"]),
  completeness: z.enum(["COMPLETE", "INCOMPLETE"]),
  clarity: z.enum(["CLEAR", "UNCLEAR"]),
  notes: z.string().trim().min(3).max(500),
});

const GeminiTurnAdvanceOutputSchema = z.object({
  reply: z.string().trim().min(5).max(2000),
  topic: z.string().trim().min(2).max(120),
  questionNumber: z.number().int().min(1).max(50),
  shouldConclude: z.boolean(),
  internalEvaluation: InternalEvaluationSchema,
});

const GeminiReportOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  readinessVerdict: z.string().trim().min(2).max(120),
  executiveSummary: z.string().trim().min(10).max(1800),
  categoryScores: z
    .array(
      z.object({
        category: z.string().trim().min(2).max(80),
        score: z.number().min(0).max(100),
        summary: z.string().trim().min(4).max(450),
      })
    )
    .min(6)
    .max(6),
  strongAreas: z.array(z.string().trim().min(2)).min(1).max(8),
  weakAreas: z.array(z.string().trim().min(2)).min(1).max(8),
  topicsRequiringImprovement: z.array(z.string().trim().min(2)).min(1).max(8),
  learningResources: z.array(z.string().trim().min(2)).min(1).max(8),
  suggestedNextDifficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  questionFeedback: z
    .array(
      z.object({
        question: z.string().trim().min(2).max(600),
        candidateAnswer: z.string().trim().min(1).max(2000),
        technicalEvaluation: z.string().trim().min(4).max(700),
        whatDidWell: z.string().trim().min(2).max(500),
        whatWasMissingOrIncorrect: z.string().trim().min(2).max(500),
        suggestedImprovedAnswer: z.string().trim().min(4).max(1000),
      })
    )
    .min(1)
    .max(30),
  improvementRoadmap: z
    .array(
      z.object({
        phase: z.string().trim().min(2).max(80),
        focus: z.string().trim().min(2).max(160),
        action: z.string().trim().min(4).max(600),
      })
    )
    .min(2)
    .max(6),
});

export function parseGeminiOpeningResponse(rawText: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false as const, reason: "Model returned invalid JSON." };
  }

  const result = GeminiOpeningOutputSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false as const,
      reason: "Opening interview question failed schema validation.",
    };
  }

  return { ok: true as const, data: result.data };
}

export function parseGeminiTurnAdvanceResponse(rawText: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false as const, reason: "Model returned invalid JSON." };
  }

  const result = GeminiTurnAdvanceOutputSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false as const,
      reason: "Interview turn evaluation failed schema validation.",
    };
  }

  return { ok: true as const, data: result.data };
}

export function parseGeminiInterviewReportResponse(
  rawText: string,
  meta: {
    model: string;
    difficulty: InterviewDifficulty;
    durationMinutes: InterviewDurationMinutes;
    elapsedSeconds: number;
  }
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
      difficulty: meta.difficulty,
      durationMinutes: meta.durationMinutes,
      elapsedSeconds: meta.elapsedSeconds,
      categoryScores: result.data.categoryScores.map((item) => ({
        ...item,
        score: Math.round(item.score),
      })),
      generatedAt: new Date().toISOString(),
      model: meta.model,
    },
  };
}
