"use client";

interface BarSegment {
  key: string;
  label: string;
  color: string;
  total: number;
}

interface ExpenseBarProps {
  categories: BarSegment[];
  totalExpenses: number;
}

export default function ExpenseBar({
  categories,
  totalExpenses,
}: ExpenseBarProps) {
  if (totalExpenses === 0) {
    return (
      <div className="w-full h-3 bg-[#1a1a1a] rounded-full overflow-hidden" />
    );
  }

  return (
    <div className="w-full h-3 bg-[#1a1a1a] rounded-full overflow-hidden flex">
      {categories.map((cat) => {
        const pct = (cat.total / totalExpenses) * 100;
        if (pct <= 0) return null;
        return (
          <div
            key={cat.key}
            className="h-full transition-all duration-500 ease-out first:rounded-l-full last:rounded-r-full"
            style={{
              width: `${pct}%`,
              backgroundColor: cat.color,
            }}
            title={`${cat.label}: ${pct.toFixed(1)}%`}
          />
        );
      })}
    </div>
  );
}
