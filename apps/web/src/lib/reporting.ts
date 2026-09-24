// Reporting types, shared by the tab and the API route. A report is saved markdown the
// Product Owner edited after an AI draft; the PDF comes from the browser's print dialog.
export type ReportKind = "weekly" | "monthly";

export type Report = {
  id: string;
  kind: ReportKind;
  periodLabel: string;
  title: string;
  markdown: string;
  createdAt: string;
};
