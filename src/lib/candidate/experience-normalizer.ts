import type {
  ExtractedCandidateData,
  WorkExperienceEntry,
} from "@/types/candidate";

const MONTH_INDEX_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const PRESENT_MARKER_PATTERN =
  /^(present|current|currently|ongoing|now|till\s*date|to\s*date)$/i;

const INTERNSHIP_ROLE_PATTERN =
  /\b(intern|internship|trainee|apprentice|fellowship|industrial\s+training|summer\s+training|co-op|coop)\b/i;

interface MonthInterval {
  start: number;
  end: number;
}

function parseMonthPoint(
  raw: string | null | undefined,
  referenceDate: Date,
  boundRole: "start" | "end"
): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (PRESENT_MARKER_PATTERN.test(trimmed)) {
    return referenceDate.getUTCFullYear() * 12 + referenceDate.getUTCMonth();
  }

  // Matches YYYY-MM or YYYY/MM
  const isoMatch = /^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/.exec(trimmed);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1]!, 10);
    const month = Number.parseInt(isoMatch[2]!, 10);
    if (year >= 1960 && year <= 2100 && month >= 1 && month <= 12) {
      return year * 12 + (month - 1);
    }
  }

  // Matches MM/YYYY or MM-YYYY
  const numericMonthFirst = /^(\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (numericMonthFirst) {
    const month = Number.parseInt(numericMonthFirst[1]!, 10);
    const year = Number.parseInt(numericMonthFirst[2]!, 10);
    if (year >= 1960 && year <= 2100 && month >= 1 && month <= 12) {
      return year * 12 + (month - 1);
    }
  }

  // Matches "Jan 2023", "September, 2024", "May '24"
  const monthNameMatch =
    /^([a-z]+)\.?\s*,?\s*['’]?(\d{2}|\d{4})$/i.exec(trimmed);
  if (monthNameMatch) {
    const monthKey = monthNameMatch[1]!.toLowerCase();
    const monthIdx = MONTH_INDEX_MAP[monthKey];
    let year = Number.parseInt(monthNameMatch[2]!, 10);
    if (monthNameMatch[2]!.length === 2) {
      year += year >= 70 ? 1900 : 2000;
    }
    if (monthIdx !== undefined && year >= 1960 && year <= 2100) {
      return year * 12 + monthIdx;
    }
  }

  // Matches "2023 Jan" or "2023-Jan"
  const yearFirstMonthName = /^(\d{4})[\s-]+([a-z]+)\.?$/i.exec(trimmed);
  if (yearFirstMonthName) {
    const year = Number.parseInt(yearFirstMonthName[1]!, 10);
    const monthIdx = MONTH_INDEX_MAP[yearFirstMonthName[2]!.toLowerCase()];
    if (monthIdx !== undefined && year >= 1960 && year <= 2100) {
      return year * 12 + monthIdx;
    }
  }

  // Bare 4-digit year fallback
  const bareYear = /^(\d{4})$/.exec(trimmed);
  if (bareYear) {
    const year = Number.parseInt(bareYear[1]!, 10);
    if (year >= 1960 && year <= 2100) {
      return year * 12 + (boundRole === "start" ? 0 : 11);
    }
  }

  return null;
}

function extractEntryInterval(
  entry: WorkExperienceEntry,
  referenceDate: Date
): MonthInterval | null {
  let rawStart = entry.startDate;
  let rawEnd = entry.endDate;

  if ((!rawStart || !rawEnd) && entry.duration) {
    const rangeParts = entry.duration
      .split(/\s*(?:-|–|—|\bto\b)\s*/i)
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (rangeParts.length === 2) {
      rawStart = rawStart ?? rangeParts[0]!;
      rawEnd = rawEnd ?? rangeParts[1]!;
    }
  }

  const start = parseMonthPoint(rawStart, referenceDate, "start");
  const end = parseMonthPoint(rawEnd, referenceDate, "end");
  if (start === null || end === null || end < start) {
    return null;
  }

  // Represent each role as a half-open [start, end) interval of at least 1 month
  return {
    start,
    end: Math.max(start + 1, end),
  };
}

function mergeIntervalsAndSumMonths(intervals: MonthInterval[]): number {
  if (intervals.length === 0) return 0;

  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: MonthInterval[] = [sorted[0]!];

  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i]!;
    const prev = merged[merged.length - 1]!;
    if (current.start <= prev.end) {
      prev.end = Math.max(prev.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }

  return merged.reduce((sum, interval) => sum + (interval.end - interval.start), 0);
}

function formatMonthsLabel(totalMonths: number): string {
  const safeMonths = Math.max(0, Math.round(totalMonths));
  const years = Math.floor(safeMonths / 12);
  const months = safeMonths % 12;

  const parts: string[] = [];
  if (years > 0) {
    parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  }
  if (months > 0) {
    parts.push(`${months} ${months === 1 ? "month" : "months"}`);
  }
  return parts.length > 0 ? parts.join(" ") : "0 months";
}

function isInternshipRole(entry: WorkExperienceEntry): boolean {
  const combined = [entry.jobTitle, entry.duration]
    .filter(Boolean)
    .join(" ");
  return INTERNSHIP_ROLE_PATTERN.test(combined);
}

/**
 * Computes deterministic, non-overlapping professional experience totals from explicit
 * workExperience dates so repeated reanalyses of the same resume produce consistent numbers
 * without inventing undated facts.
 */
export function normalizeExtractedCandidateExperience(
  extracted: ExtractedCandidateData,
  referenceDate = new Date()
): ExtractedCandidateData {
  const { workExperience, education, projects } = extracted;

  if (workExperience.length === 0) {
    if (education.length === 0 && projects.length === 0) {
      return extracted;
    }

    return {
      ...extracted,
      experienceSummary: {
        ...extracted.experienceSummary,
        totalProfessionalExperience: "0 years (Fresher)",
        totalYearsEstimate: 0,
        levelClassification: "FRESHER",
      },
    };
  }

  const fullTimeIntervals: MonthInterval[] = [];
  const internshipIntervals: MonthInterval[] = [];

  for (const entry of workExperience) {
    const interval = extractEntryInterval(entry, referenceDate);
    if (!interval) continue;

    if (isInternshipRole(entry)) {
      internshipIntervals.push(interval);
    } else {
      fullTimeIntervals.push(interval);
    }
  }

  if (fullTimeIntervals.length > 0) {
    const fullTimeMonths = mergeIntervalsAndSumMonths(fullTimeIntervals);
    const totalYearsEstimate = Math.round((fullTimeMonths / 12) * 10) / 10;
    return {
      ...extracted,
      experienceSummary: {
        ...extracted.experienceSummary,
        totalProfessionalExperience: formatMonthsLabel(fullTimeMonths),
        totalYearsEstimate,
        levelClassification: "EXPERIENCED",
      },
    };
  }

  if (internshipIntervals.length > 0) {
    const internshipMonths = mergeIntervalsAndSumMonths(internshipIntervals);
    const totalYearsEstimate = Math.round((internshipMonths / 12) * 10) / 10;
    const isOneYearOrMore = internshipMonths >= 12;

    return {
      ...extracted,
      experienceSummary: {
        ...extracted.experienceSummary,
        totalProfessionalExperience: isOneYearOrMore
          ? `${formatMonthsLabel(internshipMonths)} (Internship)`
          : `0 years (${formatMonthsLabel(internshipMonths)} internship)`,
        totalYearsEstimate,
        levelClassification: isOneYearOrMore ? "EXPERIENCED" : "FRESHER",
      },
    };
  }

  return extracted;
}
