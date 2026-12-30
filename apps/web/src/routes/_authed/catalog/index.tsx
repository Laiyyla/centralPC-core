import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "@/trpc/client";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchIcon, PlusCircle, ChevronLeft, ChevronRight, PencilIcon, Eye, EyeOff } from "lucide-react";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import { EditCatalogItemModal } from "@/components/catalog/EditCatalogItemModal";

const tipoConfig: Record<string, { label: string; className: string }> = {
  servicio: {
    label: "Servicio",
    className: "border-primary text-primary",
  },
  producto: {
    label: "Producto",
    className: "border-success text-success",
  },
  combo: {
    label: "Combo",
    className: "border-accent text-accent",
  },
};

export const Route = createFileRoute("/_authed/catalog/")({
  component: CatalogPage,
  staticData: {
    title: "Catálogo",
  },
});

function CatalogPage() {
  const [search, setSearch] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState<string>("todos");
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(0);
  const pageSize = 50;
  const debouncedSearch = useDebounce(search, 300);

  const { data: listResult, isLoading, isError } = trpc.catalog.list.useQuery(
    {
      search: debouncedSearch.trim() || undefined,
      tipo: tipoFiltro !== "todos" ? (tipoFiltro as "servicio" | "producto" | "combo") : undefined,
      includeInactive: showInactive,
      limit: pageSize,
      offset: page * pageSize,
    },
    { placeholderData: keepPreviousData },
  );
  const filtrados = listResult?.data;
  const filtradosTotal = listResult?.total ?? 0;

  const [editItem, setEditItem] = useState<NonNullable<typeof filtrados>[number] | null>(null);

  const utils = trpc.useUtils();
  const toggleMutation = trpc.catalog.toggleActive.useMutation({
    onSuccess: () => utils.catalog.list.invalidate(),
  });

  return (
    <>
      {editItem && (
        <EditCatalogItemModal
          open={!!editItem}
          onOpenChange={(open) => { if (!open) setEditItem(null); }}
          item={editItem}
        />
      )}

    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            Catálogo de Componentes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestión centralizada de precios y componentes para servicios de
            reparación.
          </p>
        </div>
        <Link to="/catalog/new" className="shrink-0">
          <Button>
            <PlusCircle />
            Nuevo Ítem
          </Button>
        </Link>
      </div>

      {/* Error state */}
      {isError && (
        <Alert variant="destructive">
          <AlertDescription>Error al obtener el catálogo.</AlertDescription>
        </Alert>
      )}

      {/* Búsqueda + filtro */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre o categoría..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="pl-9"
          />
        </div>
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <Select value={tipoFiltro} onValueChange={(v) => { setTipoFiltro(v ?? "todos"); setPage(0); }}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="servicio">Servicio</SelectItem>
              <SelectItem value="producto">Producto</SelectItem>
              <SelectItem value="combo">Combo</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={showInactive ? "secondary" : "outline"}
            size="sm"
            onClick={() => { setShowInactive((v) => !v); setPage(0); }}
            className="shrink-0"
          >
            {showInactive ? <Eye className="size-4 mr-1.5" /> : <EyeOff className="size-4 mr-1.5" />}
            {showInactive ? "Todos" : "Solo activos"}
          </Button>
          <span className="text-sm text-muted-foreground shrink-0">
            {filtradosTotal} ítem{filtradosTotal !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Tabla con Skeleton Loader integrado */}
      {isLoading ? (
        <TableSkeleton
          rows={8}
          headers={["Nombre", "Tipo", "Precio Ref.", "Estado"]}
        />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {/* Vista Mobile (< sm): Tarjetas compactas */}
          <div className="sm:hidden divide-y divide-border">
            {!filtrados || filtrados.length === 0 ? (
              <EmptyState
                variant="search"
                title="Catálogo sin resultados"
                description={`No se hallaron repuestos ni servicios que coincidan con "${search}".`}
                action={
                  search ? (
                    <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                      Restablecer catálogo
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              filtrados.map((item) => {
                const config = tipoConfig[item.tipo_item];
                return (
                  <div key={item.id} className={`p-3.5 flex flex-col gap-2.5 ${!item.isActive ? "opacity-60" : ""}`}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {item.nombre}
                        {!item.isActive && (
                          <Badge variant="outline" className="ml-2 text-xs border-destructive text-destructive">
                            Inactivo
                          </Badge>
                        )}
                      </span>
                      <Badge variant="outline" className={config?.className}>
                        {config?.label ?? item.tipo_item}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-bold text-sm text-primary">
                        S/ {Number(item.precio_ref).toFixed(2)}
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span>Activo</span>
                          <Switch
                            checked={item.isActive}
                            onCheckedChange={(checked) =>
                              toggleMutation.mutate({ id: item.id, activo: checked })
                            }
                            disabled={toggleMutation.isPending}
                          />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditItem(item)}
                        >
                          <PencilIcon className="size-3.5 mr-1" />
                          Editar
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Vista Desktop (>= sm): Tabla */}
          <div className="hidden sm:block overflow-x-auto">
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Precio Ref.</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!filtrados || filtrados.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="p-0">
                    <EmptyState
                      variant="search"
                      title="Catálogo sin resultados"
                      description={`No se hallaron repuestos ni servicios que coincidan con "${search}".`}
                      action={
                        search ? (
                          <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                            Restablecer catálogo
                          </Button>
                        ) : undefined
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                filtrados?.map((item) => {
                  const config = tipoConfig[item.tipo_item];
                  return (
                    <TableRow key={item.id} className={!item.isActive ? "opacity-60" : ""}>
                      <TableCell className="font-medium">
                        {item.nombre}
                        {!item.isActive && (
                          <Badge variant="outline" className="ml-2 text-xs border-destructive text-destructive">
                            Inactivo
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={config?.className}>
                          {config?.label ?? item.tipo_item}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        S/ {Number(item.precio_ref).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={item.isActive}
                          onCheckedChange={(checked) =>
                            toggleMutation.mutate({ id: item.id, activo: checked })
                          }
                          disabled={toggleMutation.isPending}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditItem(item)}
                        >
                          <PencilIcon className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 border-t text-sm text-muted-foreground">
          <span>
            Página {page + 1} de {Math.max(1, Math.ceil(filtradosTotal / pageSize))} — {filtradosTotal} ítems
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
              disabled={(page + 1) * pageSize >= filtradosTotal || isLoading}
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
