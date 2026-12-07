"use client";

import { useParams, useRouter } from "next/navigation";
import { InterviewConfigForm } from "@/components/interview/InterviewConfigForm";
import {
  InterviewSessionMissingNotice,
  InterviewStepStepper,
} from "@/components/interview/InterviewStepStepper";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { mergeCandidateProfile } from "@/lib/candidate/merge-profile";
import type { InterviewConfig } from "@/types/interview";

export default function InterviewConfigurePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const candidateId = typeof params?.id === "string" ? params.id : "";
  const { getCandidateById } = useCandidateSession();
  const { getInterviewSession, saveInterviewConfig } = useInterviewSession();

  const candidate = getCandidateById(candidateId);
  if (!candidate) {
    return <InterviewSessionMissingNotice />;
  }

  const merged = mergeCandidateProfile(candidate);
  const displayName =
    merged.profile.personalInfo.fullName ?? candidate.resumeMeta.fileName;
  const session = getInterviewSession(candidate.id);

  if (candidate.analysisStatus !== "COMPLETED" || !candidate.aiAnalysis) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 py-4 sm:py-6">
        <InterviewStepStepper currentStep={3} candidateName={displayName} />
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">
            Resume Analysis Required First
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Complete Step 2 resume analysis before configuring your AI
            interview.
          </p>
          <div className="mt-4">
            <MagneticLiquidButton
              href={`/ai-interview-process/${candidate.id}/analysis`}
              variant="primary"
              size="sm"
            >
              Return to Step 2: Analysis
            </MagneticLiquidButton>
          </div>
        </div>
      </div>
    );
  }

  if (session.status === "ACTIVE") {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 py-4 sm:py-6">
        <InterviewStepStepper currentStep={3} candidateName={displayName} />
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">
            Interview Currently In Progress
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-400">
            Configuration is locked while your active session is running (
            {session.config?.role} • {session.config?.difficulty} •{" "}
            {session.config?.durationMinutes} min).
          </p>
          <div className="mt-5">
            <MagneticLiquidButton
              href={`/ai-interview-process/${candidate.id}/interview`}
              variant="primary"
            >
              Resume Active Interview
            </MagneticLiquidButton>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = (config: InterviewConfig) => {
    saveInterviewConfig(candidate.id, config);
    router.push(`/ai-interview-process/${candidate.id}/interview`);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-4 sm:py-6">
      <InterviewStepStepper currentStep={3} candidateName={displayName} />
      <InterviewConfigForm
        profile={merged.profile}
        initialConfig={session.config}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
