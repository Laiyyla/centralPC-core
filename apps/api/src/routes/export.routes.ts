import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  exportOrdersSchema,
  exportPaymentsSchema,
  exportAccountingSchema,
} from "@central-pc/schemas";
import {
  generateOrdersExcelBuffer,
  generatePaymentsExcelBuffer,
  generateAccountingExcelBuffer,
} from "../services/exports/index.js";

const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function requireAdminPreHandler(
  req: FastifyRequest,
  res: FastifyReply,
) {
  try {
    await req.jwtVerify({ onlyCookie: true });
  } catch {
    return res
      .status(401)
      .send({ error: "No autorizado: Token invalido o expirado" });
  }

  const user = req.user as { id: number; nombre: string; rol: string } | undefined;
  if (!user || user.rol !== "admin") {
    return res.status(403).send({
      error: "Prohibido: No tienes permisos de administrador para exportar",
    });
  }
}

function buildFilename(prefix: string, fechaDesde?: string, fechaHasta?: string) {
  const parts = [prefix];
  if (fechaDesde) parts.push(`desde-${fechaDesde}`);
  if (fechaHasta) parts.push(`hasta-${fechaHasta}`);
  if (!fechaDesde && !fechaHasta) {
    parts.push(new Date().toISOString().slice(0, 10));
  }
  return `${parts.join("_")}.xlsx`;
}

function sendExcelResponse(
  res: FastifyReply,
  buffer: Buffer,
  filename: string,
) {
  res.header("Content-Type", XLSX_CONTENT_TYPE);
  res.header("Cross-Origin-Resource-Policy", "cross-origin");
  res.header("Content-Disposition", `attachment; filename="${filename}"`);
  return res.send(buffer);
}

const exportRateLimit = {
  rateLimit: {
    max: 10,
    timeWindow: "1 minute",
  },
};

export async function exportRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/api/exports/orders",
    { config: exportRateLimit, preHandler: requireAdminPreHandler },
    async (req, res) => {
      const parsed = exportOrdersSchema.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).send({
          error: "Parametros de consulta invalidos",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      try {
        const buffer = await generateOrdersExcelBuffer(parsed.data);
        const filename = buildFilename(
          "ordenes",
          parsed.data.fecha_desde,
          parsed.data.fecha_hasta,
        );
        return sendExcelResponse(res, buffer, filename);
      } catch (e: unknown) {
        req.log.error(e);
        return res.status(500).send({
          error: "Error al generar el archivo Excel de ordenes",
        });
      }
    },
  );

  fastify.get(
    "/api/exports/payments",
    { config: exportRateLimit, preHandler: requireAdminPreHandler },
    async (req, res) => {
      const parsed = exportPaymentsSchema.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).send({
          error: "Parametros de consulta invalidos",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      try {
        const buffer = await generatePaymentsExcelBuffer(parsed.data);
        const filename = buildFilename(
          "pagos-caja",
          parsed.data.fecha_desde,
          parsed.data.fecha_hasta,
        );
        return sendExcelResponse(res, buffer, filename);
      } catch (e: unknown) {
        req.log.error(e);
        return res.status(500).send({
          error: "Error al generar el archivo Excel de pagos",
        });
      }
    },
  );

  fastify.get(
    "/api/exports/accounting",
    { config: exportRateLimit, preHandler: requireAdminPreHandler },
    async (req, res) => {
      const parsed = exportAccountingSchema.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).send({
          error: "Parametros de consulta invalidos",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      try {
        const buffer = await generateAccountingExcelBuffer(parsed.data);
        const filename = buildFilename(
          "reporte-contable",
          parsed.data.fecha_desde,
          parsed.data.fecha_hasta,
        );
        return sendExcelResponse(res, buffer, filename);
      } catch (e: unknown) {
        req.log.error(e);
        return res.status(500).send({
          error: "Error al generar el reporte contable en Excel",
        });
      }
    },
  );
}
