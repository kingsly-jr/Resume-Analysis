"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Printer,
  RotateCw,
} from "lucide-react";
import { CircularBars } from "@/components/ui/CircularBars";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { requestInterviewReport } from "@/services/client/interview-client";
import type { InterviewConfig } from "@/types/interview";

interface PerformanceReportViewProps {
  candidateId: string;
  config: InterviewConfig;
}

export function PerformanceReportView({
  candidateId,
  config,
}: PerformanceReportViewProps) {
  const { getInterviewSession, saveInterviewReport } = useInterviewSession();
  const session = getInterviewSession(candidateId);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const hasAnsweredTurn = session.messages.some(
    (m) => m.speaker === "CANDIDATE"
  );

  useEffect(() => {
    if (session.report || !session.interviewToken || !hasAnsweredTurn) {
      return;
    }

    let active = true;
    const token = session.interviewToken;
    const transcript = session.messages.map((m) => ({
      speaker: m.speaker,
      text: m.text,
    }));

    const fetchReport = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      const response = await requestInterviewReport({
        interviewToken: token,
        messages: transcript,
      });

      if (!active) {
        return;
      }

      setIsLoading(false);

      if (!response.ok) {
        setErrorMessage(response.error.message);
        return;
      }

      saveInterviewReport(candidateId, response.report);
    };

    const frame = window.requestAnimationFrame(() => {
      void fetchReport();
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [
    candidateId,
    hasAnsweredTurn,
    retryNonce,
    saveInterviewReport,
    session.interviewToken,
    session.messages,
    session.report,
  ]);

  if ((!session.interviewToken || !hasAnsweredTurn) && !session.report) {
    return (
      <section className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
        <h1 className="text-lg font-semibold text-white">
          No Completed Answers Found
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          Submit at least one interview answer in Step 4 before generating your
          performance report.
        </p>
        <div className="mt-4">
          <MagneticLiquidButton
            href={`/ai-interview-process/${candidateId}/interview`}
            variant="primary"
          >
            Go to Step 4: AI Interview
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
          label="Evaluating your technical responses and generating your detailed report..."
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
          onClick={() => setRetryNonce((prev) => prev + 1)}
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
            Step 5: Performance Report • {config.role} • {report.difficulty} •{" "}
            {report.durationMinutes} min ({Math.ceil(report.elapsedSeconds / 60)}{" "}
            min elapsed)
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

      <section
        aria-label="Technical evaluation scores"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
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
          <h2 className="text-sm font-semibold text-white">
            Strong Technical Areas
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-neutral-300">
            {report.strongAreas.map((strength, idx) => (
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
          <h2 className="text-sm font-semibold text-white">
            Weak Areas &amp; Topics Requiring Improvement
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-neutral-300">
            {[...report.weakAreas, ...report.topicsRequiringImprovement].map(
              (area, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400"
                  />
                  <span>{area}</span>
                </li>
              )
            )}
          </ul>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">
          Question-by-Question Feedback
        </h2>
        <div className="space-y-4">
          {report.questionFeedback.map((entry, idx) => (
            <article
              key={idx}
              className="space-y-2.5 rounded-lg border border-neutral-800 bg-black p-4"
            >
              <p className="text-sm font-semibold text-white">
                Q{idx + 1}: {entry.question}
              </p>
              <p className="rounded border border-neutral-800/80 bg-neutral-950 px-3 py-2 text-xs text-neutral-300">
                <strong className="text-neutral-200">Your Answer:</strong>{" "}
                {entry.candidateAnswer}
              </p>
              <p className="text-xs leading-relaxed text-neutral-300">
                <strong className="text-white">Technical Evaluation:</strong>{" "}
                {entry.technicalEvaluation}
              </p>
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <p className="text-neutral-300">
                  <strong className="text-white">What went well:</strong>{" "}
                  {entry.whatDidWell}
                </p>
                <p className="text-neutral-300">
                  <strong className="text-white">
                    Missing / Incorrect:
                  </strong>{" "}
                  {entry.whatWasMissingOrIncorrect}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-neutral-300">
                <strong className="text-white">
                  Suggested Improved Answer:
                </strong>{" "}
                {entry.suggestedImprovedAnswer}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-5 md:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpen className="h-4 w-4 text-neutral-400" aria-hidden="true" />
            Recommended Learning Concepts &amp; Resources
          </h2>
          <ul className="space-y-1.5 text-sm text-neutral-300">
            {report.learningResources.map((resource, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400"
                />
                <span>{resource}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-neutral-800 bg-neutral-950 p-5">
          <span className="text-xs uppercase tracking-wider text-neutral-400">
            Suggested Next Difficulty
          </span>
          <span className="mt-1 text-xl font-semibold text-white">
            {report.suggestedNextDifficulty}
          </span>
          <p className="mt-1 text-xs text-neutral-400">
            Based on your responses and accuracy across questions.
          </p>
        </div>
      </section>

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
