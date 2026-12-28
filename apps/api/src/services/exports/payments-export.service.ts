import ExcelJS from "exceljs";
import type { ExportPaymentsInput } from "@central-pc/schemas";
import {
  getDb,
  paymentTable,
  orderTable,
  branchTable,
  clientTable,
  eq,
  and,
  gte,
  lte,
  desc,
} from "@central-pc/database";
import {
  MAX_EXPORT_ROWS,
  CURRENCY_NUM_FMT,
  DATE_TIME_NUM_FMT,
  sanitizeCellValue,
  formatCorrelativo,
  parseDateRange,
  styleWorksheetHeader,
  styleTotalsRow,
  autoFitColumns,
} from "./excel-helpers.js";

export async function appendPaymentsWorksheet(
  workbook: ExcelJS.Workbook,
  filters: ExportPaymentsInput,
) {
  const { estado, metodo, sucursal_id, fecha_desde, fecha_hasta } = filters;

  const conditions = [];

  if (estado) conditions.push(eq(paymentTable.estado, estado));
  if (metodo) conditions.push(eq(paymentTable.metodo, metodo));
  if (sucursal_id) conditions.push(eq(orderTable.sucursal_id, sucursal_id));

  const { from, to } = parseDateRange(fecha_desde, fecha_hasta);
  if (from) conditions.push(gte(paymentTable.fecha_pago, from));
  if (to) conditions.push(lte(paymentTable.fecha_pago, to));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const db = getDb();
  const rows = await db
    .select({
      id: paymentTable.id,
      fecha_pago: paymentTable.fecha_pago,
      metodo: paymentTable.metodo,
      monto: paymentTable.monto,
      estado: paymentTable.estado,
      fecha_anulacion: paymentTable.fecha_anulacion,
      motivo_anulacion: paymentTable.motivo_anulacion,
      correlativo: orderTable.correlativo,
      sucursal_nombre: branchTable.nombre,
      sucursal_serie: branchTable.serie,
      cliente_nombre: clientTable.nombre,
      cliente_dni: clientTable.dni,
      cliente_ruc: clientTable.ruc,
    })
    .from(paymentTable)
    .innerJoin(orderTable, eq(paymentTable.order_id, orderTable.id))
    .leftJoin(branchTable, eq(orderTable.sucursal_id, branchTable.id))
    .leftJoin(clientTable, eq(orderTable.cliente_id, clientTable.id))
    .where(whereClause)
    .orderBy(desc(paymentTable.fecha_pago))
    .limit(MAX_EXPORT_ROWS);

  const sheet = workbook.addWorksheet("Pagos y Caja");

  sheet.columns = [
    { header: "ID Pago", key: "id" },
    { header: "Fecha Pago", key: "fecha_pago" },
    { header: "Serie-Correlativo", key: "correlativo" },
    { header: "Sucursal", key: "sucursal" },
    { header: "Cliente", key: "cliente" },
    { header: "DNI / RUC", key: "documento" },
    { header: "Método de Pago", key: "metodo" },
    { header: "Monto (S/)", key: "monto" },
    { header: "Estado", key: "estado" },
    { header: "Motivo Anulación", key: "motivo_anulacion" },
    { header: "Fecha Anulación", key: "fecha_anulacion" },
  ];

  for (const row of rows) {
    const doc = row.cliente_ruc || row.cliente_dni || "";
    sheet.addRow({
      id: row.id,
      fecha_pago: row.fecha_pago,
      correlativo: formatCorrelativo(row.sucursal_serie, row.correlativo),
      sucursal: sanitizeCellValue(row.sucursal_nombre),
      cliente: sanitizeCellValue(row.cliente_nombre ?? "Público General"),
      documento: sanitizeCellValue(doc),
      metodo: row.metodo.toUpperCase(),
      monto: Number(row.monto),
      estado: row.estado,
      motivo_anulacion: sanitizeCellValue(row.motivo_anulacion),
      fecha_anulacion: row.fecha_anulacion ?? "",
    });
  }

  sheet.getColumn("fecha_pago").numFmt = DATE_TIME_NUM_FMT;
  sheet.getColumn("fecha_anulacion").numFmt = DATE_TIME_NUM_FMT;
  sheet.getColumn("monto").numFmt = CURRENCY_NUM_FMT;

  if (rows.length > 0) {
    const lastDataRow = rows.length + 1;
    const totalsRow = sheet.addRow({
      id: "",
      fecha_pago: "TOTAL INGRESOS ACTIVOS",
      monto: { formula: `SUMIF(I2:I${lastDataRow},"ACTIVO",H2:H${lastDataRow})` },
    });
    styleTotalsRow(totalsRow);
  }

  styleWorksheetHeader(sheet, sheet.columns.length);
  autoFitColumns(sheet);

  return { rowCount: rows.length };
}

export async function generatePaymentsExcelBuffer(filters: ExportPaymentsInput) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CentralPC";
  workbook.created = new Date();

  await appendPaymentsWorksheet(workbook, filters);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
