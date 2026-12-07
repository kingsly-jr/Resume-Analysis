import "server-only";

import { processInterviewStartRequest } from "@/lib/server/interview-handler";
import { generateOpeningInterviewQuestion } from "@/services/server/gemini-interview-service";
import { checkRateLimit, extractClientKey } from "@/services/server/rate-limiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return processInterviewStartRequest(request, {
    runOpening: generateOpeningInterviewQuestion,
    checkLimit: (headers) => checkRateLimit(extractClientKey(headers)),
  });
}
