import "server-only";

import { GoogleGenAI } from "@google/genai";
import { DEFAULT_GEMINI_MODEL } from "@/lib/config/ai";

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

export function createGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  return new GoogleGenAI({ apiKey });
}
