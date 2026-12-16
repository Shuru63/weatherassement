import { PrismaClient } from "@prisma/client";

/**
 * Singleton Prisma client (SQLite).
 * Reuses a single instance across hot reloads / route invocations
 * to avoid exhausting file handles.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
