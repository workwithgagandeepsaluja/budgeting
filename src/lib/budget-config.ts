export interface ExpenseItemConfig {
  key: string;
  label: string;
  defaultAmount: number;
  maxAmount: number;
  frequency?: "monthly" | "quarterly" | "yearly";
}

export interface CategoryConfig {
  key: string;
  label: string;
  type: "needs" | "wants";
  color: string;
  items: ExpenseItemConfig[];
}

export interface InvestmentTypeConfig {
  key: string;
  label: string;
  icon: string;
  color: string;
  defaultAmount: number;
  maxAmount: number;
}

export const EXPENSE_CATEGORIES: CategoryConfig[] = [
  {
    key: "commute",
    label: "Commute & Connectivity",
    type: "needs",
    color: "#3b82f6",
    items: [
      { key: "metro_fuel", label: "Delhi Metro & Scooty Fuel", defaultAmount: 5000, maxAmount: 15000 },
      { key: "broadband_mobile", label: "Broadband Wi-Fi & Mobile Plan", defaultAmount: 400, maxAmount: 3000 },
      { key: "servicing_insurance", label: "Scooty Servicing & Insurance Buffer", defaultAmount: 50, maxAmount: 5000 },
    ],
  },
  {
    key: "emis_career",
    label: "EMIs & Career Upkeep",
    type: "needs",
    color: "#22c55e",
    items: [
      { key: "emi", label: "EMI Installments", defaultAmount: 5000, maxAmount: 30000 },
      { key: "wardrobe_grooming", label: "Work Wardrobe, Grooming & Laundry", defaultAmount: 2000, maxAmount: 10000 },
      { key: "health_nutrition", label: "Health Cover & Daily Nutrition", defaultAmount: 1000, maxAmount: 10000 },
      { key: "household", label: "Household Utility Contribution", defaultAmount: 1500, maxAmount: 10000 },
    ],
  },
  {
    key: "lifestyle",
    label: "Fitness, Food & Lifestyle",
    type: "wants",
    color: "#eab308",
    items: [
      { key: "gym", label: "Gym Membership", defaultAmount: 1000, maxAmount: 5000 },
      { key: "street_food", label: "Street Food (Non-Veg & Outings)", defaultAmount: 5000, maxAmount: 15000 },
      { key: "occasional", label: "Occasional & Weekend Spending", defaultAmount: 1700, maxAmount: 10000 },
    ],
  },
];

export const INVESTMENT_TYPES: InvestmentTypeConfig[] = [
  { key: "sip", label: "SIP", icon: "📈", color: "#8b5cf6", defaultAmount: 3000, maxAmount: 50000 },
  { key: "stocks", label: "Stocks", icon: "📊", color: "#06b6d4", defaultAmount: 2000, maxAmount: 50000 },
  { key: "mutual_funds", label: "Mutual Funds", icon: "🏦", color: "#f59e0b", defaultAmount: 2000, maxAmount: 50000 },
  { key: "savings", label: "Savings Account", icon: "💰", color: "#22c55e", defaultAmount: 1500, maxAmount: 50000 },
  { key: "fd", label: "Fixed Deposit", icon: "🔒", color: "#ef4444", defaultAmount: 850, maxAmount: 50000 },
];

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonth(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1);
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
