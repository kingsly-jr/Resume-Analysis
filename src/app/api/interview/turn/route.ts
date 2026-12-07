import "server-only";

import { processInterviewTurnRequest } from "@/lib/server/interview-handler";
import { evaluateAndAdvanceInterviewTurn } from "@/services/server/gemini-interview-service";
import { checkRateLimit, extractClientKey } from "@/services/server/rate-limiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return processInterviewTurnRequest(request, {
    runTurn: evaluateAndAdvanceInterviewTurn,
    checkLimit: (headers) => checkRateLimit(extractClientKey(headers)),
  });
}
