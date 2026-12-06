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

interface EditClientModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: {
    id: number;
    nombre: string;
    telefono: string;
    dni: string | null;
    ruc: string | null;
  };
}

export function EditClientModal({
  open,
  onOpenChange,
  client,
}: EditClientModalProps) {
  const [nombre, setNombre] = useState(client.nombre);
  const [telefono, setTelefono] = useState(client.telefono);
  const [dni, setDni] = useState(client.dni ?? "");
  const [ruc, setRuc] = useState(client.ruc ?? "");

  const utils = trpc.useUtils();

  useEffect(() => {
    if (open) {
      setNombre(client.nombre);
      setTelefono(client.telefono);
      setDni(client.dni ?? "");
      setRuc(client.ruc ?? "");
    }
  }, [open, client]);

  const mutation = trpc.clients.update.useMutation({
    onSuccess: () => {
      utils.clients.getById.invalidate({ id: client.id });
      utils.clients.list.invalidate();
      onOpenChange(false);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      id: client.id,
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      dni: dni.trim() || null,
      ruc: ruc.trim() || null,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Cliente</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mutation.isError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-nombre">Nombre</Label>
            <Input
              id="edit-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-telefono">Teléfono</Label>
            <Input
              id="edit-telefono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              required
              minLength={7}
              maxLength={20}
              pattern="\d+"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-dni">DNI</Label>
              <Input
                id="edit-dni"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                maxLength={8}
                placeholder="Opcional"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-ruc">RUC</Label>
              <Input
                id="edit-ruc"
                value={ruc}
                onChange={(e) => setRuc(e.target.value)}
                maxLength={11}
                placeholder="Opcional"
              />
            </div>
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
