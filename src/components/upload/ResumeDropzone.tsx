"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AlertCircle, Check, FileText, Upload, X } from "lucide-react";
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
  onAnalyzeCandidate: (validated: PdfFileValidationSuccess) => StageResult;
  onQueueCandidate: (validated: PdfFileValidationSuccess) => StageResult;
  isSubmitting?: boolean;
}

export function ResumeDropzone({
  onAnalyzeCandidate,
  onQueueCandidate,
  isSubmitting = false,
}: ResumeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [selectedFile, setSelectedFile] =
    useState<PdfFileValidationSuccess | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsValidating(true);

    try {
      const result = await validatePdfFile(file);
      if (!result.ok) {
        setSelectedFile(null);
        setErrorMessage(result.message);
        return;
      }
      setSelectedFile(result);
    } finally {
      setIsValidating(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    void handleFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleClearSelection = () => {
    setSelectedFile(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleAction = (mode: "analyze" | "queue") => {
    if (!selectedFile) {
      return;
    }
    setErrorMessage(null);
    const result =
      mode === "analyze"
        ? onAnalyzeCandidate(selectedFile)
        : onQueueCandidate(selectedFile);

    if (!result.ok) {
      setErrorMessage(
        result.errorMessage ?? "Unable to add resume to current session."
      );
      return;
    }

    setSuccessMessage(
      mode === "analyze"
        ? `Started AI analysis for "${selectedFile.fileName}".`
        : `Queued "${selectedFile.fileName}" in temporary session.`
    );
    setSelectedFile(null);
  };

  const busy = isValidating || isSubmitting;

  return (
    <section
      aria-labelledby="resume-upload-heading"
      className="rounded-lg border border-slate-200 bg-white p-5"
    >
      <div className="mb-4">
        <h1
          id="resume-upload-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Upload Candidate Resume
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select or drag and drop a PDF resume (max {MAX_PDF_SIZE_LABEL}). Files
          are validated locally and sent to Google Gemini only when you request
          analysis.
        </p>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-md border-2 border-dashed p-6 text-center transition-colors ${
          isDragging
            ? "border-slate-900 bg-slate-100"
            : "border-slate-300 bg-slate-50 hover:border-slate-400"
        }`}
      >
        <input
          ref={inputRef}
          id="resume-pdf-input"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleInputChange}
          disabled={busy}
          className="sr-only"
        />

        <div className="mx-auto flex max-w-md flex-col items-center">
          <Upload className="h-6 w-6 text-slate-500" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-slate-800">
            {isValidating
              ? "Validating PDF..."
              : "Drag and drop a PDF file here, or choose from your device"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            PDF only (.pdf) • Up to {MAX_PDF_SIZE_LABEL}
          </p>
          <label
            htmlFor="resume-pdf-input"
            className={`mt-4 inline-flex cursor-pointer items-center rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 ${
              busy ? "pointer-events-none opacity-50" : ""
            }`}
          >
            Choose PDF File
          </label>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {selectedFile ? (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileText
                className="h-5 w-5 shrink-0 text-slate-600"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {selectedFile.fileName}
                </p>
                <p className="text-xs text-slate-500">
                  {formatFileSize(selectedFile.fileSize)} • Valid PDF
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleClearSelection}
                disabled={busy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
              <button
                type="button"
                onClick={() => handleAction("queue")}
                disabled={busy}
                className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                Queue Only
              </button>
              <button
                type="button"
                onClick={() => handleAction("analyze")}
                disabled={busy}
                className="inline-flex items-center rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isSubmitting ? "Analyzing..." : "Analyze Resume"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
