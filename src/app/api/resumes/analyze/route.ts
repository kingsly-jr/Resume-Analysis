import "server-only";

import { processAnalyzeRequest } from "@/lib/server/analyze-handler";
import { analyzeResumePdf } from "@/services/server/gemini-resume-analyzer";
import { checkRateLimit, extractClientKey } from "@/services/server/rate-limiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return processAnalyzeRequest(request, {
    analyzePdf: analyzeResumePdf,
    checkLimit: (headers) => checkRateLimit(extractClientKey(headers)),
  });
}
