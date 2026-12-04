import { FileCheck2, ShieldCheck, SlidersHorizontal, Zap } from "lucide-react";

const PLATFORM_ADVANTAGES = [
  {
    title: "Complete Session Privacy",
    description:
      "No sign-ups, databases, or saved history. Your resumes and profiles exist only for your active session and clear immediately when you refresh or close the tab.",
    icon: ShieldCheck,
  },
  {
    title: "Accurate, Honest Extraction",
    description:
      "Extracts skills, projects, education, achievements, and work experience into clean sections while flagging missing details or unreadable scans instead of inventing facts.",
    icon: FileCheck2,
  },
  {
    title: "Full Control Over Every Edit",
    description:
      "Refine any extracted detail manually while keeping original AI results intact—reanalyzing a resume never overwrites your updates.",
    icon: SlidersHorizontal,
  },
  {
    title: "Resume Coaching & Interview Readiness",
    description:
      "Move effortlessly from PDF validation and resume diagnostics to the 5-step AI Interview Process, multi-resume filtering, and inline PDF previews in one workspace.",
    icon: Zap,
  },
] as const;

export function WhyUsSection() {
  return (
    <section
      id="why-us"
      aria-labelledby="why-us-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-24 space-y-6 pt-4"
    >
      <div className="space-y-2 text-center">
        <h2
          id="why-us-heading"
          className="text-xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          Why Us
        </h2>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Everything you need to analyze resumes, spot profile gaps, and
          prepare for interviews—fast, accurate, and private by design.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PLATFORM_ADVANTAGES.map((advantage) => {
          const Icon = advantage.icon;
          return (
            <article
              key={advantage.title}
              className="rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6"
            >
              <div className="space-y-3">
                <Icon
                  className="h-5 w-5 text-neutral-300"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-white">
                  {advantage.title}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {advantage.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
