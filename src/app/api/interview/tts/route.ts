import "server-only";

import { processInterviewTtsRequest } from "@/lib/server/interview-handler";
import { synthesizeInterviewSpeech } from "@/services/server/gemini-tts-service";
import { checkRateLimit, extractClientKey } from "@/services/server/rate-limiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return processInterviewTtsRequest(request, {
    runTts: synthesizeInterviewSpeech,
    checkLimit: (headers) => checkRateLimit(extractClientKey(headers)),
  });
}
