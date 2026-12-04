import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { HeaderSlideTabs } from "@/components/navigation/HeaderSlideTabs";
import { CandidateSessionProvider } from "@/context/CandidateSessionContext";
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
          <div className="flex min-h-screen flex-col overflow-x-clip">
            <header className="sticky top-0 z-40 border-b border-neutral-800 bg-black/90 backdrop-blur-md">
              <div className="flex w-full flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
                <Link
                  href="/"
                  className="w-fit shrink-0 text-base font-semibold tracking-tight text-white hover:text-neutral-300"
                >
                  Zenyne TalentLens
                </Link>
                <div className="flex w-full justify-start lg:w-auto lg:justify-end">
                  <HeaderSlideTabs />
                </div>
              </div>
            </header>

            <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </main>

            <footer className="mt-auto border-t border-neutral-800 bg-black">
              <div className="flex w-full flex-col items-start gap-1.5 px-4 py-3.5 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                <p>© 2026 Zenutils. All rights reserved.</p>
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
            </footer>
          </div>
        </CandidateSessionProvider>
      </body>
    </html>
  );
}
