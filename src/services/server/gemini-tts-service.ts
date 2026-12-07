import "server-only";

import {
  GEMINI_TTS_ATTEMPT_TIMEOUT_MS,
  GEMINI_TTS_TOTAL_BUDGET_MS,
} from "@/lib/config/ai";
import {
  createGeminiTtsClient,
  getCandidateGeminiTtsModels,
} from "@/services/server/gemini-client";
import {
  computeBoundedAttemptTimeoutMs,
  mapGeminiProviderError,
  shouldFallbackToNextModel,
  waitBrieflyBeforeFallback,
  type GeminiFailureResult,
  type GeminiGenerateContentClient,
} from "@/services/server/gemini-errors";
import type { GeminiFemaleVoice } from "@/types/interview";

export type InterviewTtsServerResult =
  | {
      ok: true;
      audioBytes: Uint8Array;
      contentType: "audio/wav";
      model: string;
      voiceName: GeminiFemaleVoice;
    }
  | GeminiFailureResult;

function parseSampleRateFromMime(mimeType?: string): number {
  if (!mimeType) return 24_000;
  const match = /rate=(\d+)/i.exec(mimeType);
  if (!match?.[1]) return 24_000;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96_000
    ? parsed
    : 24_000;
}

/**
 * Prepends a 44-byte RIFF/WAVE header onto mono 16-bit little-endian PCM bytes
 * returned by Gemini TTS so browsers can play it reliably via HTMLAudioElement.
 */
export function wrapPcm16AsWav(
  pcmBytes: Uint8Array,
  sampleRate = 24_000
): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  // "RIFF" chunk descriptor
  view.setUint32(0, 0x52494646, false);
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false);

  // "fmt " sub-chunk
  view.setUint32(12, 0x666d7420, false);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // "data" sub-chunk
  view.setUint32(36, 0x64617461, false);
  view.setUint32(40, dataSize, true);

  const wavBytes = new Uint8Array(44 + dataSize);
  wavBytes.set(new Uint8Array(header), 0);
  wavBytes.set(pcmBytes, 44);
  return wavBytes;
}

export async function synthesizeInterviewSpeechWithClient(
  params: {
    text: string;
    voiceName?: GeminiFemaleVoice;
  },
  client: GeminiGenerateContentClient,
  models: string[],
  attemptTimeoutMs = GEMINI_TTS_ATTEMPT_TIMEOUT_MS,
  totalBudgetMs = GEMINI_TTS_TOTAL_BUDGET_MS
): Promise<InterviewTtsServerResult> {
  const voiceName: GeminiFemaleVoice = params.voiceName ?? "Kore";
  const deadlineMs = Date.now() + totalBudgetMs;
  let lastError: unknown = null;

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i]!;
    const boundedTimeoutMs = computeBoundedAttemptTimeoutMs(
      attemptTimeoutMs,
      deadlineMs
    );
    if (boundedTimeoutMs === null) {
      break;
    }

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), boundedTimeoutMs);

    try {
      const response = await client.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Speak the following technical interview line clearly, naturally, and professionally:\n\n${params.text}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
          abortSignal: controller.signal,
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find(
        (part) =>
          part.inlineData?.data &&
          part.inlineData.mimeType?.toLowerCase().startsWith("audio/")
      );

      if (!audioPart?.inlineData?.data) {
        return {
          ok: false,
          status: 502,
          code: "AI_INVALID_RESPONSE",
          message: "Gemini TTS returned no audio data.",
          retryable: true,
        };
      }

      const rawBytes = new Uint8Array(
        Buffer.from(audioPart.inlineData.data, "base64")
      );
      const mime = audioPart.inlineData.mimeType?.toLowerCase() ?? "";
      const wavBytes = mime.includes("wav")
        ? rawBytes
        : wrapPcm16AsWav(
            rawBytes,
            parseSampleRateFromMime(audioPart.inlineData.mimeType)
          );

      return {
        ok: true,
        audioBytes: wavBytes,
        contentType: "audio/wav",
        model,
        voiceName,
      };
    } catch (error) {
      lastError = error;
      if (!shouldFallbackToNextModel(error)) {
        return mapGeminiProviderError(error, "Voice synthesis");
      }
      if (i + 1 < models.length) {
        await waitBrieflyBeforeFallback(deadlineMs);
      }
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  return mapGeminiProviderError(lastError, "Voice synthesis");
}

export async function synthesizeInterviewSpeech(params: {
  text: string;
  voiceName?: GeminiFemaleVoice;
}): Promise<InterviewTtsServerResult> {
  try {
    const ai = createGeminiTtsClient();
    const models = getCandidateGeminiTtsModels();
    return await synthesizeInterviewSpeechWithClient(params, ai, models);
  } catch (error) {
    return mapGeminiProviderError(error, "Voice synthesis");
  }
}
