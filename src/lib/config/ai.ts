export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_SIZE_LABEL = "10 MB";
export const ALLOWED_PDF_EXTENSION = ".pdf";
export const ALLOWED_PDF_MIME = "application/pdf";

/**
 * Centralized Gemini model configuration for resume analysis.
 * Primary model prioritizes fast, reliable multimodal PDF + JSON schema support,
 * with ordered fallbacks when a model experiences transient 503 demand spikes.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.8-flash",
] as const;

export const GEMINI_ATTEMPT_TIMEOUT_MS = 35_000;
export const GEMINI_REQUEST_TIMEOUT_MS = 75_000;
