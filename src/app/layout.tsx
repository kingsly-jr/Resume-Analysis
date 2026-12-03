import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CandidateSessionProvider } from "@/context/CandidateSessionContext";
import { SessionPrivacyNotice } from "@/components/layout/SessionPrivacyNotice";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zenyne TalentLens — AI Resume Analysis & Candidate Management",
  description:
    "Stateless Next.js application for validating PDF resumes, extracting structured candidate data with Google Gemini, and managing temporary session profiles.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <CandidateSessionProvider>
          <div className="flex min-h-screen flex-col">
            <header className="border-b border-slate-200 bg-white">
              <div className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                <Link
                  href="/"
                  className="text-base font-semibold tracking-tight text-slate-900 hover:text-slate-700"
                >
                  Zenyne TalentLens
                </Link>
                <span className="text-xs font-medium text-slate-500">
                  In-Memory Session Mode
                </span>
              </div>
            </header>

            <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
              <SessionPrivacyNotice />
              <div className="mt-6">{children}</div>
            </main>

            <footer className="mt-auto border-t border-slate-200 bg-white">
              <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-xs text-slate-500 sm:px-6 lg:px-8">
                <p>© 2026 Zenutils. All rights reserved.</p>
                <p>
                  A{" "}
                  <a
                    href="https://zenyne.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-slate-800 underline underline-offset-2 hover:text-slate-950"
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
