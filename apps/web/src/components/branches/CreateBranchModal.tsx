import { useState } from "react";
import { trpc } from "@/trpc/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";

interface CreateBranchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateBranchModal({ open, onOpenChange }: CreateBranchModalProps) {
  const [nombre, setNombre] = useState("");
  const [serie, setSerie] = useState("");
  const [RUC, setRUC] = useState("");

  const utils = trpc.useUtils();

  const mutation = trpc.branches.create.useMutation({
    onSuccess: (data) => {
      toast.success("Sucursal creada", {
        description: `La sucursal "${data.nombre}" (${data.serie}) ha sido registrada correctamente.`,
      });
      setNombre("");
      setSerie("");
      setRUC("");
      utils.branches.list.invalidate();
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error("Error al crear sucursal", {
        description: err.message,
      });
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      nombre: nombre.trim(),
      serie: serie.trim().toUpperCase(),
      RUC: RUC.trim(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva Sucursal</DialogTitle>
          <DialogDescription>
            Registra una nueva sucursal con su serie de facturación y RUC.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mutation.isError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-branch-nombre" className="text-xs font-semibold">
              Nombre de la Sucursal
            </Label>
            <Input
              id="new-branch-nombre"
              placeholder="Ej. Central PC - Sede Principal"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              maxLength={100}
              disabled={mutation.isPending}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-branch-serie" className="text-xs font-semibold">
              Serie (4 caracteres)
            </Label>
            <Input
              id="new-branch-serie"
              placeholder="Ej. F001"
              value={serie}
              onChange={(e) => setSerie(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase())}
              required
              maxLength={4}
              disabled={mutation.isPending}
            />
            <p className="text-xs text-muted-foreground">
              Código único de 4 caracteres para la serie de facturación. No se podrá cambiar después.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-branch-ruc" className="text-xs font-semibold">
              RUC (11 dígitos)
            </Label>
            <Input
              id="new-branch-ruc"
              placeholder="Ej. 20123456789"
              value={RUC}
              onChange={(e) => setRUC(e.target.value.replace(/\D/g, "").slice(0, 11))}
              required
              maxLength={11}
              inputMode="numeric"
              disabled={mutation.isPending}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Creando..." : "Crear Sucursal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
