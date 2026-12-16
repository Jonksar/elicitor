import { useElicitor } from "@elicitor/react";
import type { MemoryTransport } from "@elicitor/react/testing";
import { type ReactElement, useId } from "react";
import { inspectableSummary } from "./inspect.ts";

interface InspectReportProps {
  readonly reportId: string;
  readonly transport: MemoryTransport;
}

export function InspectReport({ reportId, transport }: InspectReportProps): ReactElement | null {
  const { reports } = useElicitor();
  const noteId = useId();
  if (!reports.items.some((item) => item.id === reportId && item.status === "submitted"))
    return null;

  // Read the demo store without a second transport.get(), which would mark the report seen.
  const json = inspectableSummary(transport.store.toDetail(reportId, { canAct: false }) ?? null);
  if (json === null) return null;
  return (
    <details className="inspect">
      <summary>Inspect report</summary>
      <p id={noteId} className="inspect-note">
        Confirmed summary only. This view omits the screenshot and captured context.
      </p>
      <pre className="inspect-json" aria-describedby={noteId}>
        <code>{json}</code>
      </pre>
    </details>
  );
}
