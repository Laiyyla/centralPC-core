import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { trpc } from "@/trpc/client";
import { openOrderPdf, downloadExcelExport } from "@/lib/api";
import { toast } from "sonner";
import { useAuthUser } from "@/context/auth-context";
import { useDebounce } from "@/hooks/use-debounce";
import type { EstadoOrder } from "@central-pc/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PlusCircle,
  SearchIcon,
  MoreHorizontal,
  FileText,
  Eye,
  CalendarIcon,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";

export const Route = createFileRoute("/_authed/orders/")({
  component: RouteComponent,
  staticData: {
    title: "Órdenes de Servicio",
  },
});

function RouteComponent() {
  const { user } = useAuthUser();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [techFilter, setTechFilter] = useState<string>("todos");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [isExporting, setIsExporting] = useState(false);

  const { data: usuarios } = trpc.auth.listUsers.useQuery();

  const { data, isLoading, isError, error } = trpc.orders.list.useQuery({
    limit: pageSize,
    offset: page * pageSize,
    search: debouncedSearch.trim() || undefined,
    estado: statusFilter !== "todos" ? (statusFilter as EstadoOrder) : undefined,
    solo_sin_asignar: techFilter === "sin_asignar" ? true : undefined,
    encargado_id:
      techFilter === "mis_ordenes"
        ? user?.id
        : techFilter !== "todos" && techFilter !== "sin_asignar"
          ? Number(techFilter)
          : undefined,
  });

  const orders = data?.data ?? [];
  const ordersTotal = data?.total ?? 0;

  async function handlePdf(ordenId: number) {
    try {
      await openOrderPdf(ordenId);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error(err);
      }
    }
  }

  async function handleExportExcel() {
    setIsExporting(true);
    try {
      await downloadExcelExport(
        "/api/exports/orders",
        {
          search: debouncedSearch.trim() || undefined,
          estado: statusFilter !== "todos" ? statusFilter : undefined,
          solo_sin_asignar: techFilter === "sin_asignar" ? true : undefined,
          encargado_id:
            techFilter === "mis_ordenes"
              ? user?.id
              : techFilter !== "todos" && techFilter !== "sin_asignar"
                ? Number(techFilter)
                : undefined,
        },
        "ordenes.xlsx",
      );
      toast.success("Excel de órdenes descargado");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al exportar a Excel",
      );
    } finally {
      setIsExporting(false);
    }
  }

  function goToPage(nextPage: number) {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            Órdenes de Servicio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestiona, asigna técnicos y monitorea el avance de atención técnica.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {user?.rol === "admin" && (
            <Button
              variant="outline"
              onClick={handleExportExcel}
              disabled={isExporting}
            >
              {isExporting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <FileSpreadsheet />
              )}
              Exportar Excel
            </Button>
          )}
          <Link to="/orders/new" className="shrink-0">
            <Button>
              <PlusCircle />
              Nueva Orden
            </Button>
          </Link>
        </div>
      </div>

      {/* Filtros y Búsqueda */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por ID, correlativo, cliente o técnico..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="pl-9"
          />
        </div>

        {/* Filtro por Estado */}
        <Select
          value={statusFilter}
          onValueChange={(val) => {
            setStatusFilter(val ?? "todos");
            setPage(0);
          }}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Estado Operativo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los Estados</SelectItem>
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

        {/* Filtro por Técnico */}
        <Select
          value={techFilter}
          onValueChange={(val) => {
            setTechFilter(val ?? "todos");
            setPage(0);
          }}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Encargado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los Encargados</SelectItem>
            {user && <SelectItem value="mis_ordenes">Mis Órdenes</SelectItem>}
            <SelectItem value="sin_asignar">
              Sin Asignar (Pendientes)
            </SelectItem>
            {usuarios
              ?.filter((u) => u.rol === "tecnico" || u.rol === "admin")
              .map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.nombre}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      {/* Error State */}
      {isError && (
        <Alert variant="destructive">
          <AlertDescription>{error?.message}</AlertDescription>
        </Alert>
      )}

      {/* Tabla con Skeleton Loader integrado */}
      {isLoading ? (
        <TableSkeleton
          rows={pageSize > 10 ? 8 : pageSize}
          headers={[
            "Orden / N°",
            "Estado Operativo",
            "Cliente",
            "Técnico Encargado",
            "Fecha Ingreso",
            "Total",
            "Acciones",
          ]}
        />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {/* Vista Mobile (< sm): Tarjetas compactas */}
          <div className="sm:hidden divide-y divide-border">
            {orders.length === 0 ? (
              <EmptyState
                variant={search ? "search" : "orders"}
                title={
                  search
                    ? "Sin coincidencias en la búsqueda"
                    : "Bandeja de órdenes limpia"
                }
                description={
                  search
                    ? `No encontramos órdenes para "${search}". ¿Seguro que el correlativo o cliente está bien escrito?`
                    : "No hay órdenes pendientes en este filtro. Todo el taller está al día (o alguien olvidó registrar la recepción)."
                }
                action={
                  search ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch("");
                        setPage(0);
                      }}
                    >
                      Limpiar búsqueda
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              orders.map((orden) => (
                <div key={orden.id} className="p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to="/orders/$orderId"
                        params={{ orderId: String(orden.id) }}
                        className="font-semibold text-primary hover:underline text-base"
                      >
                        #{String(orden.id).padStart(5, "0")}
                      </Link>
                      {orden.correlativo && (
                        <span className="text-xs text-muted-foreground ml-2">
                          N° {orden.correlativo}
                        </span>
                      )}
                    </div>
                    <OrderStatusBadge estado={orden.estado} />
                  </div>

                  <div className="text-sm font-medium text-foreground truncate">
                    {orden.cliente?.nombre ?? "—"}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    {orden.encargado ? (
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <UserCheck className="size-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{orden.encargado.nombre}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-amber-600 font-semibold bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded w-fit">
                        <UserX className="size-3" />
                        <span>Sin Asignar</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <CalendarIcon className="size-3.5" />
                      {new Date(orden.fecha_emision).toLocaleDateString(
                        "es-PE",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-border/50">
                    <span className="font-bold text-sm text-foreground">
                      S/ {Number(orden.total).toFixed(2)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePdf(orden.id)}
                      >
                        <FileText className="size-3.5 mr-1" />
                        PDF
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() =>
                          navigate({
                            to: "/orders/$orderId",
                            params: { orderId: String(orden.id) },
                          })
                        }
                      >
                        <Eye className="size-3.5 mr-1" />
                        Ver
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Vista Desktop (>= sm): Tabla */}
          <div className="hidden sm:block overflow-x-auto">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Orden / N°</TableHead>
                  <TableHead>Estado Operativo</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Técnico Encargado</TableHead>
                  <TableHead>Fecha Ingreso</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7} className="p-0">
                      <EmptyState
                        variant={search ? "search" : "orders"}
                        title={
                          search
                            ? "Sin coincidencias en la búsqueda"
                            : "Bandeja de órdenes limpia"
                        }
                        description={
                          search
                            ? `No encontramos órdenes para "${search}". ¿Seguro que el correlativo o cliente está bien escrito?`
                            : "No hay órdenes pendientes en este filtro. Todo el taller está al día (o alguien olvidó registrar la recepción)."
                        }
                        action={
                          search ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSearch("");
                                setPage(0);
                              }}
                            >
                              Limpiar búsqueda
                            </Button>
                          ) : undefined
                        }
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map((orden) => (
                    <TableRow key={orden.id}>
                      {/* Orden / ID */}
                      <TableCell>
                        <Link
                          to="/orders/$orderId"
                          params={{ orderId: String(orden.id) }}
                          className="font-semibold text-primary hover:underline"
                        >
                          #{String(orden.id).padStart(5, "0")}
                        </Link>
                        {orden.correlativo && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            N° {orden.correlativo}
                          </p>
                        )}
                      </TableCell>

                      {/* Estado */}
                      <TableCell>
                        <OrderStatusBadge estado={orden.estado} />
                      </TableCell>

                      {/* Cliente */}
                      <TableCell className="font-medium">
                        {orden.cliente?.nombre ?? "—"}
                      </TableCell>

                      {/* Técnico Encargado */}
                      <TableCell>
                        {orden.encargado ? (
                          <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                            <UserCheck className="size-3.5 text-emerald-600" />
                            <span>{orden.encargado.nombre}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-amber-600 font-semibold bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded w-fit">
                            <UserX className="size-3" />
                            <span>Sin Asignar</span>
                          </div>
                        )}
                      </TableCell>

                      {/* Fecha */}
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <CalendarIcon className="size-3.5" />
                          {new Date(orden.fecha_emision).toLocaleDateString(
                            "es-PE",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </div>
                      </TableCell>

                      {/* Total */}
                      <TableCell className="text-right font-semibold">
                        S/ {Number(orden.total).toFixed(2)}
                      </TableCell>

                      {/* Acciones */}
                      <TableCell className="text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() =>
                                navigate({
                                  to: "/orders/$orderId",
                                  params: { orderId: String(orden.id) },
                                })
                              }
                            >
                              <Eye className="size-4 mr-2" />
                              Ver Detalle / Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handlePdf(orden.id)}>
                              <FileText className="size-4 mr-2" />
                              Imprimir PDF
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Footer de paginación */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t text-sm text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>
                Página {page + 1} de {Math.max(1, Math.ceil(ordersTotal / pageSize))} — {ordersTotal} órdenes
              </span>
              <div className="flex items-center gap-1.5 text-xs">
                <span>Por pág:</span>
                <select
                  aria-label="Órdenes por página"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    goToPage(0);
                  }}
                  className="rounded border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(Math.max(0, page - 1))}
                disabled={page === 0 || isLoading}
              >
                <ChevronLeft className="size-4 mr-1" />
                Anterior
              </Button>
              <span className="text-xs font-semibold px-2">
                Pág. {page + 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(page + 1)}
                disabled={(page + 1) * pageSize >= ordersTotal || isLoading}
              >
                Siguiente
                <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
