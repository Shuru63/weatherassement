import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbOk = false;
  try { await prisma.$queryRaw`SELECT 1`; dbOk = true; } catch {}
  return Response.json({
    ok: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    services: { database: dbOk ? "connected" : "unavailable", openMeteo: "available" },
    version: "1.0.0",
  });
}
