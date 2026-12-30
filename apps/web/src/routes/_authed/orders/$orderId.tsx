import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { PaymentForm } from "@/components/payments/PaymentForm";
import { trpc } from "@/trpc/client";
import { useAuthUser } from "@/context/auth-context";
import { openOrderPdf, fetchOrderPdfBlob } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeftIcon,
  PrinterIcon,
  DownloadIcon,
  XCircleIcon,
  UserIcon,
  MonitorIcon,
  ReceiptIcon,
  EditIcon,
  UserCheckIcon,
  HistoryIcon,
  ClockIcon,
  FileTextIcon,
  EyeIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { EstadoOrder } from "@central-pc/schemas";
import { EditOrderModal } from "@/components/orders/EditOrderModal";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/components/hooks/use-mobile";

export const Route = createFileRoute("/_authed/orders/$orderId")({
  component: RouteComponent,
  staticData: {
    title: "Detalle de Orden",
  },
});

function RouteComponent() {
  const isMobile = useIsMobile();
  const { orderId } = useParams({ from: "/_authed/orders/$orderId" });
  const { user } = useAuthUser();

  const id = Number(orderId);
  const isValidId = !isNaN(id) && id > 0;

  const [anularOpen, setAnularOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedTechId, setSelectedTechId] = useState<string>("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const previewBlobUrlRef = useRef<string | null>(null);
  previewBlobUrlRef.current = previewBlobUrl;

  useEffect(() => {
    return () => {
      if (previewBlobUrlRef.current) {
        URL.revokeObjectURL(previewBlobUrlRef.current);
      }
    };
  }, []);

  const { data, isLoading, isError } = trpc.orders.getById.useQuery(
    { id: isValidId ? id : 0 },
    { enabled: isValidId },
  );

  const { data: usuarios } = trpc.auth.listUsers.useQuery();

  const utils = trpc.useUtils();
  const anularMutation = trpc.orders.anular.useMutation({
    onSuccess: () => {
      utils.orders.getById.invalidate({ id });
      utils.orders.list.invalidate();
      setAnularOpen(false);
      setMotivo("");
      toast.success("Orden anulada correctamente");
    },
  });

  const changeStatusMutation = trpc.orders.changeStatus.useMutation({
    onSuccess: () => {
      utils.orders.getById.invalidate({ id });
      utils.orders.list.invalidate();
      toast.success("Estado operativo actualizado");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const assignTechMutation = trpc.orders.assignTechnician.useMutation({
    onSuccess: () => {
      utils.orders.getById.invalidate({ id });
      utils.orders.list.invalidate();
      setAssignModalOpen(false);
      toast.success("Técnico asignado correctamente");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  async function handlePreviewPdf() {
    setPreviewOpen(true);
    if (!previewBlobUrl) {
      setIsLoadingPdf(true);
      try {
        const blob = await fetchOrderPdfBlob(id);
        const url = URL.createObjectURL(blob);
        setPreviewBlobUrl(url);
      } catch (err: unknown) {
        toast.error("Error al cargar vista previa", {
          description: err instanceof Error ? err.message : "Error desconocido",
        });
        setPreviewOpen(false);
      } finally {
        setIsLoadingPdf(false);
      }
    }
  }

  function handleClosePreview(open: boolean) {
    setPreviewOpen(open);
    if (!open && previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl(null);
    }
  }

  async function handleDownloadPdf() {
    setIsDownloadingPdf(true);
    try {
      await openOrderPdf(id);
      toast.success("PDF descargado correctamente");
    } catch (err: unknown) {
      toast.error("Error al descargar PDF", {
        description: err instanceof Error ? err.message : "Error desconocido",
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  function handleAnularSubmit() {
    if (!motivo.trim()) return;
    anularMutation.mutate({ id, motivo });
  }

  function handleAssignSubmit() {
    assignTechMutation.mutate({
      id,
      encargado_id:
        selectedTechId === "ninguno" ? null : Number(selectedTechId),
    });
  }

  if (!isValidId)
    return (
      <Alert variant="destructive">
        <AlertDescription>ID de orden inválido.</AlertDescription>
      </Alert>
    );
  if (isLoading)
    return (
      <div className="flex flex-col gap-6 animate-pulse">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl md:col-span-2" />
        </div>
      </div>
    );
  if (isError || !data)
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Error al obtener la información de la orden.
        </AlertDescription>
      </Alert>
    );

  const isAnulada = data.estado === "ANULADA";
  const isEstadoFinal = isAnulada || data.estado === "ENTREGADA";
  const isAdmin = user?.rol === "admin";
  const isEncargado = Boolean(data.encargado && data.encargado.id === user?.id);
  const canManageOrder = isAdmin || isEncargado;

  const estadosEditables = [
    "RECEPCIONADA",
    "EN_DIAGNOSTICO",
    "ESPERANDO_APROBACION",
    "EN_REPARACION",
  ];
  const canEdit = estadosEditables.includes(data.estado) && canManageOrder;
  const canChangeStatus = !isEstadoFinal && canManageOrder;

  const totalPagado =
    data.pagos
      ?.filter((p) => p.estado === "ACTIVO")
      .reduce((acc, p) => acc + Number(p.monto), 0) ?? 0;

  const totalOrden = Number(data.total);
  const montoPendiente = Math.max(totalOrden - totalPagado, 0);

  return (
    <>
      {/* Modal Editar */}
      {canEdit && (
        <EditOrderModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          order={data}
        />
      )}

      {/* Modal Asignar Técnico (Solo Administradores) */}
      {user?.rol === "admin" && (
        <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Asignar Técnico Encargado</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-2">
              <Label>Seleccionar Técnico Responsable</Label>
              <Select
                value={selectedTechId}
                onValueChange={(val) => setSelectedTechId(val ?? "ninguno")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un técnico..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ninguno">
                    Sin asignar (Liberar orden)
                  </SelectItem>
                  {usuarios
                    ?.filter((u) => u.rol === "tecnico" || u.rol === "admin")
                    .map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.nombre} ({t.rol})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setAssignModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                disabled={assignTechMutation.isPending}
                onClick={handleAssignSubmit}
              >
                {assignTechMutation.isPending
                  ? "Guardando..."
                  : "Guardar Asignación"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal anular */}
      <Dialog open={anularOpen} onOpenChange={setAnularOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Anular Orden</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <Label>Motivo de anulación</Label>
            <Textarea
              placeholder="Describe el motivo de la anulación..."
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              rows={3}
            />
            {anularMutation.isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {anularMutation.error.message}
                </AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnularOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={!motivo.trim() || anularMutation.isPending}
              onClick={handleAnularSubmit}
            >
              {anularMutation.isPending ? "Anulando..." : "Confirmar anulación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal vista previa PDF */}
      <Dialog open={previewOpen} onOpenChange={handleClosePreview}>
        <DialogContent className="sm:max-w-4xl max-w-[95vw] h-[90dvh] sm:h-[85dvh] flex flex-col p-3 sm:p-4">
          <DialogHeader className="pb-2 border-b">
            <DialogTitle>
              Vista Previa — Orden #
              {data?.correlativo
                ? String(data.correlativo).padStart(6, "0")
                : id}
            </DialogTitle>
            <DialogDescription>
              Revisa el documento e imprímelo directamente desde los controles del visor.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 w-full h-full min-h-0 bg-muted/20 rounded-md overflow-hidden flex items-center justify-center">
            {isLoadingPdf ? (
              <div className="flex flex-col items-center gap-3">
                <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                <p className="text-sm text-muted-foreground font-medium">
                  Generando documento PDF...
                </p>
              </div>
            ) : previewBlobUrl ? (
              isMobile ? (
                <div className="flex flex-col items-center justify-center p-6 text-center max-w-sm gap-4">
                  <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <FileTextIcon className="size-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-foreground text-base">
                      Documento PDF listo
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Los navegadores móviles requieren abrir el documento en su visor nativo o descargarlo.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2.5 w-full pt-2">
                    <a
                      href={previewBlobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ className: "w-full" })}
                    >
                      <EyeIcon className="size-4 mr-2" />
                      Abrir en visor del celular
                    </a>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleDownloadPdf}
                      disabled={isDownloadingPdf}
                    >
                      <DownloadIcon className="size-4 mr-2" />
                      {isDownloadingPdf ? "Descargando..." : "Descargar PDF"}
                    </Button>
                  </div>
                </div>
              ) : (
                <iframe
                  src={previewBlobUrl}
                  title="Vista previa de orden de servicio"
                  className="w-full h-full rounded-md border-0 bg-white"
                />
              )
            ) : (
              <p className="text-sm text-muted-foreground">
                No se pudo cargar el documento.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/orders">
              <Button variant="ghost" size="icon">
                <ArrowLeftIcon className="size-4" />
              </Button>
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                  Orden #{String(data.id).padStart(5, "0")}
                </h1>
                {data.correlativo && (
                  <span className="text-muted-foreground text-sm font-medium">
                    (N° {data.correlativo})
                  </span>
                )}
                <OrderStatusBadge estado={data.estado} />
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                Registrada el{" "}
                {new Date(data.fecha_emision).toLocaleDateString("es-PE", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            {canEdit && (
              <Button variant="default" className="w-full sm:w-auto" onClick={() => setEditModalOpen(true)}>
                <EditIcon className="size-4 mr-1" />
                Editar Orden
              </Button>
            )}
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={handlePreviewPdf}
              disabled={isLoadingPdf}
            >
              <PrinterIcon className="size-4 mr-1" />
              <span className="truncate">{isLoadingPdf ? "Cargando..." : "Vista Previa"}</span>
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
            >
              <DownloadIcon className="size-4 mr-1" />
              <span className="truncate">{isDownloadingPdf ? "Descargando..." : "Descargar PDF"}</span>
            </Button>
            {user?.rol === "admin" && !isAnulada && (
              <Button variant="destructive" className="w-full sm:w-auto" onClick={() => setAnularOpen(true)}>
                <XCircleIcon className="size-4 mr-1" />
                Anular
              </Button>
            )}
          </div>
        </div>

        {/* Banner de Control Operativo: Estado y Técnico Encargado */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Cambio de Estado Operativo */}
          <Card className="bg-surface border-l-4 border-l-primary">
            <CardHeader className="py-3">
              <CardTitle className="text-xs uppercase font-semibold text-muted-foreground flex items-center justify-between">
                <span>Estado Operativo de la Orden</span>
                <ClockIcon className="size-4 text-primary" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 flex items-center gap-3">
              <Select
                value={data.estado}
                disabled={!canChangeStatus || changeStatusMutation.isPending}
                onValueChange={(val) => {
                  if (val && val !== data.estado) {
                    changeStatusMutation.mutate({
                      id: data.id,
                      estado: val as EstadoOrder,
                    });
                  }
                }}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECEPCIONADA">1. RECEPCIONADA</SelectItem>
                  <SelectItem value="EN_DIAGNOSTICO">
                    2. EN DIAGNÓSTICO
                  </SelectItem>
                  <SelectItem value="ESPERANDO_APROBACION">
                    3. ESPERANDO APROBACIÓN
                  </SelectItem>
                  <SelectItem value="EN_REPARACION">
                    4. EN REPARACIÓN
                  </SelectItem>
                  <SelectItem value="COMPLETADA">5. COMPLETADA</SelectItem>
                  <SelectItem value="ENTREGADA">6. ENTREGADA</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Técnico Encargado */}
          <Card className="bg-surface border-l-4 border-l-emerald-500">
            <CardHeader className="py-3">
              <CardTitle className="text-xs uppercase font-semibold text-muted-foreground flex items-center justify-between">
                <span>Técnico Responsable Encargado</span>
                <UserCheckIcon className="size-4 text-emerald-500" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 flex items-center justify-between gap-3">
              <div>
                {data.encargado ? (
                  <p className="font-semibold text-foreground">
                    {data.encargado.nombre}
                  </p>
                ) : (
                  <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                    Sin Técnico Asignado
                  </p>
                )}
              </div>
              {!isAnulada && (
                <>
                  {user?.rol === "admin" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedTechId(
                          data.encargado
                            ? String(data.encargado.id)
                            : "ninguno",
                        );
                        setAssignModalOpen(true);
                      }}
                    >
                      {data.encargado ? "Cambiar" : "Asignar Técnico"}
                    </Button>
                  )}
                  {user?.rol !== "admin" && !data.encargado && user?.id && (
                    <Button
                      size="sm"
                      variant="default"
                      disabled={assignTechMutation.isPending}
                      onClick={() => {
                        assignTechMutation.mutate({
                          id,
                          encargado_id: user.id,
                        });
                      }}
                    >
                      {assignTechMutation.isPending
                        ? "Asignando..."
                        : "Tomar Orden"}
                    </Button>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Columna izquierda: Info cliente, Observaciones, Equipos */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Info cliente */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                  <UserIcon className="size-4" />
                  Información del Cliente
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs uppercase text-muted-foreground mb-1">
                    Nombre completo
                  </p>
                  <p className="font-medium">{data.cliente?.nombre ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-muted-foreground mb-1">
                    Teléfono de contacto
                  </p>
                  <p className="font-medium">{data.cliente?.telefono ?? "—"}</p>
                </div>
                {data.cliente?.dni && (
                  <div>
                    <p className="text-xs uppercase text-muted-foreground mb-1">
                      DNI
                    </p>
                    <p className="font-medium">{data.cliente.dni}</p>
                  </div>
                )}
                {data.cliente?.ruc && (
                  <div>
                    <p className="text-xs uppercase text-muted-foreground mb-1">
                      RUC
                    </p>
                    <p className="font-medium">{data.cliente.ruc}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Observaciones generales */}
            {data.observaciones && (
              <Card className="bg-amber-500/5 border-amber-500/20 dark:border-amber-500/30">
                <CardHeader className="py-3">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-2">
                    <FileTextIcon className="size-4" />
                    Observaciones Generales de Recepción
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 text-sm text-foreground">
                  <p className="whitespace-pre-line">{data.observaciones}</p>
                </CardContent>
              </Card>
            )}

            {/* Equipos y servicios */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                  <MonitorIcon className="size-4" />
                  Equipos y Servicios
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                {data.equipos?.map((eq) => (
                  <div
                    key={eq.id}
                    className="flex flex-col gap-3 p-3 rounded-lg border bg-surface/50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold uppercase text-primary">
                          {eq.tipo_equipo}
                        </span>
                        {eq.descripcion && (
                          <span className="text-sm font-medium text-foreground">
                            — {eq.descripcion}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Observaciones específicas por equipo */}
                    {eq.observaciones && (
                      <p className="text-xs bg-muted/60 px-3 py-1.5 rounded text-muted-foreground italic">
                        <strong>Notas del equipo:</strong> {eq.observaciones}
                      </p>
                    )}

                    {eq.detalle && eq.detalle.length > 0 && (
                      <>
                        {/* Vista Mobile (< sm) */}
                        <div className="sm:hidden divide-y divide-border rounded-lg border border-border/60 bg-background/50">
                          {eq.detalle.map((de) => (
                            <div key={de.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-medium text-foreground truncate">{de.nombre_snap}</p>
                                <p className="text-muted-foreground">
                                  {de.cantidad} × S/ {Number(de.precio_unit_snap).toFixed(2)}
                                </p>
                              </div>
                              <span className="font-semibold text-foreground shrink-0">
                                S/ {Number(de.subtotal).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Vista Desktop (>= sm) */}
                        <div className="hidden sm:block overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Descripción / Repuesto</TableHead>
                                <TableHead className="text-center">
                                  Cantidad
                                </TableHead>
                                <TableHead className="text-right">
                                  Precio Unit.
                                </TableHead>
                                <TableHead className="text-right">
                                  Subtotal
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {eq.detalle.map((de) => (
                                <TableRow key={de.id}>
                                  <TableCell className="font-medium">
                                    {de.nombre_snap}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    {de.cantidad}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    S/ {Number(de.precio_unit_snap).toFixed(2)}
                                  </TableCell>
                                  <TableCell className="text-right font-semibold">
                                    S/ {Number(de.subtotal).toFixed(2)}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                {/* Detalle suelto */}
                {data.detalle_suelto && data.detalle_suelto.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Ítems adicionales
                    </span>
                    {/* Vista Mobile (< sm) */}
                    <div className="sm:hidden divide-y divide-border rounded-lg border border-border/60 bg-background/50">
                      {data.detalle_suelto.map((de) => (
                        <div key={de.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-medium text-foreground truncate">{de.nombre_snap}</p>
                            <p className="text-muted-foreground">
                              {de.cantidad} × S/ {Number(de.precio_unit_snap).toFixed(2)}
                            </p>
                          </div>
                          <span className="font-semibold text-foreground shrink-0">
                            S/ {Number(de.subtotal).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Vista Desktop (>= sm) */}
                    <div className="hidden sm:block overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Descripción</TableHead>
                            <TableHead className="text-center">
                              Cantidad
                            </TableHead>
                            <TableHead className="text-right">
                              Precio Unit.
                            </TableHead>
                            <TableHead className="text-right">Subtotal</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {data.detalle_suelto.map((de) => (
                            <TableRow key={de.id}>
                              <TableCell>{de.nombre_snap}</TableCell>
                              <TableCell className="text-center">
                                {de.cantidad}
                              </TableCell>
                              <TableCell className="text-right">
                                S/ {Number(de.precio_unit_snap).toFixed(2)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                S/ {Number(de.subtotal).toFixed(2)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Timeline / Historial de Auditoría */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                  <HistoryIcon className="size-4" />
                  Historial de Auditoría y Trazabilidad
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!data.historial || data.historial.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No hay registros de cambios aun.
                  </p>
                ) : (
                  <div className="relative border-l border-muted pl-4 space-y-4">
                    {data.historial.map((log) => (
                      <div
                        key={log.id}
                        className="relative flex flex-col gap-1"
                      >
                        <div className="absolute -left-[21px] top-1 size-2.5 rounded-full bg-primary" />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {log.user?.nombre ?? `Usuario #${log.user_id}`}
                          </span>
                          <span>
                            {new Date(log.fecha_registro).toLocaleString(
                              "es-PE",
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Badge variant="outline" className="text-xs">
                            {log.accion}
                          </Badge>
                          {log.estado_anterior &&
                            log.estado_nuevo &&
                            log.estado_anterior !== log.estado_nuevo && (
                              <span className="text-xs text-muted-foreground">
                                {log.estado_anterior} ➔{" "}
                                <strong>{log.estado_nuevo}</strong>
                              </span>
                            )}
                        </div>
                        {log.notas && (
                          <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded mt-1">
                            {log.notas}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Columna derecha */}
          <div className="flex flex-col gap-6">
            {/* Resumen de costos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                  <ReceiptIcon className="size-4" />
                  Resumen de Costos
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total orden</span>
                  <span className="font-medium">
                    S/ {totalOrden.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total pagado</span>
                  <span className="font-medium text-emerald-600">
                    S/ {totalPagado.toFixed(2)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="font-semibold">Pendiente</span>
                  <span
                    className={cn(
                      "font-bold text-base",
                      montoPendiente === 0
                        ? "text-emerald-600"
                        : "text-primary",
                    )}
                  >
                    S/ {montoPendiente.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Historial de pagos */}
            {data.pagos && data.pagos.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    Historial de Pagos
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Vista Mobile (< sm): Tarjetas */}
                  <div className="sm:hidden divide-y divide-border">
                    {data.pagos.map((pago) => (
                      <div key={pago.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="capitalize text-[11px]">
                              {pago.metodo}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[11px]",
                                pago.estado === "ACTIVO"
                                  ? "border-success text-success"
                                  : "border-destructive text-destructive",
                              )}
                            >
                              {pago.estado}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(pago.fecha_pago).toLocaleDateString("es-PE", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-semibold text-sm">
                            S/ {Number(pago.monto).toFixed(2)}
                          </span>
                          {isAdmin && pago.estado === "ACTIVO" && (
                            <AnularPagoButton pagoId={pago.id} orderId={id} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Vista Desktop (>= sm): Tabla */}
                  <div className="hidden sm:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Método</TableHead>
                          <TableHead className="text-right">Monto</TableHead>
                          <TableHead className="text-center">Estado</TableHead>
                          {isAdmin && <TableHead className="text-center">Acción</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.pagos.map((pago) => (
                          <TableRow key={pago.id}>
                            <TableCell className="text-sm">
                              {new Date(pago.fecha_pago).toLocaleDateString("es-PE", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize">
                                {pago.metodo}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              S/ {Number(pago.monto).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                variant="outline"
                                className={
                                  pago.estado === "ACTIVO"
                                    ? "border-success text-success"
                                    : "border-destructive text-destructive"
                                }
                              >
                                {pago.estado}
                              </Badge>
                            </TableCell>
                            {isAdmin && (
                              <TableCell className="text-center">
                                {pago.estado === "ACTIVO" && (
                                  <AnularPagoButton pagoId={pago.id} orderId={id} />
                                )}
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Registro de pago */}
            {!isAnulada && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    Registro de Pago
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <PaymentForm orderId={id} montoPendiente={montoPendiente} />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function AnularPagoButton({ pagoId, orderId }: { pagoId: number; orderId: number }) {
  const [open, setOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  const utils = trpc.useUtils();

  const mutation = trpc.payments.anular.useMutation({
    onSuccess: () => {
      utils.orders.getById.invalidate({ id: orderId });
      setOpen(false);
      setMotivo("");
    },
  });

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive hover:text-destructive"
        onClick={() => setOpen(true)}
      >
        <XCircleIcon className="size-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Anular Pago</DialogTitle>
            <DialogDescription>
              Esta acción no se puede deshacer. Ingresa el motivo de la anulación.
            </DialogDescription>
          </DialogHeader>
          {mutation.isError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="motivo-anular-pago">Motivo</Label>
            <Textarea
              id="motivo-anular-pago"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Motivo de la anulación..."
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={!motivo.trim() || mutation.isPending}
              onClick={() => mutation.mutate({ id: pagoId, motivo: motivo.trim() })}
            >
              {mutation.isPending ? "Anulando..." : "Confirmar anulación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
