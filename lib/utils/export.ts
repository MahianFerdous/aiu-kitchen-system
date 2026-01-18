/**
 * Export utilities for CSV and data export
 */

export function exportToCSV<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  columns: { key: keyof T; header: string; formatter?: (value: unknown) => string }[]
) {
  if (data.length === 0) {
    return;
  }

  // Create header row
  const headers = columns.map(col => col.header).join(",");

  // Create data rows
  const rows = data.map(item => {
    return columns
      .map(col => {
        const value = item[col.key];
        const formatted = col.formatter ? col.formatter(value) : String(value ?? "");
        // Escape quotes and wrap in quotes if contains comma or quote
        const escaped = formatted.replace(/"/g, '""');
        return escaped.includes(",") || escaped.includes('"') || escaped.includes("\n")
          ? `"${escaped}"`
          : escaped;
      })
      .join(",");
  });

  // Combine and download
  const csv = [headers, ...rows].join("\n");
  downloadFile(csv, `${filename}.csv`, "text/csv;charset=utf-8;");
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatDateForExport(date: string | Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-MY", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatDateTimeForExport(date: string | Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleString("en-MY", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrencyForExport(amount: number | string | null): string {
  if (amount === null || amount === undefined) return "0.00";
  return Number(amount).toFixed(2);
}
