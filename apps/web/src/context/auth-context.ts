import { createContext, useContext } from "react";
import type { UserRol } from "@central-pc/schemas";

interface AuthUser {
  id: number;
  nombre: string;
  rol: UserRol;
}

interface AuthContextValue {
  user: AuthUser | undefined;
}

export const AuthContext = createContext<AuthContextValue>({ user: undefined });

export function useAuthUser() {
  return useContext(AuthContext);
}
