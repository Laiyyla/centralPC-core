import ExcelJS from "exceljs";
import type { ExportOrdersInput } from "@central-pc/schemas";
import { getDb } from "@central-pc/database";
import {
  MAX_EXPORT_ROWS,
  CURRENCY_NUM_FMT,
  DATE_TIME_NUM_FMT,
  sanitizeCellValue,
  formatCorrelativo,
  styleWorksheetHeader,
  styleTotalsRow,
  autoFitColumns,
} from "./excel-helpers.js";
import { buildOrderWhereClause } from "../orders/order-helpers.js";

export async function appendOrdersWorksheet(
  workbook: ExcelJS.Workbook,
  filters: ExportOrdersInput,
) {
  const whereClause = buildOrderWhereClause(filters);

  const db = getDb();
  const orders = await db.query.orderTable.findMany({
    where: whereClause,
    with: {
      branch: { columns: { nombre: true, serie: true } },
      client: { columns: { nombre: true, telefono: true, dni: true, ruc: true } },
      user: { columns: { nombre: true } },
      encargado: { columns: { nombre: true } },
      payments: { columns: { monto: true, estado: true } },
    },
    orderBy: (orders, { desc }) => [desc(orders.fecha_emision)],
    limit: MAX_EXPORT_ROWS,
  });

  const sheet = workbook.addWorksheet("Órdenes");

  sheet.columns = [
    { header: "ID", key: "id" },
    { header: "Serie-Correlativo", key: "correlativo" },
    { header: "Sucursal", key: "sucursal" },
    { header: "Fecha Emisión", key: "fecha_emision" },
    { header: "Cliente", key: "cliente" },
    { header: "DNI / RUC", key: "documento" },
    { header: "Teléfono", key: "telefono" },
    { header: "Estado", key: "estado" },
    { header: "Técnico Encargado", key: "encargado" },
    { header: "Creado Por", key: "creado_por" },
    { header: "Total (S/)", key: "total" },
    { header: "Pagado Activo (S/)", key: "pagado" },
    { header: "Saldo Pendiente (S/)", key: "saldo" },
    { header: "Observaciones", key: "observaciones" },
    { header: "Motivo Anulación", key: "motivo_anul" },
  ];

  for (const order of orders) {
    const total = Number(order.total);
    const pagado = order.payments
      .filter((p) => p.estado === "ACTIVO")
      .reduce((acc, p) => acc + Number(p.monto), 0);
    const saldo = Math.max(0, Number((total - pagado).toFixed(2)));
    const doc = order.client?.ruc || order.client?.dni || "";

    sheet.addRow({
      id: order.id,
      correlativo: formatCorrelativo(order.branch?.serie, order.correlativo),
      sucursal: sanitizeCellValue(order.branch?.nombre),
      fecha_emision: order.fecha_emision,
      cliente: sanitizeCellValue(order.client?.nombre ?? "Público General"),
      documento: sanitizeCellValue(doc),
      telefono: sanitizeCellValue(order.client?.telefono),
      estado: order.estado,
      encargado: sanitizeCellValue(order.encargado?.nombre ?? "Sin asignar"),
      creado_por: sanitizeCellValue(order.user?.nombre),
      total,
      pagado,
      saldo,
      observaciones: sanitizeCellValue(order.observaciones),
      motivo_anul: sanitizeCellValue(order.motivo_anul),
    });
  }

  sheet.getColumn("fecha_emision").numFmt = DATE_TIME_NUM_FMT;
  sheet.getColumn("total").numFmt = CURRENCY_NUM_FMT;
  sheet.getColumn("pagado").numFmt = CURRENCY_NUM_FMT;
  sheet.getColumn("saldo").numFmt = CURRENCY_NUM_FMT;

  if (orders.length > 0) {
    const lastDataRow = orders.length + 1;
    const totalsRow = sheet.addRow({
      id: "",
      correlativo: "TOTALES (Órdenes no anuladas)",
      total: { formula: `SUMIF(H2:H${lastDataRow},"<>ANULADA",K2:K${lastDataRow})` },
      pagado: { formula: `SUMIF(H2:H${lastDataRow},"<>ANULADA",L2:L${lastDataRow})` },
      saldo: { formula: `SUMIF(H2:H${lastDataRow},"<>ANULADA",M2:M${lastDataRow})` },
    });
    styleTotalsRow(totalsRow);
  }

  styleWorksheetHeader(sheet, sheet.columns.length);
  autoFitColumns(sheet);

  return { rowCount: orders.length };
}

export async function generateOrdersExcelBuffer(filters: ExportOrdersInput) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CentralPC";
  workbook.created = new Date();

  await appendOrdersWorksheet(workbook, filters);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
