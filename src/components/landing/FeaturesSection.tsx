import Link from "next/link";
import { ArrowRight, FileCheck2, MessagesSquare } from "lucide-react";

const SITE_FEATURES = [
  {
    number: "01",
    title: "Resume Coach",
    description:
      "Validate PDF resumes, extract structured skills, experience, projects, and education with Google Gemini, inspect diagnostics, and refine details safely in browser memory.",
    ctaLabel: "Open Resume Coach",
    href: "/resume-coach",
    icon: FileCheck2,
  },
  {
    number: "02",
    title: "AI Interview Process",
    description:
      "Follow a 5-step interview workflow—from PDF resume upload and structured extraction to role configuration, tailored follow-up questions, and performance roadmaps.",
    ctaLabel: "Explore AI Interview",
    href: "/ai-interview-process",
    icon: MessagesSquare,
  },
] as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-24 space-y-6 pt-4"
    >
      <div className="space-y-2 text-center">
        <h2
          id="features-heading"
          className="text-xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          Features
        </h2>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-neutral-400 sm:text-base">
          Two focused capabilities designed to turn raw resume PDFs into
          clear candidate profiles and structured interview preparation.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {SITE_FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article
              key={feature.number}
              className="flex flex-col justify-between gap-5 rounded-xl border border-neutral-800 bg-neutral-950 p-5 sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-neutral-400">
                    FEATURE {feature.number}
                  </span>
                  <Icon
                    className="h-4 w-4 text-neutral-300"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-lg font-semibold text-white">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {feature.description}
                </p>
              </div>

              <div>
                <Link
                  href={feature.href}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white underline-offset-4 hover:text-neutral-300 hover:underline"
                >
                  {feature.ctaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
