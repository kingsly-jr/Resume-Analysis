import "server-only";

import { processInterviewTurnRequest } from "@/lib/server/interview-handler";
import { generateInterviewTurn } from "@/services/server/gemini-interview-service";
import { checkRateLimit, extractClientKey } from "@/services/server/rate-limiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return processInterviewTurnRequest(request, {
    runTurn: generateInterviewTurn,
    checkLimit: (headers) => checkRateLimit(extractClientKey(headers)),
  });
}
