export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_SIZE_LABEL = "10 MB";
export const ALLOWED_PDF_EXTENSION = ".pdf";
export const ALLOWED_PDF_MIME = "application/pdf";

/**
 * Centralized Gemini model identifier for Phase 2 resume analysis.
 * Update here to switch models across the application without modifying services.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
export const GEMINI_REQUEST_TIMEOUT_MS = 60_000;
