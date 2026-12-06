import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { budgets, expenseItems, investmentItems } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const month = searchParams.get("month");

  if (!month) {
    return NextResponse.json({ error: "month is required" }, { status: 400 });
  }

  const budget = await db
    .select()
    .from(budgets)
    .where(eq(budgets.month, month))
    .limit(1);

  if (budget.length === 0) {
    return NextResponse.json({ budget: null });
  }

  const expenses = await db
    .select()
    .from(expenseItems)
    .where(eq(expenseItems.budgetId, budget[0].id));

  const investments = await db
    .select()
    .from(investmentItems)
    .where(eq(investmentItems.budgetId, budget[0].id));

  return NextResponse.json({
    budget: {
      ...budget[0],
      expenses,
      investments,
    },
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { month, salary, expenses, investments } = body as {
    month: string;
    salary: number;
    expenses: { categoryKey: string; itemName: string; amount: number }[];
    investments: {
      investmentType: string;
      itemName: string;
      amount: number;
    }[];
  };

  if (!month) {
    return NextResponse.json({ error: "month is required" }, { status: 400 });
  }

  // Upsert budget
  const existing = await db
    .select()
    .from(budgets)
    .where(eq(budgets.month, month))
    .limit(1);

  let budgetId: number;

  if (existing.length > 0) {
    budgetId = existing[0].id;
    await db
      .update(budgets)
      .set({ salary, updatedAt: new Date() })
      .where(eq(budgets.id, budgetId));

    // Delete old items
    await db.delete(expenseItems).where(eq(expenseItems.budgetId, budgetId));
    await db
      .delete(investmentItems)
      .where(eq(investmentItems.budgetId, budgetId));
  } else {
    const result = await db
      .insert(budgets)
      .values({ month, salary })
      .returning({ id: budgets.id });
    budgetId = result[0].id;
  }

  // Insert expense items
  if (expenses && expenses.length > 0) {
    await db.insert(expenseItems).values(
      expenses.map((e) => ({
        budgetId,
        categoryKey: e.categoryKey,
        itemName: e.itemName,
        amount: e.amount,
      }))
    );
  }

  // Insert investment items
  if (investments && investments.length > 0) {
    await db.insert(investmentItems).values(
      investments.map((inv) => ({
        budgetId,
        investmentType: inv.investmentType,
        itemName: inv.itemName,
        amount: inv.amount,
      }))
    );
  }

  return NextResponse.json({ success: true, budgetId });
}
