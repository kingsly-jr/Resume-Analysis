import { describe, expect, mock, test } from "bun:test";
import { EMPTY_EXTRACTED_DATA } from "@/lib/candidate/merge-profile";
import {
  processInterviewStartRequest,
  processInterviewTtsRequest,
} from "@/lib/server/interview-handler";
import {
  synthesizeInterviewSpeechWithClient,
  wrapPcm16AsWav,
} from "@/services/server/gemini-tts-service";
import type { InterviewStartResponse } from "@/types/interview";

void mock.module("server-only", () => ({}));

const TEST_SIGNING_SECRET = "test-tts-hmac-secret-unit";

describe("Gemini Female TTS Service & /api/interview/tts", () => {
  test("wrapPcm16AsWav prepends valid 44-byte RIFF/WAVE header", () => {
    const pcm = new Uint8Array([1, 2, 3, 4]);
    const wav = wrapPcm16AsWav(pcm, 24_000);
    expect(wav.byteLength).toBe(48);

    const headerText = new TextDecoder().decode(wav.slice(0, 12));
    expect(headerText.startsWith("RIFF")).toBe(true);
    expect(headerText.endsWith("WAVE")).toBe(true);

    const view = new DataView(wav.buffer);
    expect(view.getUint32(24, true)).toBe(24_000);
    expect(view.getUint32(40, true)).toBe(4);
  });

  test("synthesizeInterviewSpeechWithClient falls back on 503 and returns audio/wav with chosen female voice", async () => {
    let callCount = 0;
    const pcmBase64 = Buffer.from(new Uint8Array([0, 0, 1, 0])).toString(
      "base64"
    );

    const fakeClient = {
      models: {
        generateContent: async (params: {
          config?: {
            speechConfig?: {
              voiceConfig?: { prebuiltVoiceConfig?: { voiceName?: string } };
            };
          };
        }) => {
          callCount += 1;
          expect(
            params.config?.speechConfig?.voiceConfig?.prebuiltVoiceConfig
              ?.voiceName
          ).toBe("Aoede");

          if (callCount === 1) {
            const err = new Error("503 UNAVAILABLE");
            (err as { status?: number }).status = 503;
            throw err;
          }

          return {
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: "audio/L16;rate=24000",
                        data: pcmBase64,
                      },
                    },
                  ],
                },
              },
            ],
          };
        },
      },
    };

    const result = await synthesizeInterviewSpeechWithClient(
      { text: "Hello, let's begin your technical interview.", voiceName: "Aoede" },
      fakeClient as never,
      ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"]
    );

    expect(callCount).toBe(2);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.contentType).toBe("audio/wav");
      expect(result.voiceName).toBe("Aoede");
      expect(result.audioBytes.byteLength).toBe(48);
    }
  });

  test("POST /api/interview/tts enforces token auth, rate limit, and returns no-store audio/wav", async () => {
    const rateLimited = await processInterviewTtsRequest(
      new Request("http://localhost/api/interview/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
      {
        checkLimit: () => ({ allowed: false, retryAfterSeconds: 12 }),
        signingSecret: TEST_SIGNING_SECRET,
        runTts: async () => {
          throw new Error("Should not run");
        },
      }
    );
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.headers.get("Retry-After")).toBe("12");

    const invalidToken = await processInterviewTtsRequest(
      new Request("http://localhost/api/interview/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewToken: "tampered.tokenpayload",
          text: "Welcome to the interview.",
          voiceName: "Kore",
        }),
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        signingSecret: TEST_SIGNING_SECRET,
        runTts: async () => {
          throw new Error("Should not run");
        },
      }
    );
    expect(invalidToken.status).toBe(401);

    const startRes = await processInterviewStartRequest(
      new Request("http://localhost/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateProfile: EMPTY_EXTRACTED_DATA,
          config: {
            role: "Software Engineer",
            selectedTechnologies: ["TypeScript"],
            difficulty: "BEGINNER",
            durationMinutes: 5,
            voiceName: "Kore",
          },
        }),
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        signingSecret: TEST_SIGNING_SECRET,
        runOpening: async () => ({
          ok: true,
          reply: "Hello! Tell me about TypeScript.",
          topic: "TypeScript",
          questionNumber: 1,
          model: "gemini-3.5-flash-lite",
        }),
      }
    );

    const started = (await startRes.json()) as Extract<
      InterviewStartResponse,
      { ok: true }
    >;

    const wavRes = await processInterviewTtsRequest(
      new Request("http://localhost/api/interview/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewToken: started.interviewToken,
          text: started.reply,
          voiceName: "Kore",
        }),
      }),
      {
        checkLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
        signingSecret: TEST_SIGNING_SECRET,
        runTts: async ({ voiceName }) => ({
          ok: true,
          audioBytes: wrapPcm16AsWav(new Uint8Array([1, 2, 3, 4]), 24_000),
          contentType: "audio/wav",
          model: "gemini-3.8-flash-tts",
          voiceName: voiceName ?? "Kore",
        }),
      }
    );

    expect(wavRes.status).toBe(200);
    expect(wavRes.headers.get("Content-Type")).toBe("audio/wav");
    expect(wavRes.headers.get("Cache-Control")).toContain("no-store");
    const wavBytes = new Uint8Array(await wavRes.arrayBuffer());
    expect(wavBytes.byteLength).toBe(48);
  });

  test("createGeminiTtsClient configures v1beta apiVersion for speechConfig", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "unit-test-fake-key-value";
    try {
      const { createGeminiTtsClient } = await import(
        "@/services/server/gemini-client"
      );
      const ttsClient = createGeminiTtsClient() as unknown as {
        apiClient?: { getApiVersion?: () => string };
      };
      expect(ttsClient.apiClient?.getApiVersion?.()).toBe("v1beta");
    } finally {
      if (prevKey === undefined) {
        delete process.env.GEMINI_API_KEY;
      } else {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
