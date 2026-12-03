"use client";

import { useState } from "react";
import { AlertCircle, Eye } from "lucide-react";
import {
  mergeCandidateProfile,
  type FieldSource,
  type SectionSource,
} from "@/lib/candidate/merge-profile";
import { formatFileSize } from "@/lib/validation/pdf";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import type { CandidateSessionRecord } from "@/types/candidate";

interface CandidateProfileViewProps {
  candidate: CandidateSessionRecord;
  onOpenPreview: () => void;
}

function sanitizeHttpUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function SourceTag({
  source,
}: {
  source: FieldSource | SectionSource;
}) {
  if (source === "RECRUITER") {
    return (
      <span className="text-[11px] font-medium text-amber-700">
        Recruiter Edited
      </span>
    );
  }
  if (source === "AI") {
    return (
      <span className="text-[11px] font-medium text-slate-500">
        AI Extracted
      </span>
    );
  }
  return null;
}

export function CandidateProfileView({
  candidate,
  onOpenPreview,
}: CandidateProfileViewProps) {
  const [showOriginalAi, setShowOriginalAi] = useState(false);

  const merged = mergeCandidateProfile(candidate);
  const { profile, personalInfoSources, sectionSources, hasRecruiterEdits } =
    merged;

  const personalRows: {
    key: keyof typeof profile.personalInfo;
    label: string;
    isUrl?: boolean;
  }[] = [
    { key: "fullName", label: "Full Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "location", label: "Location" },
    { key: "linkedinUrl", label: "LinkedIn", isUrl: true },
    { key: "githubUrl", label: "GitHub", isUrl: true },
    { key: "portfolioUrl", label: "Portfolio / Website", isUrl: true },
  ];

  const skillCategories = [
    {
      label: "Programming Languages",
      items: profile.technicalSkills.programmingLanguages,
    },
    { label: "Frameworks", items: profile.technicalSkills.frameworks },
    { label: "Libraries", items: profile.technicalSkills.libraries },
    { label: "Databases", items: profile.technicalSkills.databases },
    { label: "Developer Tools", items: profile.technicalSkills.developerTools },
    {
      label: "Platforms & Technologies",
      items: profile.technicalSkills.platformsAndTechnologies,
    },
  ];

  const achievementCategories = [
    { label: "Certifications", items: profile.achievements.certifications },
    { label: "Awards", items: profile.achievements.awards },
    { label: "Publications", items: profile.achievements.publications },
    { label: "Recognitions", items: profile.achievements.recognitions },
    { label: "Other", items: profile.achievements.other },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Personal Information */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            1. Personal Information
          </h2>
          <SourceTag source={sectionSources.personalInfo} />
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {personalRows.map((row) => {
            const value = profile.personalInfo[row.key];
            const source = personalInfoSources[row.key];
            const safeUrl = row.isUrl ? sanitizeHttpUrl(value) : null;
            const aiValue = candidate.aiAnalysis?.personalInfo[row.key] ?? null;

            return (
              <div key={row.key} className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <dt className="text-xs font-medium text-slate-500">
                    {row.label}
                  </dt>
                  <SourceTag source={source} />
                </div>
                <dd className="break-words text-sm text-slate-900">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-900 underline hover:text-slate-700"
                    >
                      {value}
                    </a>
                  ) : value ? (
                    value
                  ) : (
                    <span className="text-slate-400">Not provided</span>
                  )}
                </dd>
                {showOriginalAi &&
                source === "RECRUITER" &&
                candidate.aiAnalysis ? (
                  <p className="text-[11px] text-slate-500">
                    Original AI: {aiValue ?? "Not provided"}
                  </p>
                ) : null}
              </div>
            );
          })}
        </dl>
      </section>

      {/* 2. Education */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            2. Education
          </h2>
          <SourceTag source={sectionSources.education} />
        </div>

        {profile.education.length === 0 ? (
          <p className="text-sm text-slate-500">
            No educational qualifications extracted or added.
          </p>
        ) : (
          <div className="space-y-3">
            {profile.education.map((edu, index) => (
              <div
                key={`${edu.institution ?? "edu"}-${index}`}
                className="rounded border border-slate-200 bg-slate-50 p-3.5"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {edu.degree ?? "Degree not specified"}
                  {edu.fieldOfStudy ? ` — ${edu.fieldOfStudy}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-slate-700">
                  {edu.institution ?? "Institution not specified"}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-slate-500">
                  {edu.durationOrGraduationYear ? (
                    <span>Year / Duration: {edu.durationOrGraduationYear}</span>
                  ) : null}
                  {edu.gradeOrCgpa ? (
                    <span>Grade / CGPA: {edu.gradeOrCgpa}</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Work Experience */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            3. Work Experience
          </h2>
          <SourceTag source={sectionSources.workExperience} />
        </div>

        {profile.workExperience.length === 0 ? (
          <p className="text-sm text-slate-500">
            No work experience extracted or added.
          </p>
        ) : (
          <div className="space-y-4">
            {profile.workExperience.map((work, index) => (
              <div
                key={`${work.company ?? "work"}-${index}`}
                className="rounded border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {work.jobTitle ?? "Role not specified"}
                    {work.company ? ` at ${work.company}` : ""}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {work.duration ??
                      ([work.startDate, work.endDate]
                        .filter(Boolean)
                        .join(" – ") ||
                        "Dates not specified")}
                  </span>
                </div>

                {work.responsibilities.length > 0 ? (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-700">
                      Responsibilities
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                      {work.responsibilities.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {work.achievements.length > 0 ? (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-700">
                      Achievements
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                      {work.achievements.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Technical Skills */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            4. Technical Skills
          </h2>
          <SourceTag source={sectionSources.technicalSkills} />
        </div>

        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {skillCategories.map((cat) => (
            <div key={cat.label}>
              <dt className="text-xs font-medium text-slate-500">
                {cat.label}
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">
                {cat.items.length > 0 ? (
                  cat.items.join(", ")
                ) : (
                  <span className="text-slate-400">None listed</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 5. Projects */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">5. Projects</h2>
          <SourceTag source={sectionSources.projects} />
        </div>

        {profile.projects.length === 0 ? (
          <p className="text-sm text-slate-500">
            No projects extracted or added.
          </p>
        ) : (
          <div className="space-y-3">
            {profile.projects.map((proj, index) => (
              <div
                key={`${proj.name ?? "proj"}-${index}`}
                className="rounded border border-slate-200 bg-slate-50 p-3.5"
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {proj.name ?? "Untitled Project"}
                </h3>
                {proj.description ? (
                  <p className="mt-1 text-xs text-slate-700">
                    {proj.description}
                  </p>
                ) : null}
                {proj.technologies.length > 0 ? (
                  <p className="mt-1.5 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">
                      Technologies:
                    </span>{" "}
                    {proj.technologies.join(", ")}
                  </p>
                ) : null}
                {proj.responsibilities.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                    {proj.responsibilities.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                {proj.achievements.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                    {proj.achievements.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Achievements */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            6. Achievements
          </h2>
          <SourceTag source={sectionSources.achievements} />
        </div>

        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {achievementCategories.map((cat) => (
            <div key={cat.label}>
              <dt className="text-xs font-medium text-slate-500">
                {cat.label}
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">
                {cat.items.length > 0 ? (
                  <ul className="list-disc space-y-0.5 pl-4 text-xs text-slate-800">
                    {cat.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-400">None listed</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 7. Experience Summary */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            7. Experience Summary
          </h2>
          <SourceTag source={sectionSources.experienceSummary} />
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Classification
            </dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {profile.experienceSummary.levelClassification}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Total Professional Experience
            </dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {profile.experienceSummary.totalProfessionalExperience ?? (
                <span className="text-slate-400">Not determined</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Estimated Years
            </dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {profile.experienceSummary.totalYearsEstimate !== null ? (
                `${profile.experienceSummary.totalYearsEstimate} yr(s)`
              ) : (
                <span className="text-slate-400">Not determined</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Relevant Experience
            </dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {profile.experienceSummary.relevantExperience ?? (
                <span className="text-slate-400">Not determined</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* 8. Resume Details */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            8. Resume Details
          </h2>
          <button
            type="button"
            onClick={onOpenPreview}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Preview / Download PDF
          </button>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-slate-500">File Name</dt>
            <dd className="mt-0.5 break-all text-sm text-slate-900">
              {candidate.resumeMeta.fileName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">File Size</dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              {formatFileSize(candidate.resumeMeta.fileSize)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Session Storage
            </dt>
            <dd className="mt-0.5 text-sm text-slate-900">
              In-memory File ({candidate.resumeMeta.mimeType})
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              SHA-256 Digest
            </dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-700">
              {candidate.resumeMeta.sha256.slice(0, 16)}...
            </dd>
          </div>
        </dl>
      </section>

      {/* 9. AI Analysis Information */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              9. AI Analysis Information
            </h2>
            <StatusBadge status={candidate.analysisStatus} />
          </div>

          {hasRecruiterEdits && candidate.aiAnalysis ? (
            <button
              type="button"
              onClick={() => setShowOriginalAi((prev) => !prev)}
              className="text-xs font-medium text-slate-700 underline hover:text-slate-950"
            >
              {showOriginalAi
                ? "Hide Original AI Values"
                : "Compare with Original AI Extraction"}
            </button>
          ) : null}
        </div>

        {candidate.analysisStatus === "FAILED" && candidate.analysisError ? (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              <strong>{candidate.analysisError.code}:</strong>{" "}
              {candidate.analysisError.message}
            </span>
          </div>
        ) : null}

        {candidate.aiAnalysisMeta ? (
          <div className="space-y-3 text-xs text-slate-700">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="font-medium text-slate-500">Model</dt>
                <dd className="mt-0.5 text-slate-900">
                  {candidate.aiAnalysisMeta.model}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Analyzed At</dt>
                <dd className="mt-0.5 text-slate-900">
                  {new Date(
                    candidate.aiAnalysisMeta.analyzedAt
                  ).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Confidence</dt>
                <dd className="mt-0.5 text-slate-900">
                  {candidate.aiAnalysisMeta.confidence}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">
                  Recruiter Corrections
                </dt>
                <dd className="mt-0.5 text-slate-900">
                  {hasRecruiterEdits
                    ? `${candidate.correctedFields.length} section/field(s) modified`
                    : "None"}
                </dd>
              </div>
            </dl>

            {candidate.aiAnalysisMeta.warnings.length > 0 ? (
              <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
                <p className="font-medium">Extraction Warnings</p>
                <ul className="mt-1 list-disc pl-4">
                  {candidate.aiAnalysisMeta.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {candidate.aiAnalysisMeta.missingFields.length > 0 ? (
              <p>
                <span className="font-medium text-slate-800">
                  Missing in Resume:
                </span>{" "}
                {candidate.aiAnalysisMeta.missingFields.join(", ")}
              </p>
            ) : null}

            {candidate.aiAnalysisMeta.ambiguousFields.length > 0 ? (
              <p>
                <span className="font-medium text-slate-800">
                  Ambiguous Details:
                </span>{" "}
                {candidate.aiAnalysisMeta.ambiguousFields.join(", ")}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No AI extraction has completed for this candidate yet.
          </p>
        )}
      </section>
    </div>
  );
}
