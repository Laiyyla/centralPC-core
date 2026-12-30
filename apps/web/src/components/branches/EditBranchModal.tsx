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

interface EditBranchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch: {
    id: number;
    nombre: string;
    serie: string;
    RUC: string;
  };
}

export function EditBranchModal({ open, onOpenChange, branch }: EditBranchModalProps) {
  const [nombre, setNombre] = useState(branch.nombre);
  const [RUC, setRUC] = useState(branch.RUC);

  const utils = trpc.useUtils();

  useEffect(() => {
    if (open) {
      setNombre(branch.nombre);
      setRUC(branch.RUC);
    }
  }, [open, branch]);

  const mutation = trpc.branches.update.useMutation({
    onSuccess: () => {
      utils.branches.list.invalidate();
      onOpenChange(false);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      id: branch.id,
      nombre: nombre.trim(),
      RUC: RUC.trim(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Sucursal — {branch.serie}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mutation.isError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-branch-nombre">Nombre</Label>
            <Input
              id="edit-branch-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              maxLength={100}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-branch-serie">Serie</Label>
            <Input
              id="edit-branch-serie"
              value={branch.serie}
              disabled
              className="opacity-60"
            />
            <p className="text-xs text-muted-foreground">
              La serie no se puede modificar.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-branch-ruc">RUC</Label>
            <Input
              id="edit-branch-ruc"
              value={RUC}
              onChange={(e) => setRUC(e.target.value.replace(/\D/g, "").slice(0, 11))}
              required
              maxLength={11}
              inputMode="numeric"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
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
