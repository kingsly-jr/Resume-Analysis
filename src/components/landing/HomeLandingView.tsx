import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { ResumeCoachSection } from "@/components/landing/ResumeCoachSection";
import { AiInterviewProcessSection } from "@/components/landing/AiInterviewProcessSection";
import { FaqSection } from "@/components/landing/FaqSection";

export function HomeLandingView() {
  return (
    <div className="space-y-14">
      <section className="mx-auto max-w-4xl space-y-5 pt-4 text-center sm:pt-8">
        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-5xl">
          Turn Your Resume Into Your Next Interview Advantage.
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
          Upload your resume and let AI transform your skills, projects, and
          experience into personalized mock interviews. Practice technical
          questions, receive instant feedback, and build the confidence to ace
          your next interview.
        </p>

        <p className="text-xs font-medium tracking-wide text-neutral-400 sm:text-sm">
          AI Resume Analysis{" "}
          <span className="px-1.5 text-neutral-600" aria-hidden="true">
            ·
          </span>{" "}
          Personalized Interviews{" "}
          <span className="px-1.5 text-neutral-600" aria-hidden="true">
            ·
          </span>{" "}
          Instant Feedback
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/resume-coach"
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            Resume Coach
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            href="/ai-interview-process"
            className="inline-flex items-center rounded-full border border-neutral-700 bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-neutral-500 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            AI Interview
          </Link>
        </div>

        <p className="text-xs text-neutral-400">
          Practice smarter. Improve faster. Interview with confidence.
        </p>
      </section>

      <div className="space-y-14 border-t border-neutral-900 pt-10">
        <FeaturesSection />
        <ResumeCoachSection showCta />
        <AiInterviewProcessSection showCta />
        <FaqSection />
      </div>
    </div>
  );
}
