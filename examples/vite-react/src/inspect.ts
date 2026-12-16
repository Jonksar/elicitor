import type { ReportDetail, Summary } from "@elicitor/react";

/**
 * The confirmed summary of a report as indented JSON, or null while none is confirmed. Only the
 * summary's own fields are copied: no screenshot, captured context or metadata.
 */
export const inspectableSummary = (report: ReportDetail | null): string | null => {
  const summary = report?.summary;
  if (!summary) return null;
  const { title, kind, actual, expected, steps, publicSummary }: Summary = summary;
  return JSON.stringify({ title, kind, actual, expected, steps, publicSummary }, null, 2);
};
