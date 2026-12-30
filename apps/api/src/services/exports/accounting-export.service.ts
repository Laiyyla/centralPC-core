import ExcelJS from "exceljs";
import type { ExportAccountingInput } from "@central-pc/schemas";
import { metodoPagoEnum } from "@central-pc/schemas";
import { appendOrdersWorksheet } from "./orders-export.service.js";
import { appendPaymentsWorksheet } from "./payments-export.service.js";
import {
  CURRENCY_NUM_FMT,
  styleWorksheetHeader,
  styleTotalsRow,
  autoFitColumns,
} from "./excel-helpers.js";

export async function generateAccountingExcelBuffer(
  filters: ExportAccountingInput,
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CentralPC";
  workbook.created = new Date();

  const ordersMeta = await appendOrdersWorksheet(workbook, filters);
  const paymentsMeta = await appendPaymentsWorksheet(workbook, filters);

  const summarySheet = workbook.addWorksheet("Resumen Contable");
  summarySheet.columns = [
    { header: "Concepto / Método de Pago", key: "concepto" },
    { header: "Cantidad Activa", key: "cantidad" },
    { header: "Monto Total (S/)", key: "monto" },
  ];

  const paymentsLastRow = paymentsMeta.rowCount + 1;
  const ordersLastRow = ordersMeta.rowCount + 1;

  for (const metodo of metodoPagoEnum.options) {
    const label = metodo.toUpperCase();
    if (paymentsMeta.rowCount > 0) {
      summarySheet.addRow({
        concepto: `Pagos - ${label}`,
        cantidad: {
          formula: `COUNTIFS('Pagos y Caja'!G2:G${paymentsLastRow},"${label}",'Pagos y Caja'!I2:I${paymentsLastRow},"ACTIVO")`,
        },
        monto: {
          formula: `SUMIFS('Pagos y Caja'!H2:H${paymentsLastRow},'Pagos y Caja'!G2:G${paymentsLastRow},"${label}",'Pagos y Caja'!I2:I${paymentsLastRow},"ACTIVO")`,
        },
      });
    } else {
      summarySheet.addRow({
        concepto: `Pagos - ${label}`,
        cantidad: 0,
        monto: 0,
      });
    }
  }

  const totalPaymentsRow = summarySheet.addRow({
    concepto: "TOTAL INGRESOS ACTIVOS",
    cantidad: { formula: `SUM(B2:B${metodoPagoEnum.options.length + 1})` },
    monto: { formula: `SUM(C2:C${metodoPagoEnum.options.length + 1})` },
  });
  styleTotalsRow(totalPaymentsRow);

  summarySheet.addRow({});

  summarySheet.addRow({
    concepto: "Órdenes Emitidas (No anuladas)",
    cantidad:
      ordersMeta.rowCount > 0
        ? { formula: `COUNTIF('Órdenes'!H2:H${ordersLastRow},"<>ANULADA")` }
        : 0,
    monto:
      ordersMeta.rowCount > 0
        ? {
            formula: `SUMIF('Órdenes'!H2:H${ordersLastRow},"<>ANULADA",'Órdenes'!K2:K${ordersLastRow})`,
          }
        : 0,
  });

  summarySheet.addRow({
    concepto: "Saldo Pendiente Total (Órdenes no anuladas)",
    cantidad: "",
    monto:
      ordersMeta.rowCount > 0
        ? {
            formula: `SUMIF('Órdenes'!H2:H${ordersLastRow},"<>ANULADA",'Órdenes'!M2:M${ordersLastRow})`,
          }
        : 0,
  });

  summarySheet.getColumn("monto").numFmt = CURRENCY_NUM_FMT;

  styleWorksheetHeader(summarySheet, summarySheet.columns.length);
  autoFitColumns(summarySheet);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
