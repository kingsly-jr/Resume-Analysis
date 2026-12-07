import "server-only";

import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GEMINI_TTS_MODEL,
  GEMINI_FALLBACK_MODELS,
  GEMINI_TTS_FALLBACK_MODELS,
} from "@/lib/config/ai";

const PLACEHOLDER_API_KEY = "your_gemini_api_key_here";

export class GeminiConfigError extends Error {
  constructor(message = "Gemini API key is not configured on the server.") {
    super(message);
    this.name = "GeminiConfigError";
  }
}

export function getGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!apiKey || apiKey === PLACEHOLDER_API_KEY) {
    throw new GeminiConfigError();
  }
  return apiKey;
}

export function getConfiguredGeminiModel(): string {
  const override = process.env.GEMINI_MODEL?.trim();
  return override && override.length > 0 ? override : DEFAULT_GEMINI_MODEL;
}

/**
 * Returns a deduplicated ordered list of Gemini models to try,
 * starting with any explicit GEMINI_MODEL override followed by verified fallbacks.
 */
export function getCandidateGeminiModels(): string[] {
  const preferred = getConfiguredGeminiModel();
  return Array.from(new Set([preferred, ...GEMINI_FALLBACK_MODELS]));
}

export function getConfiguredGeminiTtsModel(): string {
  const override = process.env.GEMINI_TTS_MODEL?.trim();
  return override && override.length > 0 ? override : DEFAULT_GEMINI_TTS_MODEL;
}

export function getCandidateGeminiTtsModels(): string[] {
  const preferred = getConfiguredGeminiTtsModel();
  return Array.from(new Set([preferred, ...GEMINI_TTS_FALLBACK_MODELS]));
}

export function createGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  return new GoogleGenAI({ apiKey });
}

/**
 * Gemini TTS (`speechConfig` / `prebuiltVoiceConfig`) requires the `v1beta` endpoint.
 */
export function createGeminiTtsClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta" },
  });
}
