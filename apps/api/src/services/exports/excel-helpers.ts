import type ExcelJS from "exceljs";

export const MAX_EXPORT_ROWS = 15_000;

export const CURRENCY_NUM_FMT = '"S/ "#,##0.00';
export const DATE_TIME_NUM_FMT = "dd/mm/yyyy hh:mm";

const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

/**
 * Prevents Excel formula injection by prefixing cells that start with formula triggers.
 */
export function sanitizeCellValue(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.toString();
  if (FORMULA_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return `'${trimmed}`;
  }
  return trimmed;
}

/**
 * Formats a branch + correlativo pair (e.g. "B001-000042").
 */
export function formatCorrelativo(
  serie: string | null | undefined,
  correlativo: number,
): string {
  const padded = String(correlativo).padStart(6, "0");
  return serie ? `${serie}-${padded}` : padded;
}

/**
 * Parses YYYY-MM-DD date filters into inclusive start/end Date boundaries.
 */
export function parseDateRange(fechaDesde?: string, fechaHasta?: string) {
  const from = fechaDesde ? new Date(`${fechaDesde}T00:00:00.000`) : undefined;
  const to = fechaHasta ? new Date(`${fechaHasta}T23:59:59.999`) : undefined;
  return { from, to };
}

/**
 * Applies standard accounting table styling to the header row and freezes it.
 */
export function styleWorksheetHeader(
  sheet: ExcelJS.Worksheet,
  columnCount: number,
): void {
  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E293B" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });

  sheet.views = [{ state: "frozen", ySplit: 1 }];

  if (columnCount > 0) {
    const lastColLetter = sheet.getColumn(columnCount).letter;
    sheet.autoFilter = `A1:${lastColLetter}1`;
  }
}

/**
 * Styles the summary/totals row at the bottom of a table.
 */
export function styleTotalsRow(row: ExcelJS.Row): void {
  row.height = 22;
  row.eachCell((cell) => {
    cell.font = { bold: true, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF94A3B8" } },
      bottom: { style: "double", color: { argb: "FF475569" } },
    };
  });
}

/**
 * Adjusts column widths based on header and cell contents within sensible bounds.
 */
export function autoFitColumns(
  sheet: ExcelJS.Worksheet,
  minWidth = 12,
  maxWidth = 42,
): void {
  sheet.columns.forEach((column) => {
    if (!column.eachCell) return;
    let maxLength = 0;
    column.eachCell({ includeEmpty: false }, (cell) => {
      const val = cell.value;
      let text = "";
      if (val instanceof Date) {
        text = "dd/mm/yyyy hh:mm";
      } else if (val && typeof val === "object" && "formula" in val) {
        text = "S/ 999,999.00";
      } else if (val !== null && val !== undefined) {
        text = String(val);
      }
      if (text.length > maxLength) {
        maxLength = text.length;
      }
    });
    column.width = Math.min(Math.max(maxLength + 3, minWidth), maxWidth);
  });
}
