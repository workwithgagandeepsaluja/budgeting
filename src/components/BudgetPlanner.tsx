"use client";

import { useState, useEffect, useCallback } from "react";
import {
  EXPENSE_CATEGORIES,
  INVESTMENT_TYPES,
  getCurrentMonth,
  formatMonth,
  formatCurrency,
} from "@/lib/budget-config";
import SummaryCards from "./SummaryCards";
import ExpenseCategory from "./ExpenseCategory";
import InvestmentSection from "./InvestmentSection";
import ExpenseBar from "./ExpenseBar";
import MonthSelector from "./MonthSelector";

export interface ExpenseState {
  [categoryKey: string]: { [itemKey: string]: number };
}

export interface InvestmentState {
  [typeKey: string]: number;
}

// We'll construct default states dynamically now

export default function BudgetPlanner() {
  const [expenseCategories, setExpenseCategories] = useState(EXPENSE_CATEGORIES);
  const [investmentTypes, setInvestmentTypes] = useState(INVESTMENT_TYPES);

  const [month, setMonth] = useState(getCurrentMonth());
  const [salary, setSalary] = useState(32000);
  const [expenses, setExpenses] = useState<ExpenseState>({});
  const [investments, setInvestments] = useState<InvestmentState>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saveTimeout, setSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [actualSpend, setActualSpend] = useState(0);
  const [isEditingLayout, setIsEditingLayout] = useState(false);

  useEffect(() => {
    // Generate fresh default states using the loaded categories
    const expState: ExpenseState = {};
    for (const cat of expenseCategories) {
      expState[cat.key] = {};
      for (const item of cat.items) {
        expState[cat.key][item.key] = item.defaultAmount;
      }
    }
    setExpenses(prev => ({ ...expState, ...prev })); // preserve user input

    const invState: InvestmentState = {};
    for (const inv of investmentTypes) {
      invState[inv.key] = inv.defaultAmount;
    }
    setInvestments(prev => ({ ...invState, ...prev }));
  }, [expenseCategories, investmentTypes]);

  // Calculate totals - need to factor in frequency
  const totalExpenses = expenseCategories.reduce((sum, cat) => {
    return sum + cat.items.reduce((catSum, item) => {
      let val = expenses[cat.key]?.[item.key] ?? item.defaultAmount;
      if (item.frequency === "yearly") val = val / 12;
      if (item.frequency === "quarterly") val = val / 3;
      return catSum + val;
    }, 0);
  }, 0);

  const totalInvestments = Object.values(investments).reduce(
    (sum, v) => sum + v,
    0
  );

  const surplus = salary - totalExpenses;
  const savingsRate = salary > 0 ? (totalInvestments / salary) * 100 : 0;

  // Category totals for the bar
  const categoryTotals = expenseCategories.map((cat) => ({
    key: cat.key,
    label: cat.label,
    color: cat.color,
    total: cat.items.reduce((s, item) => {
      let val = expenses[cat.key]?.[item.key] ?? item.defaultAmount;
      if (item.frequency === "yearly") val = val / 12;
      if (item.frequency === "quarterly") val = val / 3;
      return s + val;
    }, 0),
  }));

  const loadBudget = useCallback(async (m: string, currentExpenseCats = expenseCategories, currentInvTypes = investmentTypes) => {
    setLoading(true);
    try {
      // First try to load settings
      let dynamicCats = currentExpenseCats;
      let dynamicInvs = currentInvTypes;
      
      const settingsRes = await fetch("/api/settings");
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData.config) {
          dynamicCats = settingsData.config.expenseCategories;
          dynamicInvs = settingsData.config.investmentTypes;
          setExpenseCategories(dynamicCats);
          setInvestmentTypes(dynamicInvs);
        }
      }

      // Helper to generate defaults
      const getDefExp = () => {
        const state: ExpenseState = {};
        for (const cat of dynamicCats) {
          state[cat.key] = {};
          for (const item of cat.items) {
            state[cat.key][item.key] = item.defaultAmount;
          }
        }
        return state;
      };
      
      const getDefInv = () => {
        const state: InvestmentState = {};
        for (const inv of dynamicInvs) {
          state[inv.key] = inv.defaultAmount;
        }
        return state;
      };

      const res = await fetch(`/api/budget?month=${m}`);
      const data = await res.json();

      if (data.budget) {
        setSalary(data.budget.salary);

        // Rebuild expense state
        const expState = getDefExp();
        for (const exp of data.budget.expenses) {
          if (expState[exp.categoryKey]) {
            const itemKey = Object.keys(expState[exp.categoryKey]).find(
              (k) => {
                const cat = dynamicCats.find(
                  (c) => c.key === exp.categoryKey
                );
                const item = cat?.items.find((i) => i.key === k);
                return item?.label === exp.itemName || k === exp.itemName;
              }
            );
            if (itemKey) {
              expState[exp.categoryKey][itemKey] = exp.amount;
            } else {
              // fallback if layout changed but we have data
              expState[exp.categoryKey][exp.itemName] = exp.amount;
            }
          }
        }
        setExpenses(expState);

        // Rebuild investment state
        const invState = getDefInv();
        for (const inv of data.budget.investments) {
          if (inv.investmentType in invState) {
            invState[inv.investmentType] = inv.amount;
          }
        }
        setInvestments(invState);
      } else {
        // Reset to defaults for new month
        setSalary(32000);
        setExpenses(getDefExp());
        setInvestments(getDefInv());
      }

      // Fetch actual spend for this month
      const transRes = await fetch(`/api/transactions?month=${m}`);
      const transData = await transRes.json();
      if (transData.transactions) {
        const total = transData.transactions.reduce((sum: number, t: any) => sum + t.amount, 0);
        setActualSpend(total);
      } else {
        setActualSpend(0);
      }
    } catch {
      // Keep defaults on error
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadBudget(month);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]); // intentionally avoiding loadBudget as it can cause loops

  // Save Settings
  const saveLayoutSettings = async (cats: any, invs: any) => {
    try {
      await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config: { expenseCategories: cats, investmentTypes: invs }
        }),
      });
    } catch { }
  };

  // Auto-save with debounce
  const saveBudget = useCallback(async () => {
    setSaving(true);
    try {
      const expensesList: {
        categoryKey: string;
        itemName: string;
        amount: number;
      }[] = [];
      for (const cat of expenseCategories) {
        for (const item of cat.items) {
          expensesList.push({
            categoryKey: cat.key,
            itemName: item.key,
            amount: expenses[cat.key]?.[item.key] ?? 0,
          });
        }
      }

      const investmentsList = investmentTypes.map((inv) => ({
        investmentType: inv.key,
        itemName: inv.label,
        amount: investments[inv.key] ?? 0,
      }));

      await fetch("/api/budget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          salary,
          expenses: expensesList,
          investments: investmentsList,
        }),
      });
    } catch {
      // silent fail
    }
    setSaving(false);
  }, [month, salary, expenses, investments]);

  // Debounced save
  useEffect(() => {
    if (loading) return;
    if (saveTimeout) clearTimeout(saveTimeout);
    const t = setTimeout(() => {
      saveBudget();
    }, 800);
    setSaveTimeout(t);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salary, expenses, investments, loading]);

  const handleExpenseChange = (
    categoryKey: string,
    itemKey: string,
    value: number
  ) => {
    setExpenses((prev) => ({
      ...prev,
      [categoryKey]: {
        ...prev[categoryKey],
        [itemKey]: value,
      },
    }));
  };

  const handleInvestmentChange = (typeKey: string, value: number) => {
    setInvestments((prev) => ({
      ...prev,
      [typeKey]: value,
    }));
  };

  const handleMonthChange = (m: string) => {
    setMonth(m);
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 text-lg animate-pulse">
          Loading budget...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div
          className="animate-fade-in-up flex items-center justify-between mb-6"
          style={{ animationDelay: "0ms" }}
        >
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Monthly Budget
            </h1>
            <p className="text-gray-500 text-sm mt-1 flex items-center gap-3">
              Plan your finances wisely
              <button
                onClick={() => setIsEditingLayout(!isEditingLayout)}
                className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                  isEditingLayout 
                    ? "bg-blue-500/20 text-blue-400 border-blue-500/30" 
                    : "border-[#333] text-gray-400 hover:text-white"
                }`}
              >
                {isEditingLayout ? "Done Editing" : "Edit Categories"}
              </button>
            </p>
          </div>
          <div className="flex items-center gap-3">
            {saving && (
              <span className="text-xs text-gray-500 animate-pulse">
                Saving...
              </span>
            )}
            <MonthSelector month={month} onChange={handleMonthChange} />
          </div>
        </div>

        {/* Summary Cards */}
        <div
          className="animate-fade-in-up"
          style={{ animationDelay: "100ms", animationFillMode: "both" }}
        >
          <SummaryCards
            totalExpenses={totalExpenses}
            surplus={surplus}
            savingsRate={savingsRate}
            totalInvestments={totalInvestments}
            actualSpend={actualSpend}
          />
        </div>

        {/* Salary Input */}
        <div
          className="animate-fade-in-up mt-6"
          style={{ animationDelay: "200ms", animationFillMode: "both" }}
        >
          <label className="block text-sm text-gray-400 mb-2">
            Enter monthly in-hand salary (₹)
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
              ₹
            </span>
            <input
              type="number"
              value={salary}
              onChange={(e) => setSalary(Number(e.target.value) || 0)}
              className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl py-3 pl-10 pr-4 text-xl font-semibold text-white focus:outline-none focus:border-[#3a3a3a] transition-colors"
            />
          </div>
        </div>

        {/* Expense Breakdown */}
        <div
          className="animate-fade-in-up mt-8"
          style={{ animationDelay: "300ms", animationFillMode: "both" }}
        >
          <h2 className="text-lg font-semibold mb-4">Expense breakdown</h2>
          <ExpenseBar
            categories={categoryTotals}
            totalExpenses={totalExpenses}
          />
        </div>

        {/* Expense Categories */}
        <div className="mt-6 space-y-3">
          {expenseCategories.map((cat, idx) => (
            <div
              key={cat.key}
              className="animate-fade-in-up"
              style={{
                animationDelay: `${400 + idx * 100}ms`,
                animationFillMode: "both",
              }}
            >
              <ExpenseCategory
                category={cat}
                values={expenses[cat.key] || {}}
                totalExpenses={totalExpenses}
                isEditing={isEditingLayout}
                onUpdateCategory={(updated) => {
                  const newCats = [...expenseCategories];
                  const cidx = newCats.findIndex(c => c.key === cat.key);
                  newCats[cidx] = updated;
                  setExpenseCategories(newCats);
                  saveLayoutSettings(newCats, investmentTypes);
                }}
                onDeleteCategory={() => {
                  if (confirm(`Delete ${cat.label} entirely?`)) {
                    const newCats = expenseCategories.filter(c => c.key !== cat.key);
                    setExpenseCategories(newCats);
                    saveLayoutSettings(newCats, investmentTypes);
                  }
                }}
                onChange={(itemKey: string, value: number) =>
                  handleExpenseChange(cat.key, itemKey, value)
                }
              />
            </div>
          ))}
          {isEditingLayout && (
            <button
              onClick={() => {
                const newCats = [...expenseCategories, {
                  key: `cat_${Date.now()}`,
                  label: "New Category",
                  type: "needs",
                  color: "#" + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0'),
                  items: []
                } as any];
                setExpenseCategories(newCats);
                saveLayoutSettings(newCats, investmentTypes);
              }}
              className="w-full py-3 border border-dashed border-[#333] rounded-xl text-sm text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
            >
              + Add New Category Group
            </button>
          )}
        </div>

        {/* Savings & Investments */}
        <div
          className="animate-fade-in-up mt-8"
          style={{ animationDelay: "700ms", animationFillMode: "both" }}
        >
          <InvestmentSection
            investmentTypes={investmentTypes}
            investments={investments}
            totalInvestments={totalInvestments}
            surplus={surplus}
            isEditing={isEditingLayout}
            onUpdateTypes={(newTypes) => {
              setInvestmentTypes(newTypes);
              saveLayoutSettings(expenseCategories, newTypes);
            }}
            onChange={handleInvestmentChange}
          />
        </div>

        {/* Footer */}
        <div
          className="animate-fade-in-up mt-10 text-center text-gray-600 text-xs"
          style={{ animationDelay: "800ms", animationFillMode: "both" }}
        >
          <p>
            {formatMonth(month)} • All data saved automatically
          </p>
        </div>
      </div>
    </main>
  );
}
