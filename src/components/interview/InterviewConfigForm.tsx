"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Briefcase,
  Clock,
  Code2,
  Gauge,
  Volume2,
} from "lucide-react";
import { FEMALE_GEMINI_VOICES } from "@/lib/config/ai";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import type { ExtractedCandidateData } from "@/types/candidate";
import type {
  GeminiFemaleVoice,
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
      "Programming fundamentals, core definitions, simple examples, and basic project understanding.",
  },
  {
    value: "INTERMEDIATE",
    label: "Intermediate",
    description:
      "Practical implementation, real-world scenarios, debugging, database interactions, and project architecture.",
  },
  {
    value: "ADVANCED",
    label: "Advanced",
    description:
      "Complex technical scenarios, system design, performance tuning, and deep architectural decisions.",
  },
];

const DURATION_OPTIONS: readonly InterviewDurationMinutes[] = [5, 15, 30, 45];

function extractResumeTechnologies(profile: ExtractedCandidateData): string[] {
  const fromSkills = [
    ...profile.technicalSkills.programmingLanguages,
    ...profile.technicalSkills.frameworks,
    ...profile.technicalSkills.libraries,
    ...profile.technicalSkills.databases,
    ...profile.technicalSkills.developerTools,
    ...profile.technicalSkills.platformsAndTechnologies,
  ];
  const fromProjects = profile.projects.flatMap((p) => p.technologies);

  const unique = Array.from(
    new Set(
      [...fromSkills, ...fromProjects]
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    )
  ).slice(0, 20);

  if (unique.length > 0) {
    return unique;
  }

  return ["General Problem Solving", "Software Engineering Fundamentals"];
}

function suggestRolesFromProfile(
  profile: ExtractedCandidateData,
  technologies: string[]
): string[] {
  const suggestions = new Set<string>();
  const latestTitle = profile.workExperience[0]?.jobTitle?.trim();
  if (latestTitle) {
    suggestions.add(latestTitle);
  }

  const joined = technologies.join(" ").toLowerCase();
  if (
    joined.includes("react") ||
    joined.includes("next") ||
    joined.includes("typescript")
  ) {
    suggestions.add("Frontend / Full-Stack Developer");
  }
  if (
    joined.includes("java") ||
    joined.includes("spring") ||
    joined.includes("node") ||
    joined.includes("sql")
  ) {
    suggestions.add("Backend Software Developer");
  }
  if (
    joined.includes("python") ||
    joined.includes("tensorflow") ||
    joined.includes("pytorch")
  ) {
    suggestions.add("AI / Data Engineer");
  }

  suggestions.add("Full-Stack Developer");
  suggestions.add("Software Engineer");

  return Array.from(suggestions).slice(0, 4);
}

export function InterviewConfigForm({
  profile,
  initialConfig,
  onSubmit,
}: InterviewConfigFormProps) {
  const resumeTechnologies = useMemo(
    () => extractResumeTechnologies(profile),
    [profile]
  );
  const suggestedRoles = useMemo(
    () => suggestRolesFromProfile(profile, resumeTechnologies),
    [profile, resumeTechnologies]
  );

  const [role, setRole] = useState(
    initialConfig?.role ?? suggestedRoles[0] ?? "Software Engineer"
  );
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>(
    initialConfig?.selectedTechnologies?.length
      ? initialConfig.selectedTechnologies
      : resumeTechnologies.slice(0, 12)
  );
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>(
    initialConfig?.difficulty ?? "INTERMEDIATE"
  );
  const [durationMinutes, setDurationMinutes] =
    useState<InterviewDurationMinutes>(initialConfig?.durationMinutes ?? 15);
  const [voiceName, setVoiceName] = useState<GeminiFemaleVoice>(
    initialConfig?.voiceName ?? "Kore"
  );
  const [error, setError] = useState<string | null>(null);

  const toggleTechnology = (tech: string) => {
    setSelectedTechnologies((prev) =>
      prev.includes(tech) ? prev.filter((item) => item !== tech) : [...prev, tech]
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedRole = role.trim();
    if (trimmedRole.length < 2) {
      setError("Please enter or select a target role (at least 2 characters).");
      return;
    }
    if (selectedTechnologies.length === 0) {
      setError("Select at least one technology from your resume to focus on.");
      return;
    }
    setError(null);
    onSubmit({
      role: trimmedRole,
      selectedTechnologies,
      difficulty,
      durationMinutes,
      voiceName,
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
          Select your target role, focus technologies from your analyzed resume,
          difficulty level, and session duration.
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
          placeholder="e.g., Full-Stack Developer"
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-medium text-white">
            <Code2 className="h-4 w-4 text-neutral-400" aria-hidden="true" />
            Technologies from Your Resume ({selectedTechnologies.length} selected)
          </span>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setSelectedTechnologies(resumeTechnologies)}
              className="text-neutral-400 hover:text-white"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() =>
                setSelectedTechnologies(resumeTechnologies.slice(0, 1))
              }
              className="text-neutral-400 hover:text-white"
            >
              Minimal
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {resumeTechnologies.map((tech) => {
            const active = selectedTechnologies.includes(tech);
            return (
              <button
                key={tech}
                type="button"
                onClick={() => toggleTechnology(tech)}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-neutral-800 bg-black text-neutral-400 hover:border-neutral-600 hover:text-white"
                }`}
              >
                {tech}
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

      <div className="space-y-3">
        <span className="flex items-center gap-2 text-sm font-medium text-white">
          <Volume2 className="h-4 w-4 text-neutral-400" aria-hidden="true" />
          Interviewer Female Gemini Voice
        </span>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEMALE_GEMINI_VOICES.map((voice) => {
            const active = voiceName === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                onClick={() => setVoiceName(voice.id)}
                aria-pressed={active}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? "border-white bg-black text-white"
                    : "border-neutral-800 bg-black/40 text-neutral-300 hover:border-neutral-600"
                }`}
              >
                <p className="text-sm font-semibold text-white">
                  {voice.label}
                </p>
                <p className="mt-0.5 text-xs text-neutral-400">{voice.tone}</p>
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
          Next Step: Enter Interview Room
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </MagneticLiquidButton>
      </div>
    </form>
  );
}
