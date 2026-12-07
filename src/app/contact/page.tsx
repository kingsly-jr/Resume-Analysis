import type { Metadata } from "next";
import { Globe } from "lucide-react";
import { GitHubIcon, InstagramIcon } from "@/components/ui/SocialIcons";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";

export const metadata: Metadata = {
  title: "Contact — Zenyne TalentLens",
  description:
    "Connect with Zenyne Labs regarding Zenyne TalentLens feedback, bug reports, or product inquiries.",
};

const CONTACT_CHANNELS = [
  {
    title: "Zenyne Labs Official Website",
    description:
      "Explore other Zenyne Labs tools, product updates, and official company channels.",
    href: "https://zenyne.com/",
    label: "zenyne.com",
    icon: Globe,
  },
  {
    title: "GitHub — Zenyne Labs",
    description:
      "Follow engineering updates, open-source work, and technical releases from Zenyne Labs.",
    href: "https://github.com/zenynelabs",
    label: "github.com/zenynelabs",
    icon: GitHubIcon,
  },
  {
    title: "Instagram — @zenynelabs",
    description:
      "Stay up to date with product announcements, previews, and releases.",
    href: "https://www.instagram.com/zenynelabs/?hl=en",
    label: "@zenynelabs",
    icon: InstagramIcon,
  },
] as const;

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-4 sm:py-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Contact Zenyne Labs
        </h1>
        <p className="text-sm leading-relaxed text-neutral-300 sm:text-base">
          Have questions, bug reports, or feedback about Zenyne TalentLens?
          Reach out through our official channels below. For your privacy, never
          send personal candidate resumes or API keys in public issue threads.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {CONTACT_CHANNELS.map((channel) => {
          const Icon = channel.icon;
          return (
            <a
              key={channel.title}
              href={channel.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5 transition-colors hover:border-neutral-600 hover:bg-neutral-900"
            >
              <div className="space-y-2.5">
                <Icon
                  className="h-5 w-5 text-neutral-300"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-white">
                  {channel.title}
                </h2>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {channel.description}
                </p>
              </div>
              <span className="text-xs font-medium text-white underline underline-offset-4">
                {channel.label}
              </span>
            </a>
          );
        })}
      </div>

      <div>
        <MagneticLiquidButton href="/" variant="secondary">
          Back to Home
        </MagneticLiquidButton>
      </div>
    </div>
  );
}
