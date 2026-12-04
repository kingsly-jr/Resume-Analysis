"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const TALENTLENS_FAQ_ITEMS: FaqItem[] = [
  {
    id: "storage-lifecycle",
    question: "How long are uploaded resumes and candidate profiles stored?",
    answer:
      "Zenyne TalentLens runs strictly in temporary browser memory (React state). No database, IndexedDB, localStorage, sessionStorage, or persistent server storage is used—refreshing or closing the browser tab clears all candidate profiles and PDFs immediately.",
  },
  {
    id: "gemini-processing",
    question: "What happens to my PDF when I click Analyze?",
    answer:
      "Selected PDFs stay in your browser's memory until you request analysis. When you analyze a resume, the file is sent through a stateless Next.js Route Handler (/api/resumes/analyze) to Google Gemini using a server-only API key, with Cache-Control: no-store and zero disk writes or resume logging.",
  },
  {
    id: "supported-formats",
    question: "What file formats and sizes are supported?",
    answer:
      "Only valid PDF documents (.pdf) up to 10 MB are accepted. Every file is verified on both client and server for non-empty content, .pdf extension, %PDF- magic header bytes, and a valid %%EOF trailer.",
  },
  {
    id: "edit-and-reanalyze",
    question: "Can I edit extracted details or reanalyze without losing changes?",
    answer:
      "Yes. Each candidate profile keeps the original AI extraction separate from your manual recruiter corrections, with clear source indicators. Reanalyzing a resume updates only the AI extraction and never overwrites your manual edits.",
  },
  {
    id: "missing-or-scanned",
    question: "How does Zenyne TalentLens handle missing details or scanned PDFs?",
    answer:
      "The AI extraction treats PDF content as untrusted data and does not fabricate missing facts—missing fields remain empty and ambiguous dates are flagged. If a PDF is image-only or unreadable, diagnostics surface an explicit readability warning.",
  },
  {
    id: "multiple-resumes",
    question: "Can I upload and manage multiple resumes in one session?",
    answer:
      "Yes. You can drop, paste, or select multiple PDFs at once, or use the + (Add more) button on the candidate dashboard to add additional resumes anytime. Duplicate files with matching SHA-256 content hashes are automatically prevented within the active session.",
  },
];

interface FaqSectionProps {
  items?: FaqItem[];
}

export function FaqSection({ items = TALENTLENS_FAQ_ITEMS }: FaqSectionProps) {
  const baseId = useId();
  const prefersReducedMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const lastIndex = items.length - 1;
    let nextIndex: number | null = null;

    if (event.key === "ArrowDown") {
      nextIndex = index === lastIndex ? 0 : index + 1;
    } else if (event.key === "ArrowUp") {
      nextIndex = index === 0 ? lastIndex : index - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = lastIndex;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section
      id="faq"
      aria-labelledby={`${baseId}-heading`}
      className="mx-auto w-full max-w-3xl scroll-mt-28 pt-4 pb-6 sm:scroll-mt-24"
    >
      <div className="text-center">
        <h2
          id={`${baseId}-heading`}
          className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
        >
          Frequently asked questions
        </h2>
        <p className="mt-1.5 text-sm text-neutral-400">
          Everything you need to know about Zenyne TalentLens and temporary
          resume analysis.
        </p>
      </div>

      <div className="mt-6 divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950">
        {items.map((item, index) => {
          const isOpen = openId === item.id;
          const buttonId = `${baseId}-btn-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;

          return (
            <div key={item.id} className="px-4 sm:px-5">
              <h3>
                <button
                  ref={(el) => {
                    buttonRefs.current[index] = el;
                  }}
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium text-white hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                >
                  <span>{item.question}</span>
                  <motion.span
                    aria-hidden="true"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { rotate: isOpen ? 45 : 0 }
                    }
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="shrink-0 text-neutral-400"
                  >
                    <Plus className="h-4 w-4" />
                  </motion.span>
                </button>
              </h3>

              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { height: 0, opacity: 0 }
                    }
                    animate={{ height: "auto", opacity: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.2, ease: "easeInOut" }
                    }
                    className="overflow-hidden"
                  >
                    <p className="pb-4 pr-2 text-sm leading-relaxed text-neutral-300 sm:pr-8">
                      {item.answer}
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
