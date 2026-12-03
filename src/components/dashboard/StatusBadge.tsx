import type { AnalysisStatus } from "@/types/candidate";

const STATUS_STYLES: Record<AnalysisStatus, string> = {
  PENDING: "border-slate-300 bg-slate-100 text-slate-700",
  PROCESSING: "border-blue-300 bg-blue-50 text-blue-700",
  COMPLETED: "border-emerald-300 bg-emerald-50 text-emerald-700",
  FAILED: "border-red-300 bg-red-50 text-red-700",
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
