"use client";

import { useParams } from "next/navigation";
import {
  InterviewSessionMissingNotice,
  InterviewStepStepper,
} from "@/components/interview/InterviewStepStepper";
import { PerformanceReportView } from "@/components/interview/PerformanceReportView";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { mergeCandidateProfile } from "@/lib/candidate/merge-profile";

export default function InterviewPerformanceReportPage() {
  const params = useParams<{ id: string }>();
  const candidateId = typeof params?.id === "string" ? params.id : "";
  const { getCandidateById } = useCandidateSession();
  const { getInterviewSession } = useInterviewSession();

  const candidate = getCandidateById(candidateId);
  if (!candidate) {
    return <InterviewSessionMissingNotice />;
  }

  const merged = mergeCandidateProfile(candidate);
  const displayName =
    merged.profile.personalInfo.fullName ?? candidate.resumeMeta.fileName;
  const session = getInterviewSession(candidate.id);

  if (!session.config) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 py-4 sm:py-6">
        <InterviewStepStepper currentStep={5} candidateName={displayName} />
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">
            No Interview Session Configured
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Configure and complete an interview before viewing your performance
            report.
          </p>
          <div className="mt-4">
            <MagneticLiquidButton
              href={`/ai-interview-process/${candidate.id}/configure`}
              variant="primary"
              size="sm"
            >
              Go to Step 3: Interview Config
            </MagneticLiquidButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 py-4 sm:py-6">
      <InterviewStepStepper currentStep={5} candidateName={displayName} />
      <PerformanceReportView
        candidateId={candidate.id}
        profile={merged.profile}
        config={session.config}
      />
    </div>
  );
}
