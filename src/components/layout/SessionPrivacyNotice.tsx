export function SessionPrivacyNotice() {
  return (
    <div
      role="note"
      className="rounded-md border border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600"
    >
      <p>
        <span className="font-semibold text-slate-800">
          Stateless Session Notice:
        </span>{" "}
        Candidate records and selected PDFs stay strictly in temporary browser
        memory for this session and are cleared when you refresh or close the
        tab. When AI analysis is requested, the PDF is sent to Google Gemini via
        the server-side Route Handler without server caching or database
        storage.
      </p>
    </div>
  );
}
