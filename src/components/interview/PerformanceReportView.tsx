"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Printer, RotateCw } from "lucide-react";
import { CircularBars } from "@/components/ui/CircularBars";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { requestInterviewReport } from "@/services/client/interview-client";
import type { ExtractedCandidateData } from "@/types/candidate";
import type { InterviewConfig } from "@/types/interview";

interface PerformanceReportViewProps {
  candidateId: string;
  profile: ExtractedCandidateData;
  config: InterviewConfig;
}

export function PerformanceReportView({
  candidateId,
  profile,
  config,
}: PerformanceReportViewProps) {
  const { getInterviewSession, saveInterviewReport } = useInterviewSession();
  const session = getInterviewSession(candidateId);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  const loadReport = useCallback(async () => {
    if (session.messages.length === 0) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const response = await requestInterviewReport({
      candidateProfile: profile,
      config,
      messages: session.messages.map((m) => ({
        speaker: m.speaker,
        text: m.text,
      })),
      elapsedSeconds: session.elapsedSeconds,
    });

    setIsLoading(false);

    if (!response.ok) {
      setErrorMessage(response.error.message);
      fetchedRef.current = false;
      return;
    }

    saveInterviewReport(candidateId, response.report);
  }, [
    candidateId,
    config,
    profile,
    saveInterviewReport,
    session.elapsedSeconds,
    session.messages,
  ]);

  useEffect(() => {
    if (
      session.report ||
      session.messages.length === 0 ||
      fetchedRef.current
    ) {
      return;
    }

    fetchedRef.current = true;
    const frame = window.requestAnimationFrame(() => {
      void loadReport();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loadReport, session.messages.length, session.report]);

  if (session.messages.length === 0 && !session.report) {
    return (
      <section className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
        <h1 className="text-lg font-semibold text-white">
          No Completed Interview Found
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          Complete at least one voice interview turn before viewing your
          performance report.
        </p>
        <div className="mt-4">
          <MagneticLiquidButton
            href={`/ai-interview-process/${candidateId}/interview`}
            variant="primary"
          >
            Go to AI Interview
          </MagneticLiquidButton>
        </div>
      </section>
    );
  }

  if (isLoading || (!session.report && !errorMessage)) {
    return (
      <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-neutral-800 bg-neutral-950 p-8">
        <CircularBars
          size="md"
          label="Evaluating your responses and building your performance report..."
        />
      </div>
    );
  }

  if (errorMessage && !session.report) {
    return (
      <div className="space-y-4 rounded-xl border border-red-900 bg-red-950/60 p-6">
        <div className="flex items-start gap-2.5 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{errorMessage}</p>
        </div>
        <MagneticLiquidButton
          type="button"
          variant="primary"
          size="sm"
          onClick={() => {
            fetchedRef.current = true;
            void loadReport();
          }}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry Report Generation
        </MagneticLiquidButton>
      </div>
    );
  }

  const report = session.report;
  if (!report) {
    return null;
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-6 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            Step 5: Performance Report • {config.role} ({config.difficulty})
          </p>
          <h1 className="text-2xl font-semibold text-white sm:text-3xl">
            {report.readinessVerdict}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-neutral-300">
            {report.executiveSummary}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-neutral-700 bg-black px-6 py-4 text-center">
          <span className="text-xs uppercase tracking-wider text-neutral-400">
            Overall Score
          </span>
          <span className="mt-1 text-4xl font-semibold tabular-nums text-white">
            {report.overallScore}
          </span>
          <span className="text-xs text-neutral-400">/ 100</span>
        </div>
      </section>

      <section aria-label="Category scores" className="grid gap-4 md:grid-cols-2">
        {report.categoryScores.map((item) => (
          <div
            key={item.category}
            className="space-y-2.5 rounded-xl border border-neutral-800 bg-neutral-950 p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">
                {item.category}
              </h2>
              <span className="text-sm font-semibold tabular-nums text-white">
                {item.score}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
                className="h-full rounded-full bg-white"
              />
            </div>
            <p className="text-xs leading-relaxed text-neutral-400">
              {item.summary}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
          <h2 className="text-sm font-semibold text-white">Key Strengths</h2>
          <ul className="mt-3 space-y-2 text-sm text-neutral-300">
            {report.strengths.map((strength, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-white"
                  aria-hidden="true"
                />
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-5">
          <h2 className="text-sm font-semibold text-white">Areas to Improve</h2>
          <ul className="mt-3 space-y-2 text-sm text-neutral-300">
            {report.areasToImprove.map((area, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400"
                />
                <span>{area}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {report.questionFeedback.length > 0 ? (
        <section className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">
            Question-by-Question Feedback
          </h2>
          <div className="space-y-3">
            {report.questionFeedback.map((entry, idx) => (
              <article
                key={idx}
                className="space-y-1.5 rounded-lg border border-neutral-800 bg-black p-4"
              >
                <p className="text-sm font-medium text-white">
                  Q{idx + 1}: {entry.question}
                </p>
                <p className="text-xs leading-relaxed text-neutral-300">
                  {entry.assessment}
                </p>
                <p className="text-xs text-neutral-400">
                  <strong className="text-neutral-200">Tip:</strong>{" "}
                  {entry.improvementTip}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">
          Personalized Improvement Roadmap
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {report.improvementRoadmap.map((step, idx) => (
            <div
              key={idx}
              className="space-y-1.5 rounded-lg border border-neutral-800 bg-black p-4"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                {step.phase}
              </span>
              <h3 className="text-sm font-semibold text-white">{step.focus}</h3>
              <p className="text-xs leading-relaxed text-neutral-400">
                {step.action}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-neutral-950 px-4 py-2 text-xs font-medium text-white hover:border-neutral-500 hover:bg-neutral-900"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save Report
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <MagneticLiquidButton
            href={`/ai-interview-process/${candidateId}/configure`}
            variant="secondary"
            size="sm"
          >
            Retake Interview
          </MagneticLiquidButton>
          <MagneticLiquidButton
            href="/ai-interview-process"
            variant="primary"
            size="sm"
          >
            Upload New Resume
          </MagneticLiquidButton>
        </div>
      </div>
    </div>
  );
}
