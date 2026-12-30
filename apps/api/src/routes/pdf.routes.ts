import { FastifyInstance } from "fastify";
import { generateOrderPdfStream } from "../services/pdf/order-pdf.service.js";

export async function pdfRoutes(fastify: FastifyInstance) {
  fastify.get<{ Params: { id: string } }>(
    "/api/orders/:id/pdf",
    {
      config: {
        rateLimit: {
          max: 20,
          timeWindow: "1 minute",
        },
      },
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string", pattern: "^[0-9]+$" },
          },
          required: ["id"],
        },
      },
      preHandler: async (req, res) => {
        try {
          await req.jwtVerify({ onlyCookie: true });
        } catch {
          return res
            .status(401)
            .send({ error: "No autorizado: Token invalido o expirado" });
        }
      },
    },
    async (req, res) => {
      const orderId = Number(req.params.id);

      try {
        const { stream, correlativo } = await generateOrderPdfStream(orderId);

        res.header("Content-Type", "application/pdf");
        res.header("Cross-Origin-Resource-Policy", "cross-origin");
        res.header(
          "Content-Disposition",
          `inline; filename="orden-${correlativo}.pdf"`,
        );
        return res.send(stream);
      } catch (e: unknown) {
        req.log.error(e);
        const isKnown = e instanceof Error && e.message.startsWith("La orden");
        return res
          .status(isKnown ? 404 : 500)
          .send({ error: isKnown ? (e as Error).message : "Error al generar el PDF" });
      }
    },
  );
}
