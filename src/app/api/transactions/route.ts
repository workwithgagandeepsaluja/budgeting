import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const month = searchParams.get("month");

  if (!month) {
    return NextResponse.json({ error: "month is required" }, { status: 400 });
  }

  const data = await db
    .select()
    .from(transactions)
    .where(eq(transactions.month, month))
    .orderBy(desc(transactions.date));

  return NextResponse.json({ transactions: data });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, categoryKey, description } = body;

    if (!amount || !categoryKey) {
      return NextResponse.json(
        { error: "amount and categoryKey are required" },
        { status: 400 }
      );
    }

    // Get current month in YYYY-MM format
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    await db.insert(transactions).values({
      month,
      amount: Number(amount),
      categoryKey,
      description: description || "Quick add via iPhone",
      date: new Date(),
    });

    return NextResponse.json({ success: true, message: "Transaction added!" });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to add transaction" },
      { status: 500 }
    );
  }
}
