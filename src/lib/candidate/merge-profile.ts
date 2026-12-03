import type {
  CandidateSessionRecord,
  ExtractedCandidateData,
  PersonalInfo,
} from "@/types/candidate";

export type FieldSource = "AI" | "RECRUITER" | "MISSING";
export type SectionSource = "AI" | "RECRUITER" | "EMPTY";

export const EMPTY_EXTRACTED_DATA: ExtractedCandidateData = {
  personalInfo: {
    fullName: null,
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

export interface MergedCandidateProfile {
  profile: ExtractedCandidateData;
  personalInfoSources: Record<keyof PersonalInfo, FieldSource>;
  sectionSources: {
    personalInfo: SectionSource;
    education: SectionSource;
    workExperience: SectionSource;
    technicalSkills: SectionSource;
    projects: SectionSource;
    achievements: SectionSource;
    experienceSummary: SectionSource;
  };
  hasRecruiterEdits: boolean;
}

const PERSONAL_INFO_KEYS: (keyof PersonalInfo)[] = [
  "fullName",
  "email",
  "phone",
  "location",
  "linkedinUrl",
  "githubUrl",
  "portfolioUrl",
];

function hasOwn<T extends object>(obj: T | null | undefined, key: PropertyKey): boolean {
  return Boolean(obj && Object.prototype.hasOwnProperty.call(obj, key));
}

function hasAnySkill(skills: ExtractedCandidateData["technicalSkills"]): boolean {
  return (
    skills.programmingLanguages.length > 0 ||
    skills.frameworks.length > 0 ||
    skills.libraries.length > 0 ||
    skills.databases.length > 0 ||
    skills.developerTools.length > 0 ||
    skills.platformsAndTechnologies.length > 0
  );
}

function hasAnyAchievement(
  achievements: ExtractedCandidateData["achievements"]
): boolean {
  return (
    achievements.certifications.length > 0 ||
    achievements.awards.length > 0 ||
    achievements.publications.length > 0 ||
    achievements.recognitions.length > 0 ||
    achievements.other.length > 0
  );
}

/**
 * Deterministically merges immutable aiAnalysis with recruiterCorrections,
 * preserving field and section provenance without mutating either source.
 */
export function mergeCandidateProfile(
  record: CandidateSessionRecord
): MergedCandidateProfile {
  const ai = record.aiAnalysis;
  const corr = record.recruiterCorrections;

  const personalInfo: PersonalInfo = { ...EMPTY_EXTRACTED_DATA.personalInfo };
  const personalInfoSources = {} as Record<keyof PersonalInfo, FieldSource>;
  let personalHasRecruiterEdit = false;
  let personalHasAiValue = false;

  for (const key of PERSONAL_INFO_KEYS) {
    const overridden = hasOwn(corr?.personalInfo, key);
    if (overridden && corr?.personalInfo) {
      personalInfo[key] = corr.personalInfo[key] ?? null;
      personalInfoSources[key] = "RECRUITER";
      personalHasRecruiterEdit = true;
    } else {
      const aiVal = ai?.personalInfo[key] ?? null;
      personalInfo[key] = aiVal;
      if (aiVal !== null && aiVal.length > 0) {
        personalInfoSources[key] = "AI";
        personalHasAiValue = true;
      } else {
        personalInfoSources[key] = "MISSING";
      }
    }
  }

  const education =
    corr?.education !== undefined
      ? corr.education
      : (ai?.education ?? EMPTY_EXTRACTED_DATA.education);
  const workExperience =
    corr?.workExperience !== undefined
      ? corr.workExperience
      : (ai?.workExperience ?? EMPTY_EXTRACTED_DATA.workExperience);
  const technicalSkills =
    corr?.technicalSkills !== undefined
      ? corr.technicalSkills
      : (ai?.technicalSkills ?? EMPTY_EXTRACTED_DATA.technicalSkills);
  const projects =
    corr?.projects !== undefined
      ? corr.projects
      : (ai?.projects ?? EMPTY_EXTRACTED_DATA.projects);
  const achievements =
    corr?.achievements !== undefined
      ? corr.achievements
      : (ai?.achievements ?? EMPTY_EXTRACTED_DATA.achievements);
  const experienceSummary =
    corr?.experienceSummary !== undefined
      ? corr.experienceSummary
      : (ai?.experienceSummary ?? EMPTY_EXTRACTED_DATA.experienceSummary);

  const sectionSources = {
    personalInfo: personalHasRecruiterEdit
      ? "RECRUITER"
      : personalHasAiValue
        ? "AI"
        : "EMPTY",
    education:
      corr?.education !== undefined
        ? "RECRUITER"
        : education.length > 0
          ? "AI"
          : "EMPTY",
    workExperience:
      corr?.workExperience !== undefined
        ? "RECRUITER"
        : workExperience.length > 0
          ? "AI"
          : "EMPTY",
    technicalSkills:
      corr?.technicalSkills !== undefined
        ? "RECRUITER"
        : hasAnySkill(technicalSkills)
          ? "AI"
          : "EMPTY",
    projects:
      corr?.projects !== undefined
        ? "RECRUITER"
        : projects.length > 0
          ? "AI"
          : "EMPTY",
    achievements:
      corr?.achievements !== undefined
        ? "RECRUITER"
        : hasAnyAchievement(achievements)
          ? "AI"
          : "EMPTY",
    experienceSummary:
      corr?.experienceSummary !== undefined
        ? "RECRUITER"
        : experienceSummary.totalProfessionalExperience ||
            experienceSummary.totalYearsEstimate !== null ||
            experienceSummary.relevantExperience ||
            experienceSummary.levelClassification !== "UNCLEAR"
          ? "AI"
          : "EMPTY",
  } satisfies MergedCandidateProfile["sectionSources"];

  return {
    profile: {
      personalInfo,
      education,
      workExperience,
      technicalSkills,
      projects,
      achievements,
      experienceSummary,
    },
    personalInfoSources,
    sectionSources,
    hasRecruiterEdits: record.correctedFields.length > 0,
  };
}

/**
 * Computes minimal recruiterCorrections and correctedFields by diffing edited values
 * against the baseline AI extraction (or empty baseline if not yet analyzed).
 */
export function computeCorrectionDiff(
  aiAnalysis: ExtractedCandidateData | null,
  edited: ExtractedCandidateData
): {
  corrections: Partial<ExtractedCandidateData> | null;
  correctedFields: string[];
} {
  const base = aiAnalysis ?? EMPTY_EXTRACTED_DATA;
  const corrections: Partial<ExtractedCandidateData> = {};
  const correctedFields: string[] = [];

  const personalDiff: Partial<PersonalInfo> = {};
  let hasPersonalDiff = false;
  for (const key of PERSONAL_INFO_KEYS) {
    const nextVal = edited.personalInfo[key]?.trim() || null;
    const baseVal = base.personalInfo[key] ?? null;
    if (nextVal !== baseVal) {
      personalDiff[key] = nextVal;
      correctedFields.push(`personalInfo.${key}`);
      hasPersonalDiff = true;
    }
  }
  if (hasPersonalDiff) {
    corrections.personalInfo = personalDiff as PersonalInfo;
  }

  const arrayOrObjectSections = [
    "education",
    "workExperience",
    "technicalSkills",
    "projects",
    "achievements",
    "experienceSummary",
  ] as const;

  for (const section of arrayOrObjectSections) {
    if (JSON.stringify(edited[section]) !== JSON.stringify(base[section])) {
      (corrections as Record<string, unknown>)[section] = edited[section];
      correctedFields.push(section);
    }
  }

  return {
    corrections: correctedFields.length > 0 ? corrections : null,
    correctedFields,
  };
}
