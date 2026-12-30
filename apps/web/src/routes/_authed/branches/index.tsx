import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { trpc } from "@/trpc/client";
import { keepPreviousData } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import {
  PlusCircle,
  BuildingIcon,
  ShieldAlertIcon,
  PencilIcon,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { CreateBranchModal } from "@/components/branches/CreateBranchModal";
import { EditBranchModal } from "@/components/branches/EditBranchModal";

export const Route = createFileRoute("/_authed/branches/")({
  component: BranchesPage,
  staticData: {
    title: "Sucursales",
  },
});

function BranchesPage() {
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const { data: currentUser, isLoading: isLoadingMe } = trpc.auth.me.useQuery();
  const utils = trpc.useUtils();

  const {
    data: listResult,
    isLoading,
    isError,
  } = trpc.branches.list.useQuery(
    {
      includeInactive: showInactive,
      limit: pageSize,
      offset: page * pageSize,
    },
    {
      placeholderData: keepPreviousData,
      enabled: currentUser?.rol === "admin",
    },
  );

  const branches = listResult?.data;
  const total = listResult?.total ?? 0;

  const [editBranch, setEditBranch] = useState<NonNullable<typeof branches>[number] | null>(null);

  const toggleMutation = trpc.branches.toggleActive.useMutation({
    onSuccess: () => utils.branches.list.invalidate(),
  });

  if (isLoadingMe) {
    return <TableSkeleton rows={5} cols={4} />;
  }

  if (currentUser?.rol !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <ShieldAlertIcon className="size-14 text-destructive" />
        <h2 className="text-xl font-bold">Acceso Denegado</h2>
        <p className="text-sm text-muted-foreground max-w-md">
          Esta sección está restringida exclusivamente a usuarios con rol de
          administrador.
        </p>
        <Button variant="outline" onClick={() => navigate({ to: "/dashboard" })}>
          Volver al Dashboard
        </Button>
      </div>
    );
  }

  return (
    <>
      {editBranch && (
        <EditBranchModal
          open={!!editBranch}
          onOpenChange={(open) => { if (!open) setEditBranch(null); }}
          branch={editBranch}
        />
      )}

      <CreateBranchModal open={isCreateOpen} onOpenChange={setIsCreateOpen} />

      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">
              Sucursales
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Administra las sucursales, sus series de facturación y datos fiscales.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <Button
              variant={showInactive ? "secondary" : "outline"}
              size="sm"
              onClick={() => { setShowInactive((v) => !v); setPage(0); }}
              className="shrink-0"
            >
              {showInactive ? <Eye className="size-4 mr-1.5" /> : <EyeOff className="size-4 mr-1.5" />}
              {showInactive ? "Todos" : "Solo activos"}
            </Button>
            <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
              <PlusCircle className="size-4" />
              Nueva Sucursal
            </Button>
          </div>
        </div>

        {/* Error state */}
        {isError && (
          <Alert variant="destructive">
            <AlertDescription>Error al cargar las sucursales.</AlertDescription>
          </Alert>
        )}

        {/* Tabla */}
        {isLoading ? (
          <TableSkeleton rows={5} headers={["Nombre", "Serie", "RUC", "Correlativo", "Estado"]} />
        ) : !branches || branches.length === 0 ? (
          <EmptyState
            icon={<BuildingIcon className="size-8 text-muted-foreground" />}
            title="No hay sucursales registradas"
            description="Crea la primera sucursal usando el botón superior."
          />
        ) : (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            {/* Vista Mobile (< sm): Tarjetas compactas */}
            <div className="sm:hidden divide-y divide-border">
              {branches.map((branch) => (
                <div
                  key={branch.id}
                  className={`p-3.5 flex flex-col gap-2.5 ${!branch.isActive ? "opacity-60" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">
                        {branch.nombre}
                        {!branch.isActive && (
                          <Badge variant="outline" className="ml-2 text-xs border-destructive text-destructive">
                            Inactivo
                          </Badge>
                        )}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground mt-0.5">
                        Serie: {branch.serie} — RUC: {branch.RUC}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0 font-mono">
                      #{branch.ultimo_correlativo}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Activo</span>
                      <Switch
                        checked={branch.isActive}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ id: branch.id, activo: checked })
                        }
                        disabled={toggleMutation.isPending}
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditBranch(branch)}
                    >
                      <PencilIcon className="size-3.5 mr-1" />
                      Editar
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Desktop (>= sm): Tabla */}
            <div className="hidden sm:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Serie</TableHead>
                    <TableHead>RUC</TableHead>
                    <TableHead className="text-right">Últ. Correlativo</TableHead>
                    <TableHead className="text-center">Estado</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branches.map((branch) => (
                    <TableRow key={branch.id} className={!branch.isActive ? "opacity-60" : ""}>
                      <TableCell className="font-medium text-foreground">
                        {branch.nombre}
                        {!branch.isActive && (
                          <Badge variant="outline" className="ml-2 text-xs border-destructive text-destructive">
                            Inactivo
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {branch.serie}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        {branch.RUC}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {branch.ultimo_correlativo}
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={branch.isActive}
                          onCheckedChange={(checked) =>
                            toggleMutation.mutate({ id: branch.id, activo: checked })
                          }
                          disabled={toggleMutation.isPending}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditBranch(branch)}
                        >
                          <PencilIcon className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Paginación */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 border-t text-sm text-muted-foreground">
              <span>
                Página {page + 1} de {Math.max(1, Math.ceil(total / pageSize))} — {total} sucursal{total !== 1 ? "es" : ""}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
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
                  onClick={() => setPage((p) => p + 1)}
                  disabled={(page + 1) * pageSize >= total || isLoading}
                >
                  Siguiente
                  <ChevronRight className="size-4 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
