"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Clock, Gauge, Briefcase } from "lucide-react";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import type { ExtractedCandidateData } from "@/types/candidate";
import type {
  InterviewConfig,
  InterviewDifficulty,
  InterviewDurationMinutes,
} from "@/types/interview";

interface InterviewConfigFormProps {
  profile: ExtractedCandidateData;
  initialConfig: InterviewConfig | null;
  onSubmit: (config: InterviewConfig) => void;
}

const DIFFICULTY_OPTIONS: ReadonlyArray<{
  value: InterviewDifficulty;
  label: string;
  description: string;
}> = [
  {
    value: "BEGINNER",
    label: "Beginner",
    description:
      "Core concepts, resume walkthroughs, and foundational project questions.",
  },
  {
    value: "INTERMEDIATE",
    label: "Intermediate",
    description:
      "Applied engineering trade-offs, debugging scenarios, and architecture depth.",
  },
  {
    value: "SENIOR",
    label: "Senior",
    description:
      "System design, scalability bottlenecks, technical ownership, and edge cases.",
  },
];

const DURATION_OPTIONS: readonly InterviewDurationMinutes[] = [5, 10, 15, 30];

function suggestRolesFromProfile(profile: ExtractedCandidateData): string[] {
  const suggestions = new Set<string>();
  const allSkills = [
    ...profile.technicalSkills.programmingLanguages,
    ...profile.technicalSkills.frameworks,
    ...profile.technicalSkills.databases,
    ...profile.technicalSkills.platformsAndTechnologies,
  ]
    .join(" ")
    .toLowerCase();

  const latestTitle = profile.workExperience[0]?.jobTitle?.trim();
  if (latestTitle) {
    suggestions.add(latestTitle);
  }

  if (
    allSkills.includes("react") ||
    allSkills.includes("next") ||
    allSkills.includes("typescript")
  ) {
    suggestions.add("Frontend / Full-Stack Engineer");
  }
  if (
    allSkills.includes("node") ||
    allSkills.includes("java") ||
    allSkills.includes("go") ||
    allSkills.includes("sql") ||
    allSkills.includes("postgres")
  ) {
    suggestions.add("Backend Software Engineer");
  }
  if (
    allSkills.includes("python") ||
    allSkills.includes("tensorflow") ||
    allSkills.includes("pytorch") ||
    allSkills.includes("ml")
  ) {
    suggestions.add("AI / Data Engineer");
  }

  suggestions.add("Full-Stack Software Engineer");
  suggestions.add("Software Engineer");

  return Array.from(suggestions).slice(0, 4);
}

export function InterviewConfigForm({
  profile,
  initialConfig,
  onSubmit,
}: InterviewConfigFormProps) {
  const suggestedRoles = useMemo(
    () => suggestRolesFromProfile(profile),
    [profile]
  );

  const [role, setRole] = useState(
    initialConfig?.role ?? suggestedRoles[0] ?? "Software Engineer"
  );
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>(
    initialConfig?.difficulty ?? "INTERMEDIATE"
  );
  const [durationMinutes, setDurationMinutes] =
    useState<InterviewDurationMinutes>(initialConfig?.durationMinutes ?? 10);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedRole = role.trim();
    if (trimmedRole.length < 2) {
      setError("Please enter or select a target role (at least 2 characters).");
      return;
    }
    setError(null);
    onSubmit({
      role: trimmedRole,
      difficulty,
      durationMinutes,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-7"
    >
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-white sm:text-2xl">
          Step 3: Interview Configuration
        </h1>
        <p className="text-sm text-neutral-400">
          Choose your target role, difficulty level, and session duration before
          starting the real-time voice interview.
        </p>
      </div>

      <div className="space-y-3">
        <label
          htmlFor="interview-role-input"
          className="flex items-center gap-2 text-sm font-medium text-white"
        >
          <Briefcase className="h-4 w-4 text-neutral-400" aria-hidden="true" />
          Target Role
        </label>
        <input
          id="interview-role-input"
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          maxLength={120}
          placeholder="e.g., Full-Stack Engineer"
          className="w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
        />

        <div className="flex flex-wrap gap-2">
          {suggestedRoles.map((suggestion) => {
            const active = role.trim() === suggestion;
            return (
              <button
                key={suggestion}
                type="button"
                onClick={() => setRole(suggestion)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-neutral-800 bg-black text-neutral-300 hover:border-neutral-600 hover:text-white"
                }`}
              >
                {suggestion}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <span className="flex items-center gap-2 text-sm font-medium text-white">
          <Gauge className="h-4 w-4 text-neutral-400" aria-hidden="true" />
          Difficulty Level
        </span>
        <div className="grid gap-3 md:grid-cols-3">
          {DIFFICULTY_OPTIONS.map((option) => {
            const active = difficulty === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setDifficulty(option.value)}
                aria-pressed={active}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? "border-white bg-black text-white"
                    : "border-neutral-800 bg-black/40 text-neutral-300 hover:border-neutral-600"
                }`}
              >
                <p className="text-sm font-semibold text-white">
                  {option.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <span className="flex items-center gap-2 text-sm font-medium text-white">
          <Clock className="h-4 w-4 text-neutral-400" aria-hidden="true" />
          Interview Duration
        </span>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DURATION_OPTIONS.map((minutes) => {
            const active = durationMinutes === minutes;
            return (
              <button
                key={minutes}
                type="button"
                onClick={() => setDurationMinutes(minutes)}
                aria-pressed={active}
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-neutral-800 bg-black text-neutral-300 hover:border-neutral-600 hover:text-white"
                }`}
              >
                {minutes} min
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end border-t border-neutral-800 pt-5">
        <MagneticLiquidButton type="submit" variant="primary">
          Next Step: Start Voice Interview
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </MagneticLiquidButton>
      </div>
    </form>
  );
}
