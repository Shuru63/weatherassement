import { NextRequest, NextResponse } from "next/server";
import { PREDEFINED_LOCATIONS } from "@/types/weather.types";
import { createLocationSchema } from "@/schemas/weather.schema";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    let saved: typeof PREDEFINED_LOCATIONS = [];
    try {
      const rows = await prisma.savedLocation.findMany({ orderBy: { createdAt: "asc" } });
      saved = rows.map((r) => ({
        id: `saved-${r.id}`, name: r.name, country: r.country ?? undefined,
        latitude: r.latitude, longitude: r.longitude, timezone: r.timezone, isCustom: true,
      }));
    } catch { /* SQLite unavailable — return predefined only */ }
    return NextResponse.json({ success: true, data: [...PREDEFINED_LOCATIONS, ...saved], error: null });
  } catch {
    return NextResponse.json({ success: true, data: PREDEFINED_LOCATIONS, error: null });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createLocationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, data: null, error: { code: "VALIDATION_ERROR", message: parsed.error.issues.map((i) => i.message).join("; ") } }, { status: 400 });
    }
    try {
      const row = await prisma.savedLocation.create({ data: parsed.data });
      return NextResponse.json({ success: true, data: { id: `saved-${row.id}`, ...parsed.data, isCustom: true }, error: null }, { status: 201 });
    } catch {
      // DB unavailable — return ephemeral location
      return NextResponse.json({ success: true, data: { id: `ephemeral-${Date.now()}`, ...parsed.data, isCustom: true }, error: null }, { status: 201 });
    }
  } catch {
    return NextResponse.json({ success: false, data: null, error: { code: "INTERNAL_ERROR", message: "Failed to save location" } }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id || !id.startsWith("saved-")) {
      return NextResponse.json({ success: false, data: null, error: { code: "VALIDATION_ERROR", message: "Invalid location id" } }, { status: 400 });
    }
    const numericId = parseInt(id.replace("saved-", ""), 10);
    try { await prisma.savedLocation.delete({ where: { id: numericId } }); } catch {}
    return NextResponse.json({ success: true, data: { deleted: id }, error: null });
  } catch {
    return NextResponse.json({ success: false, data: null, error: { code: "INTERNAL_ERROR", message: "Failed to delete location" } }, { status: 500 });
  }
}
