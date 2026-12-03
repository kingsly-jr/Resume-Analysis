import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CandidateSessionProvider } from "@/context/CandidateSessionContext";
import { SessionPrivacyNotice } from "@/components/layout/SessionPrivacyNotice";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resume Analysis & Candidate Management",
  description:
    "Stateless Next.js application for validating PDF resumes, extracting structured candidate data with Google Gemini, and managing temporary session profiles.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <CandidateSessionProvider>
          <div className="min-h-screen flex flex-col">
            <header className="border-b border-slate-200 bg-white">
              <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
                <Link
                  href="/"
                  className="text-base font-semibold tracking-tight text-slate-900 hover:text-slate-700"
                >
                  Resume Analysis
                </Link>
                <span className="text-xs font-medium text-slate-500">
                  In-Memory Session Mode
                </span>
              </div>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
              <SessionPrivacyNotice />
              <div className="mt-6">{children}</div>
            </main>
          </div>
        </CandidateSessionProvider>
      </body>
    </html>
  );
}
