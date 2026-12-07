import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { HeaderSlideTabs } from "@/components/navigation/HeaderSlideTabs";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { CandidateSessionProvider } from "@/context/CandidateSessionContext";
import { InterviewSessionProvider } from "@/context/InterviewSessionContext";
import "./globals.css";

const SITE_TITLE = "Zenyne TalentLens — AI Resume Analysis Platform";
const SITE_DESCRIPTION =
  "Evaluate candidates faster with AI-powered insight. Upload PDF resumes to extract structured profiles, skills, experience, and education in seconds.";
const OG_IMAGE_ALT =
  "Zenyne TalentLens — Resume Analysis Platform. Evaluating candidates with AI-powered insight.";

function resolveMetadataBase(): URL {
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return new URL(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    return new URL(`https://${process.env.VERCEL_URL}`);
  }
  return new URL("https://talentlens-coral.vercel.app");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Zenyne TalentLens",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/og-image.jpg",
        width: 1024,
        height: 571,
        alt: OG_IMAGE_ALT,
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        width: 1024,
        height: 571,
        alt: OG_IMAGE_ALT,
      },
    ],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-white">
        <CandidateSessionProvider>
          <InterviewSessionProvider>
            <div className="flex min-h-screen flex-col overflow-x-clip">
            <header className="sticky top-0 z-40 border-b border-neutral-800 bg-black/90 backdrop-blur-md">
              <div className="relative flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
                <Link
                  href="/"
                  className="inline-flex shrink-0 items-center gap-2.5 text-base font-semibold tracking-tight text-white hover:text-neutral-300"
                >
                  <BrandLogo className="h-7 w-7 shrink-0" />
                  <span>Zenyne TalentLens</span>
                </Link>
                <HeaderSlideTabs />
              </div>
            </header>

            <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </main>

            <SiteFooter />
            </div>
          </InterviewSessionProvider>
        </CandidateSessionProvider>
      </body>
    </html>
  );
}
