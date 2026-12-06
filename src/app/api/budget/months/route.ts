import { NextResponse } from "next/server";
import { db } from "@/db";
import { budgets } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  const allBudgets = await db
    .select({ month: budgets.month, salary: budgets.salary })
    .from(budgets)
    .orderBy(desc(budgets.month));

  return NextResponse.json({ months: allBudgets });
}
