import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const settings = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.id, 1))
    .limit(1);

  if (settings.length > 0) {
    return NextResponse.json({ config: JSON.parse(settings[0].config) });
  }
  
  return NextResponse.json({ config: null });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  const existing = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.id, 1))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(userSettings)
      .set({ config: JSON.stringify(body.config) })
      .where(eq(userSettings.id, 1));
  } else {
    await db.insert(userSettings).values({
      id: 1,
      config: JSON.stringify(body.config),
    });
  }

  return NextResponse.json({ success: true });
}
