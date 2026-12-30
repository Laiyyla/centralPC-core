import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import "@fastify/jwt";
import "@fastify/cookie";

import { getDb } from "@central-pc/database";
import type { roleEnum } from "@central-pc/database";
import { createServices } from "./services/index.js";

type UserPayload = {
  id: number;
  nombre: string;
  rol: (typeof roleEnum.enumValues)[number];
};

export async function createContext({ req, res }: CreateFastifyContextOptions) {
  let user: UserPayload | null = null;

  if (req.cookies?.token) {
    try {
      const payload = await req.jwtVerify({ onlyCookie: true });
      user = payload as UserPayload;
    } catch {
      user = null;
    }
  }
  const db = getDb();

  const services = createServices({ db, req, res });

  return {
    db,
    user,
    req,
    res,
    services,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
