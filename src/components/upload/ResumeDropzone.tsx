"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, ArrowUp, FileText, X } from "lucide-react";
import { MAX_PDF_SIZE_LABEL } from "@/lib/config/ai";
import {
  formatFileSize,
  validatePdfFile,
  type PdfFileValidationSuccess,
} from "@/lib/validation/pdf";

interface StageResult {
  ok: boolean;
  errorMessage?: string;
}

interface ResumeDropzoneProps {
  onAnalyzeCandidates: (items: PdfFileValidationSuccess[]) => StageResult;
  onQueueCandidates: (items: PdfFileValidationSuccess[]) => StageResult;
  onClose?: () => void;
  isSubmitting?: boolean;
}

export function ResumeDropzone({
  onAnalyzeCandidates,
  onQueueCandidates,
  onClose,
  isSubmitting = false,
}: ResumeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isDragging, setIsDragging] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<PdfFileValidationSuccess[]>(
    []
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const processIncomingFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsValidating(true);

    try {
      const nextValid: PdfFileValidationSuccess[] = [];
      const errors: string[] = [];
      const existingHashes = new Set(stagedFiles.map((f) => f.sha256));

      for (const file of incoming) {
        const result = await validatePdfFile(file);
        if (!result.ok) {
          errors.push(`${file.name}: ${result.message}`);
          continue;
        }
        if (existingHashes.has(result.sha256)) {
          errors.push(`${file.name}: Already staged in upload list.`);
          continue;
        }
        existingHashes.add(result.sha256);
        nextValid.push(result);
      }

      if (nextValid.length > 0) {
        setStagedFiles((prev) => [...prev, ...nextValid]);
        setStatusMessage(
          nextValid.length === 1
            ? `Selected "${nextValid[0].fileName}" (${formatFileSize(nextValid[0].fileSize)}).`
            : `Selected ${nextValid.length} valid PDF files.`
        );
      }

      if (errors.length > 0) {
        setErrorMessage(errors.join(" "));
      }
    } finally {
      setIsValidating(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void processIncomingFiles(event.target.files);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (event.dataTransfer.files?.length) {
      void processIncomingFiles(event.dataTransfer.files);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }
    const files = event.clipboardData?.files;
    if (files && files.length > 0) {
      event.preventDefault();
      void processIncomingFiles(files);
    }
  };

  const handleRemoveStaged = (sha256: string) => {
    setStagedFiles((prev) => prev.filter((item) => item.sha256 !== sha256));
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLLIElement>,
    sha256: string
  ) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      handleRemoveStaged(sha256);
    }
  };

  const handleSubmit = (
    mode: "analyze" | "queue",
    subset?: PdfFileValidationSuccess[]
  ) => {
    const targets = subset ?? stagedFiles;
    if (targets.length === 0) {
      return;
    }

    setErrorMessage(null);
    const result =
      mode === "analyze"
        ? onAnalyzeCandidates(targets)
        : onQueueCandidates(targets);

    if (!result.ok) {
      setErrorMessage(
        result.errorMessage ?? "Unable to add resume(s) to current session."
      );
      return;
    }

    const submittedHashes = new Set(targets.map((t) => t.sha256));
    setStagedFiles((prev) =>
      prev.filter((item) => !submittedHashes.has(item.sha256))
    );
    setStatusMessage(null);
  };

  const busy = isValidating || isSubmitting;

  return (
    <section
      aria-label="Resume PDF upload"
      onPaste={handlePaste}
      className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      {onClose ? (
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload section"
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      ) : null}

      <input
        ref={inputRef}
        id="resume-pdf-input"
        type="file"
        accept=".pdf,application/pdf"
        multiple
        tabIndex={-1}
        onChange={handleInputChange}
        disabled={busy}
        className="sr-only"
      />

      {/* Centered Arc FileDropzone matching Image 1 */}
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
          isDragging
            ? "border-slate-900 bg-slate-100"
            : "border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-100/70"
        }`}
      >
        {/* 3-card fanned document stack from Image 1 */}
        <motion.div
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : { y: isDragging ? -4 : 0, scale: isDragging ? 1.04 : 1 }
          }
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          className="relative mb-4 flex h-12 w-20 items-center justify-center"
        >
          <span className="absolute h-10 w-8 -translate-x-3.5 translate-y-0.5 -rotate-12 rounded-md border border-slate-200 bg-slate-100" />
          <span className="absolute h-10 w-8 translate-x-3.5 translate-y-0.5 rotate-12 rounded-md border border-slate-200 bg-slate-100" />
          <span className="relative z-10 flex h-11 w-9 flex-col items-center justify-center gap-1 rounded-md border border-slate-300 bg-white shadow-xs">
            <span className="h-0.5 w-4 rounded-full bg-slate-300" />
            <ArrowUp className="h-3.5 w-3.5 text-slate-700" />
          </span>
        </motion.div>

        <p className="text-sm font-semibold text-slate-900">
          {isValidating ? "Validating PDF files..." : "Add candidate resumes"}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Drop, paste, or choose files from your device
        </p>
        <p className="mt-1 text-xs text-slate-400">
          PDF resumes up to {MAX_PDF_SIZE_LABEL}.
        </p>
      </button>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div role="status" aria-live="polite" className="sr-only">
        {statusMessage ?? ""}
      </div>

      {stagedFiles.length > 0 ? (
        <div className="mt-4 space-y-3">
          <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-slate-50">
            <AnimatePresence initial={false}>
              {stagedFiles.map((item) => (
                <motion.li
                  key={item.sha256}
                  tabIndex={0}
                  onKeyDown={(e) => handleRowKeyDown(e, item.sha256)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText
                      className="h-4 w-4 shrink-0 text-slate-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.fileName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatFileSize(item.fileSize)} • Ready for analysis
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRemoveStaged(item.sha256)}
                      disabled={busy}
                      aria-label={`Remove ${item.fileName}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                    {stagedFiles.length === 1 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSubmit("queue", [item])}
                          disabled={busy}
                          className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                        >
                          Queue Only
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmit("analyze", [item])}
                          disabled={busy}
                          className="rounded bg-slate-900 px-3.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          Analyze Resume
                        </button>
                      </>
                    ) : null}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {stagedFiles.length > 1 ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSubmit("queue")}
                disabled={busy}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                Queue All ({stagedFiles.length})
              </button>
              <button
                type="button"
                onClick={() => handleSubmit("analyze")}
                disabled={busy}
                className="rounded-md bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Analyze All ({stagedFiles.length})
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
