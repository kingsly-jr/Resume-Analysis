"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import type {
  EducationEntry,
  ExtractedCandidateData,
  ProjectEntry,
  WorkExperienceEntry,
} from "@/types/candidate";

interface CandidateEditFormProps {
  initialProfile: ExtractedCandidateData;
  hasRecruiterEdits: boolean;
  hasAiAnalysis: boolean;
  onSave: (edited: ExtractedCandidateData) => void;
  onResetEdits: () => void;
  onCancel: () => void;
}

function splitLinesOrComma(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function splitLines(raw: string): string[] {
  return raw
    .split("\n")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function cloneProfile(data: ExtractedCandidateData): ExtractedCandidateData {
  return JSON.parse(JSON.stringify(data)) as ExtractedCandidateData;
}

export function CandidateEditForm({
  initialProfile,
  hasRecruiterEdits,
  hasAiAnalysis,
  onSave,
  onResetEdits,
  onCancel,
}: CandidateEditFormProps) {
  const [draft, setDraft] = useState<ExtractedCandidateData>(() =>
    cloneProfile(initialProfile)
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(draft);
  };

  const updatePersonal = (
    field: keyof ExtractedCandidateData["personalInfo"],
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: value.trim() ? value : null,
      },
    }));
  };

  const updateEducation = (
    index: number,
    field: keyof EducationEntry,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((entry, i) =>
        i === index
          ? { ...entry, [field]: value.trim() ? value : null }
          : entry
      ),
    }));
  };

  const updateWork = (
    index: number,
    patch: Partial<WorkExperienceEntry>
  ) => {
    setDraft((prev) => ({
      ...prev,
      workExperience: prev.workExperience.map((entry, i) =>
        i === index ? { ...entry, ...patch } : entry
      ),
    }));
  };

  const updateProject = (index: number, patch: Partial<ProjectEntry>) => {
    setDraft((prev) => ({
      ...prev,
      projects: prev.projects.map((entry, i) =>
        i === index ? { ...entry, ...patch } : entry
      ),
    }));
  };

  const inputClass =
    "mt-1 w-full rounded-md border border-neutral-800 bg-black px-2.5 py-1.5 text-sm text-white focus:border-white focus:outline-none";
  const sectionClass =
    "rounded-lg border border-neutral-800 bg-neutral-950 p-4 sm:p-5";
  const subBoxClass =
    "rounded border border-neutral-800 bg-black p-3.5";
  const labelClass = "text-xs font-medium text-neutral-300";
  const secondaryButtonClass =
    "rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Manual Profile Editor
          </h2>
          <p className="text-xs text-neutral-400">
            Changes are saved as recruiter corrections in temporary session
            memory. Original AI extractions remain preserved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasRecruiterEdits && hasAiAnalysis ? (
            confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetEdits();
                    setConfirmReset(false);
                  }}
                  className="rounded bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirm Reset to AI
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className={secondaryButtonClass}
              >
                Reset Manual Edits
              </button>
            )
          ) : null}

          <button
            type="button"
            onClick={onCancel}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded bg-white px-4 py-1.5 text-xs font-medium text-black hover:bg-neutral-200"
          >
            Save Corrections
          </button>
        </div>
      </div>

      {/* Personal Information */}
      <section className={sectionClass}>
        <h3 className="mb-3 text-sm font-semibold text-white">
          Personal Information
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["fullName", "Full Name"],
              ["email", "Email"],
              ["phone", "Phone"],
              ["location", "Location"],
              ["linkedinUrl", "LinkedIn URL"],
              ["githubUrl", "GitHub URL"],
              ["portfolioUrl", "Portfolio URL"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className={`block ${labelClass}`}>
              {label}
              <input
                type="text"
                value={draft.personalInfo[key] ?? ""}
                onChange={(e) => updatePersonal(key, e.target.value)}
                className={inputClass}
              />
            </label>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className={sectionClass}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Education</h3>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                education: [
                  ...prev.education,
                  {
                    degree: null,
                    institution: null,
                    fieldOfStudy: null,
                    durationOrGraduationYear: null,
                    gradeOrCgpa: null,
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Education
          </button>
        </div>

        <div className="space-y-3">
          {draft.education.map((edu, index) => (
            <div key={index} className={subBoxClass}>
              <div className="mb-2 flex justify-between">
                <span className="text-xs font-medium text-neutral-400">
                  Entry #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      education: prev.education.filter((_, i) => i !== index),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs text-red-400 hover:underline"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className={labelClass}>
                  Degree
                  <input
                    type="text"
                    value={edu.degree ?? ""}
                    onChange={(e) =>
                      updateEducation(index, "degree", e.target.value)
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Institution
                  <input
                    type="text"
                    value={edu.institution ?? ""}
                    onChange={(e) =>
                      updateEducation(index, "institution", e.target.value)
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Field of Study
                  <input
                    type="text"
                    value={edu.fieldOfStudy ?? ""}
                    onChange={(e) =>
                      updateEducation(index, "fieldOfStudy", e.target.value)
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Year / Duration
                  <input
                    type="text"
                    value={edu.durationOrGraduationYear ?? ""}
                    onChange={(e) =>
                      updateEducation(
                        index,
                        "durationOrGraduationYear",
                        e.target.value
                      )
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Grade / CGPA
                  <input
                    type="text"
                    value={edu.gradeOrCgpa ?? ""}
                    onChange={(e) =>
                      updateEducation(index, "gradeOrCgpa", e.target.value)
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Work Experience */}
      <section className={sectionClass}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Work Experience</h3>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                workExperience: [
                  ...prev.workExperience,
                  {
                    company: null,
                    jobTitle: null,
                    duration: null,
                    startDate: null,
                    endDate: null,
                    responsibilities: [],
                    achievements: [],
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Role
          </button>
        </div>

        <div className="space-y-3">
          {draft.workExperience.map((work, index) => (
            <div key={index} className={subBoxClass}>
              <div className="mb-2 flex justify-between">
                <span className="text-xs font-medium text-neutral-400">
                  Role #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      workExperience: prev.workExperience.filter(
                        (_, i) => i !== index
                      ),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs text-red-400 hover:underline"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className={labelClass}>
                  Job Title
                  <input
                    type="text"
                    value={work.jobTitle ?? ""}
                    onChange={(e) =>
                      updateWork(index, {
                        jobTitle: e.target.value.trim() || null,
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Company
                  <input
                    type="text"
                    value={work.company ?? ""}
                    onChange={(e) =>
                      updateWork(index, {
                        company: e.target.value.trim() || null,
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Duration
                  <input
                    type="text"
                    value={work.duration ?? ""}
                    onChange={(e) =>
                      updateWork(index, {
                        duration: e.target.value.trim() || null,
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className={labelClass}>
                    Start Date
                    <input
                      type="text"
                      value={work.startDate ?? ""}
                      onChange={(e) =>
                        updateWork(index, {
                          startDate: e.target.value.trim() || null,
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>
                    End Date
                    <input
                      type="text"
                      value={work.endDate ?? ""}
                      onChange={(e) =>
                        updateWork(index, {
                          endDate: e.target.value.trim() || null,
                        })
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
                <label className={`${labelClass} sm:col-span-2`}>
                  Responsibilities (one per line)
                  <textarea
                    rows={3}
                    value={work.responsibilities.join("\n")}
                    onChange={(e) =>
                      updateWork(index, {
                        responsibilities: splitLines(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Achievements (one per line)
                  <textarea
                    rows={2}
                    value={work.achievements.join("\n")}
                    onChange={(e) =>
                      updateWork(index, {
                        achievements: splitLines(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Technical Skills */}
      <section className={sectionClass}>
        <h3 className="mb-1 text-sm font-semibold text-white">
          Technical Skills
        </h3>
        <p className="mb-3 text-xs text-neutral-400">
          Enter comma-separated values for each category.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["programmingLanguages", "Programming Languages"],
              ["frameworks", "Frameworks"],
              ["libraries", "Libraries"],
              ["databases", "Databases"],
              ["developerTools", "Developer Tools"],
              ["platformsAndTechnologies", "Platforms & Technologies"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className={labelClass}>
              {label}
              <input
                type="text"
                value={draft.technicalSkills[key].join(", ")}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    technicalSkills: {
                      ...prev.technicalSkills,
                      [key]: splitLinesOrComma(e.target.value),
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className={sectionClass}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Projects</h3>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                projects: [
                  ...prev.projects,
                  {
                    name: null,
                    description: null,
                    technologies: [],
                    responsibilities: [],
                    achievements: [],
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Project
          </button>
        </div>

        <div className="space-y-3">
          {draft.projects.map((proj, index) => (
            <div key={index} className={subBoxClass}>
              <div className="mb-2 flex justify-between">
                <span className="text-xs font-medium text-neutral-400">
                  Project #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      projects: prev.projects.filter((_, i) => i !== index),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs text-red-400 hover:underline"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <label className={labelClass}>
                  Project Name
                  <input
                    type="text"
                    value={proj.name ?? ""}
                    onChange={(e) =>
                      updateProject(index, {
                        name: e.target.value.trim() || null,
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Description
                  <textarea
                    rows={2}
                    value={proj.description ?? ""}
                    onChange={(e) =>
                      updateProject(index, {
                        description: e.target.value.trim() || null,
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Technologies (comma-separated)
                  <input
                    type="text"
                    value={proj.technologies.join(", ")}
                    onChange={(e) =>
                      updateProject(index, {
                        technologies: splitLinesOrComma(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Achievements */}
      <section className={sectionClass}>
        <h3 className="mb-1 text-sm font-semibold text-white">Achievements</h3>
        <p className="mb-3 text-xs text-neutral-400">
          Enter one item per line.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["certifications", "Certifications"],
              ["awards", "Awards"],
              ["publications", "Publications"],
              ["recognitions", "Recognitions"],
              ["other", "Other"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className={labelClass}>
              {label}
              <textarea
                rows={2}
                value={draft.achievements[key].join("\n")}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    achievements: {
                      ...prev.achievements,
                      [key]: splitLines(e.target.value),
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
          ))}
        </div>
      </section>

      {/* Experience Summary */}
      <section className={sectionClass}>
        <h3 className="mb-3 text-sm font-semibold text-white">
          Experience Summary
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Level Classification
            <select
              value={draft.experienceSummary.levelClassification}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  experienceSummary: {
                    ...prev.experienceSummary,
                    levelClassification: e.target.value as
                      | "FRESHER"
                      | "EXPERIENCED"
                      | "UNCLEAR",
                  },
                }))
              }
              className={inputClass}
            >
              <option value="UNCLEAR">UNCLEAR</option>
              <option value="FRESHER">FRESHER</option>
              <option value="EXPERIENCED">EXPERIENCED</option>
            </select>
          </label>
          <label className={labelClass}>
            Estimated Years (numeric)
            <input
              type="number"
              min={0}
              max={80}
              step="0.5"
              value={draft.experienceSummary.totalYearsEstimate ?? ""}
              onChange={(e) => {
                const raw = e.target.value.trim();
                const parsed = raw === "" ? null : Number(raw);
                setDraft((prev) => ({
                  ...prev,
                  experienceSummary: {
                    ...prev.experienceSummary,
                    totalYearsEstimate:
                      parsed !== null && Number.isFinite(parsed) && parsed >= 0
                        ? parsed
                        : null,
                  },
                }));
              }}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Total Professional Experience
            <input
              type="text"
              value={draft.experienceSummary.totalProfessionalExperience ?? ""}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  experienceSummary: {
                    ...prev.experienceSummary,
                    totalProfessionalExperience: e.target.value.trim() || null,
                  },
                }))
              }
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Relevant Experience
            <input
              type="text"
              value={draft.experienceSummary.relevantExperience ?? ""}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  experienceSummary: {
                    ...prev.experienceSummary,
                    relevantExperience: e.target.value.trim() || null,
                  },
                }))
              }
              className={inputClass}
            />
          </label>
        </div>
      </section>
    </form>
  );
}
