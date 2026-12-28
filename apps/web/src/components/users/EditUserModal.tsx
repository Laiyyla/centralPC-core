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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface EditUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id: number;
    nombre: string;
    user_name: string;
    rol: string;
  };
}

export function EditUserModal({ open, onOpenChange, user }: EditUserModalProps) {
  const [nombre, setNombre] = useState(user.nombre);
  const [rol, setRol] = useState(user.rol);
  const [password, setPassword] = useState("");

  const utils = trpc.useUtils();

  useEffect(() => {
    if (open) {
      setNombre(user.nombre);
      setRol(user.rol);
      setPassword("");
    }
  }, [open, user]);

  const mutation = trpc.auth.updateUser.useMutation({
    onSuccess: () => {
      utils.auth.listUsers.invalidate();
      onOpenChange(false);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      id: user.id,
      nombre: nombre.trim(),
      rol: rol as "admin" | "tecnico" | "cajero",
      ...(password.trim() ? { password: password.trim() } : {}),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Usuario — {user.user_name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mutation.isError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-user-nombre">Nombre Completo</Label>
            <Input
              id="edit-user-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-user-rol">Rol</Label>
            <Select value={rol} onValueChange={(val) => { if (val) setRol(val); }}>
              <SelectTrigger id="edit-user-rol">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="tecnico">Técnico</SelectItem>
                <SelectItem value="cajero">Cajero</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-user-password">
              Nueva Contraseña{" "}
              <span className="text-muted-foreground font-normal">(dejar vacío para no cambiar)</span>
            </Label>
            <Input
              id="edit-user-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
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
