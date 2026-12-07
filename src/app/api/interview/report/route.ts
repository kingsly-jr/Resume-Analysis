import "server-only";

import { processInterviewReportRequest } from "@/lib/server/interview-handler";
import { generateDetailedInterviewReport } from "@/services/server/gemini-interview-service";
import { checkRateLimit, extractClientKey } from "@/services/server/rate-limiter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return processInterviewReportRequest(request, {
    runReport: generateDetailedInterviewReport,
    checkLimit: (headers) => checkRateLimit(extractClientKey(headers)),
  });
}
