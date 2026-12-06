import { useState, useEffect } from "react";
import { trpc } from "@/trpc/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface EditCatalogItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: {
    id: number;
    nombre: string;
    precio_ref: string;
    tipo_item: string;
  };
}

export function EditCatalogItemModal({
  open,
  onOpenChange,
  item,
}: EditCatalogItemModalProps) {
  const [nombre, setNombre] = useState(item.nombre);
  const [precio, setPrecio] = useState(item.precio_ref);

  const utils = trpc.useUtils();

  useEffect(() => {
    if (open) {
      setNombre(item.nombre);
      setPrecio(item.precio_ref);
    }
  }, [open, item]);

  const mutation = trpc.catalog.update.useMutation({
    onSuccess: () => {
      utils.catalog.list.invalidate();
      onOpenChange(false);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      id: item.id,
      nombre: nombre.trim(),
      precio_referencial: Number(precio),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Ítem del Catálogo</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mutation.isError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-item-nombre">Nombre</Label>
            <Input
              id="edit-item-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-item-precio">Precio Referencial (S/)</Label>
            <Input
              id="edit-item-precio"
              type="number"
              step="0.01"
              min="0.01"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              required
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
