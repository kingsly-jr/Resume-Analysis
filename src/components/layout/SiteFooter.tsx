import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { GitHubIcon, InstagramIcon } from "@/components/ui/SocialIcons";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Resume Coach", href: "/resume-coach" },
  { label: "AI Interview Process", href: "/ai-interview-process" },
  { label: "Why Us", href: "/#why-us" },
  { label: "FAQ", href: "/#faq" },
] as const;

const COMPANY_LINKS = [
  { label: "About", href: "/about" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms", href: "/terms" },
  { label: "Contact", href: "/contact" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-neutral-800 bg-black">
      <div className="mx-auto w-full px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="space-y-4 md:col-span-6 lg:col-span-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight text-white hover:text-neutral-300"
            >
              <BrandLogo className="h-8 w-8 shrink-0" />
              <span>Zenyne TalentLens</span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
              AI resume analysis and interview readiness in one workspace. Fast,
              transparent, and kept strictly in temporary browser memory for
              your active session.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://www.instagram.com/zenynelabs/?hl=en"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Zenyne Labs on Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-300 transition-colors hover:border-neutral-600 hover:bg-neutral-900 hover:text-white"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href="https://github.com/zenynelabs"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Zenyne Labs on GitHub"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-neutral-300 transition-colors hover:border-neutral-600 hover:bg-neutral-900 hover:text-white"
              >
                <GitHubIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 md:col-span-6 lg:col-span-6 sm:justify-items-start md:justify-items-end">
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-white">
                Quick Links
              </h2>
              <ul className="space-y-2 text-sm text-neutral-400">
                {QUICK_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition-colors hover:text-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-white">
                Company
              </h2>
              <ul className="space-y-2 text-sm text-neutral-400">
                {COMPANY_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition-colors hover:text-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start gap-2 border-t border-neutral-800 pt-6 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Zenyne TalentLens. All rights reserved.</p>
          <p>
            A{" "}
            <a
              href="https://zenyne.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-white underline underline-offset-2 hover:text-neutral-300"
            >
              Zenyne Labs
            </a>{" "}
            product
          </p>
        </div>
      </div>
    </footer>
  );
}
