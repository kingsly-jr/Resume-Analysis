import type { AnalysisStatus } from "@/types/candidate";

const STATUS_STYLES: Record<AnalysisStatus, string> = {
  PENDING: "border-neutral-700 bg-neutral-900 text-neutral-200",
  PROCESSING: "border-blue-800 bg-blue-950/60 text-blue-300",
  COMPLETED: "border-emerald-800 bg-emerald-950/60 text-emerald-300",
  FAILED: "border-red-800 bg-red-950/60 text-red-300",
};

const STATUS_LABELS: Record<AnalysisStatus, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
};

export function StatusBadge({ status }: { status: AnalysisStatus }) {
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
