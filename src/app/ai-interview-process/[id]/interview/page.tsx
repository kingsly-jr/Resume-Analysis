"use client";

import { useParams, useRouter } from "next/navigation";
import {
  InterviewSessionMissingNotice,
  InterviewStepStepper,
} from "@/components/interview/InterviewStepStepper";
import { VoiceInterviewStage } from "@/components/interview/VoiceInterviewStage";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useCandidateSession } from "@/context/CandidateSessionContext";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { mergeCandidateProfile } from "@/lib/candidate/merge-profile";

export default function LiveVoiceInterviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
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
        <InterviewStepStepper currentStep={4} candidateName={displayName} />
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">
            Configure Interview Settings First
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Select your target role, focus technologies, difficulty, and
            duration in Step 3 before starting the interview.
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
    <div className="mx-auto w-full max-w-6xl space-y-6 py-4 sm:py-6">
      <InterviewStepStepper currentStep={4} candidateName={displayName} />
      <VoiceInterviewStage
        candidateId={candidate.id}
        profile={merged.profile}
        config={session.config}
        onViewReport={() =>
          router.push(`/ai-interview-process/${candidate.id}/report`)
        }
        onExitDiscard={() => router.push("/ai-interview-process")}
      />
    </div>
  );
}
