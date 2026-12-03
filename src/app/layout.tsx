import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CandidateSessionProvider } from "@/context/CandidateSessionContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zenyne TalentLens — AI Resume Analysis & Candidate Management",
  description:
    "Stateless Next.js application for validating PDF resumes, extracting structured candidate data with Google Gemini, and managing temporary session profiles.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-white">
        <CandidateSessionProvider>
          <div className="flex min-h-screen flex-col overflow-x-clip">
            <header className="border-b border-neutral-800 bg-black">
              <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-6 lg:px-8">
                <Link
                  href="/"
                  className="text-base font-semibold tracking-tight text-white hover:text-neutral-300"
                >
                  Zenyne TalentLens
                </Link>
                <span className="text-xs font-medium text-neutral-400">
                  In-Memory Session Mode
                </span>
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
