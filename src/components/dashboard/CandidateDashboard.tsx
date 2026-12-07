"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  FileText,
  Plus,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import { mergeCandidateProfile } from "@/lib/candidate/merge-profile";
import { filterSessionCandidates } from "@/lib/candidate/session-helpers";
import { formatFileSize } from "@/lib/validation/pdf";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { CircularBars } from "@/components/ui/CircularBars";
import type { AnalysisStatus, CandidateSessionRecord } from "@/types/candidate";

interface CandidateDashboardProps {
  candidates: CandidateSessionRecord[];
  isUploaderOpen: boolean;
  mode?: "recruiter" | "interview";
  onAddMore: () => void;
  onAnalyze: (candidateId: string, file: File) => void;
  onRemove: (candidateId: string) => void;
  onClearSession: () => void;
}

export function CandidateDashboard({
  candidates,
  isUploaderOpen,
  mode = "recruiter",
  onAddMore,
  onAnalyze,
  onRemove,
  onClearSession,
}: CandidateDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AnalysisStatus | "ALL">(
    "ALL"
  );
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const mergedById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof mergeCandidateProfile>>();
    for (const candidate of candidates) {
      map.set(candidate.id, mergeCandidateProfile(candidate));
    }
    return map;
  }, [candidates]);

  const filteredCandidates = useMemo(
    () => filterSessionCandidates(candidates, searchQuery, statusFilter),
    [candidates, searchQuery, statusFilter]
  );

  const hasFilters = searchQuery.trim().length > 0 || statusFilter !== "ALL";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
  };

  return (
    <section
      aria-labelledby="candidate-dashboard-heading"
      className="rounded-lg border border-neutral-800 bg-neutral-950 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div>
          <h2
            id="candidate-dashboard-heading"
            className="text-base font-semibold text-white"
          >
            Temporary Candidate Dashboard ({candidates.length})
          </h2>
          <p className="text-xs text-neutral-400">
            Session-only records stored in browser memory. Refreshing clears all
            candidates.
          </p>
        </div>

        {candidates.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {!isUploaderOpen ? (
              <div className="group relative inline-flex">
                <button
                  type="button"
                  onClick={onAddMore}
                  title="Add more"
                  aria-label="Add more"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span
                  role="tooltip"
                  className="pointer-events-none absolute -top-8 left-0 whitespace-nowrap rounded bg-white px-2 py-1 text-[11px] font-medium text-black opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:left-1/2 sm:-translate-x-1/2"
                >
                  Add more
                </span>
              </div>
            ) : null}

            {confirmClearAll ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-neutral-300">
                  Clear all {candidates.length} candidate(s)?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearSession();
                    setConfirmClearAll(false);
                    setConfirmRemoveId(null);
                  }}
                  className="rounded border border-red-800 bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
              >
                Clear Session
              </button>
            )}
          </div>
        ) : null}
      </div>

      {candidates.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative w-full sm:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, phone, skills, company, or file..."
              aria-label="Search candidates"
              className="w-full rounded-md border border-neutral-800 bg-black py-2 pl-9 pr-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none sm:py-1.5"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as AnalysisStatus | "ALL")
            }
            aria-label="Filter by analysis status"
            className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white focus:border-white focus:outline-none sm:w-44 sm:py-1.5"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>

          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-neutral-300 underline hover:text-white"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      ) : null}

      {candidates.length === 0 ? (
        <p className="py-10 text-center text-sm text-neutral-400">
          No candidates in the current session. Upload or drag and drop a resume
          PDF above to begin.
        </p>
      ) : filteredCandidates.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-neutral-300">
            No candidates match your current search or filter criteria.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 text-xs font-medium text-white underline hover:text-neutral-300"
          >
            Clear search & filters
          </button>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-neutral-800">
          {filteredCandidates.map((candidate) => {
            const merged =
              mergedById.get(candidate.id) ?? mergeCandidateProfile(candidate);
            const { profile, hasRecruiterEdits } = merged;
            const isProcessing = candidate.analysisStatus === "PROCESSING";

            const displayName =
              profile.personalInfo.fullName ?? candidate.resumeMeta.fileName;

            const allSkills = [
              ...profile.technicalSkills.programmingLanguages,
              ...profile.technicalSkills.frameworks,
              ...profile.technicalSkills.libraries,
              ...profile.technicalSkills.databases,
              ...profile.technicalSkills.developerTools,
              ...profile.technicalSkills.platformsAndTechnologies,
            ];
            const primarySkills = allSkills.slice(0, 5);
            const extraSkillsCount = Math.max(0, allSkills.length - 5);

            const topEducation = profile.education[0];
            const educationSummary = topEducation
              ? [topEducation.degree, topEducation.institution]
                  .filter(Boolean)
                  .join(" • ")
              : null;

            const experienceText =
              profile.experienceSummary.totalProfessionalExperience ??
              (profile.experienceSummary.levelClassification !== "UNCLEAR"
                ? profile.experienceSummary.levelClassification
                : null);

            const timestampLabel = candidate.aiAnalysisMeta?.analyzedAt
              ? `Analyzed ${new Date(
                  candidate.aiAnalysisMeta.analyzedAt
                ).toLocaleTimeString()}`
              : `Added ${new Date(candidate.createdAt).toLocaleTimeString()}`;

            return (
              <article key={candidate.id} className="py-4 first:pt-2 last:pb-1">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/candidates/${candidate.id}`}
                        className="text-sm font-semibold text-white hover:underline"
                      >
                        {displayName}
                      </Link>
                      <StatusBadge status={candidate.analysisStatus} />
                      {hasRecruiterEdits ? (
                        <span className="text-xs font-medium text-amber-400">
                          • Recruiter Edited
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-300">
                      {profile.personalInfo.email ? (
                        <span>{profile.personalInfo.email}</span>
                      ) : null}
                      {profile.personalInfo.phone ? (
                        <span>{profile.personalInfo.phone}</span>
                      ) : null}
                      {educationSummary ? (
                        <span>Edu: {educationSummary}</span>
                      ) : null}
                      {experienceText ? (
                        <span>Exp: {experienceText}</span>
                      ) : null}
                    </div>

                    {primarySkills.length > 0 ? (
                      <p className="text-xs text-neutral-300">
                        <span className="font-medium text-white">
                          Skills:
                        </span>{" "}
                        {primarySkills.join(", ")}
                        {extraSkillsCount > 0
                          ? ` (+${extraSkillsCount} more)`
                          : ""}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        {candidate.resumeMeta.fileName} (
                        {formatFileSize(candidate.resumeMeta.fileSize)})
                      </span>
                      <span>In-memory PDF ready</span>
                      <span>{timestampLabel}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Link
                      href={
                        mode === "interview"
                          ? `/ai-interview-process/${candidate.id}/analysis`
                          : `/candidates/${candidate.id}`
                      }
                      className="rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 sm:py-1"
                    >
                      {mode === "interview"
                        ? "Continue Interview Flow"
                        : "View Profile"}
                    </Link>

                    {candidate.analysisStatus === "PENDING" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onAnalyze(candidate.id, candidate.resumeFile)
                        }
                        className="rounded bg-white px-2.5 py-1.5 text-xs font-medium text-black hover:bg-neutral-200 sm:py-1"
                      >
                        Analyze
                      </button>
                    ) : null}

                    {candidate.analysisStatus === "FAILED" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onAnalyze(candidate.id, candidate.resumeFile)
                        }
                        className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1.5 text-xs font-medium text-black hover:bg-neutral-200 sm:py-1"
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        Retry
                      </button>
                    ) : null}

                    {candidate.analysisStatus === "COMPLETED" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onAnalyze(candidate.id, candidate.resumeFile)
                        }
                        className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 sm:py-1"
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        Reanalyze
                      </button>
                    ) : null}

                    {confirmRemoveId === candidate.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onRemove(candidate.id);
                            setConfirmRemoveId(null);
                          }}
                          className="rounded bg-red-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-red-700 sm:py-1"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 sm:py-1"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => setConfirmRemoveId(candidate.id)}
                        aria-label={`Remove ${displayName}`}
                        className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50 sm:py-1"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {isProcessing ? (
                  <div className="mt-3 flex items-center rounded-md border border-neutral-800 bg-black px-3.5 py-3">
                    <CircularBars
                      size="sm"
                      label="Analyzing resume with Google Gemini..."
                    />
                  </div>
                ) : null}

                {candidate.analysisStatus === "FAILED" &&
                candidate.analysisError ? (
                  <div
                    role="alert"
                    className="mt-2.5 flex items-start gap-2 rounded border border-red-900 bg-red-950/60 px-3 py-2 text-xs text-red-200"
                  >
                    <AlertCircle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{candidate.analysisError.message}</span>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
