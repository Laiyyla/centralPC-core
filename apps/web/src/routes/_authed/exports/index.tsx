import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  FileSpreadsheet,
  Download,
  Loader2,
  ShieldAlertIcon,
  Calendar,
  ClipboardList,
  Wallet,
  BookOpenCheck,
} from "lucide-react";
import { useAuthUser } from "@/context/auth-context";
import { downloadExcelExport } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authed/exports/")({
  component: ExportsPage,
  staticData: {
    title: "Reportes Excel",
  },
});

type ExportKind = "accounting" | "orders" | "payments";

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function ExportsPage() {
  const { user } = useAuthUser();
  const navigate = useNavigate();

  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const [orderStatus, setOrderStatus] = useState("todos");
  const [paymentStatus, setPaymentStatus] = useState("todos");
  const [paymentMethod, setPaymentMethod] = useState("todos");

  const [downloading, setDownloading] = useState<ExportKind | null>(null);

  if (user && user.rol !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <ShieldAlertIcon className="size-12 text-destructive" />
        <h2 className="text-xl font-bold text-foreground">Acceso Denegado</h2>
        <p className="text-sm text-muted-foreground max-w-md">
          Solo los administradores pueden acceder a la exportación de reportes
          contables y operativos.
        </p>
        <Button variant="outline" onClick={() => navigate({ to: "/dashboard" })}>
          Volver al Dashboard
        </Button>
      </div>
    );
  }

  function applyQuickRange(preset: "today" | "this_month" | "last_month" | "clear") {
    const now = new Date();
    if (preset === "clear") {
      setFechaDesde("");
      setFechaHasta("");
      return;
    }
    if (preset === "today") {
      const today = toLocalIsoDate(now);
      setFechaDesde(today);
      setFechaHasta(today);
      return;
    }
    if (preset === "this_month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setFechaDesde(toLocalIsoDate(firstDay));
      setFechaHasta(toLocalIsoDate(now));
      return;
    }
    const firstLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    setFechaDesde(toLocalIsoDate(firstLastMonth));
    setFechaHasta(toLocalIsoDate(lastDayLastMonth));
  }

  async function handleExport(kind: ExportKind) {
    if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
      toast.error("La fecha 'Desde' no puede ser mayor que la fecha 'Hasta'");
      return;
    }

    setDownloading(kind);
    try {
      const dateParams = {
        fecha_desde: fechaDesde || undefined,
        fecha_hasta: fechaHasta || undefined,
      };

      if (kind === "accounting") {
        await downloadExcelExport(
          "/api/exports/accounting",
          dateParams,
          "reporte-contable.xlsx",
        );
        toast.success("Reporte contable descargado");
      } else if (kind === "orders") {
        await downloadExcelExport(
          "/api/exports/orders",
          {
            ...dateParams,
            estado: orderStatus !== "todos" ? orderStatus : undefined,
          },
          "ordenes.xlsx",
        );
        toast.success("Excel de órdenes descargado");
      } else {
        await downloadExcelExport(
          "/api/exports/payments",
          {
            ...dateParams,
            estado: paymentStatus !== "todos" ? paymentStatus : undefined,
            metodo: paymentMethod !== "todos" ? paymentMethod : undefined,
          },
          "pagos-caja.xlsx",
        );
        toast.success("Excel de pagos y caja descargado");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al descargar el archivo";
      toast.error(message);
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <FileSpreadsheet className="size-6 text-primary" />
            Reportes Excel
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Exporta órdenes, movimientos de caja y reportes contables en formato
            .xlsx.
          </p>
        </div>
      </div>

      {/* Rango de fechas global */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="size-4 text-primary" />
            Rango de Fechas
          </CardTitle>
          <CardDescription>
            Opcional. Si lo dejas vacío se exportarán todos los registros
            disponibles (hasta 15,000 filas por hoja).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fecha_desde">Desde</Label>
              <Input
                id="fecha_desde"
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fecha_hasta">Hasta</Label>
              <Input
                id="fecha_hasta"
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyQuickRange("today")}
            >
              Hoy
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyQuickRange("this_month")}
            >
              Este mes
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyQuickRange("last_month")}
            >
              Mes anterior
            </Button>
            {(fechaDesde || fechaHasta) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => applyQuickRange("clear")}
              >
                Limpiar fechas
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tarjetas de Exportación */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Reporte Contable Consolidado */}
        <Card className="border-primary/30 shadow-sm flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpenCheck className="size-4 text-primary" />
                Reporte Contable
              </CardTitle>
              <Badge variant="secondary">Recomendado</Badge>
            </div>
            <CardDescription>
              Libro completo para contabilidad con 3 hojas: Órdenes, Pagos y
              Caja, y Resumen Contable por método de pago.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              className="w-full"
              disabled={downloading !== null}
              onClick={() => handleExport("accounting")}
            >
              {downloading === "accounting" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Download />
              )}
              Descargar Consolidado (.xlsx)
            </Button>
          </CardContent>
        </Card>

        {/* Órdenes de Servicio */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList className="size-4 text-primary" />
              Órdenes de Servicio
            </CardTitle>
            <CardDescription>
              Listado de órdenes con cliente, DNI/RUC, estado, total, monto
              pagado y saldo pendiente.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-0">
            <div className="flex flex-col gap-1.5">
              <Label>Estado de Orden</Label>
              <Select
                value={orderStatus}
                onValueChange={(val) => setOrderStatus(val ?? "todos")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los estados</SelectItem>
                  <SelectItem value="RECEPCIONADA">Recepcionada</SelectItem>
                  <SelectItem value="EN_DIAGNOSTICO">En Diagnóstico</SelectItem>
                  <SelectItem value="ESPERANDO_APROBACION">
                    Esperando Aprobación
                  </SelectItem>
                  <SelectItem value="EN_REPARACION">En Reparación</SelectItem>
                  <SelectItem value="COMPLETADA">Completada</SelectItem>
                  <SelectItem value="ENTREGADA">Entregada</SelectItem>
                  <SelectItem value="ANULADA">Anulada</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              className="w-full"
              disabled={downloading !== null}
              onClick={() => handleExport("orders")}
            >
              {downloading === "orders" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Download />
              )}
              Descargar Órdenes (.xlsx)
            </Button>
          </CardContent>
        </Card>

        {/* Pagos y Caja */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Wallet className="size-4 text-primary" />
              Pagos y Caja
            </CardTitle>
            <CardDescription>
              Detalle de pagos recibidos por método, orden asociada, cliente y
              estado activo/anulado.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Estado</Label>
                <Select
                  value={paymentStatus}
                  onValueChange={(val) => setPaymentStatus(val ?? "todos")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="ACTIVO">Activo</SelectItem>
                    <SelectItem value="ANULADO">Anulado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Método</Label>
                <Select
                  value={paymentMethod}
                  onValueChange={(val) => setPaymentMethod(val ?? "todos")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="yape">Yape</SelectItem>
                    <SelectItem value="plin">Plin</SelectItem>
                    <SelectItem value="tarjeta">Tarjeta</SelectItem>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full"
              disabled={downloading !== null}
              onClick={() => handleExport("payments")}
            >
              {downloading === "payments" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Download />
              )}
              Descargar Pagos (.xlsx)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
