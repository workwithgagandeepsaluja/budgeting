"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/budget-config";
import type { CategoryConfig } from "@/lib/budget-config";

import type { ExpenseItemConfig } from "@/lib/budget-config";

interface ExpenseCategoryProps {
  category: CategoryConfig;
  values: { [itemKey: string]: number };
  totalExpenses: number;
  onChange: (itemKey: string, value: number) => void;
  isEditing?: boolean;
  onUpdateCategory?: (updated: CategoryConfig) => void;
  onDeleteCategory?: () => void;
}

export default function ExpenseCategory({
  category,
  values,
  totalExpenses,
  onChange,
  isEditing,
  onUpdateCategory,
  onDeleteCategory,
}: ExpenseCategoryProps) {
  const [expanded, setExpanded] = useState(false);

  // Calculate monthly equivalent for total
  const categoryTotal = category.items.reduce((sum, item) => {
    let val = values[item.key] ?? item.defaultAmount;
    if (item.frequency === "yearly") val = val / 12;
    if (item.frequency === "quarterly") val = val / 3;
    return sum + val;
  }, 0);
  const percentage =
    totalExpenses > 0 ? ((categoryTotal / totalExpenses) * 100).toFixed(0) : "0";

  return (
    <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] overflow-hidden transition-all duration-300 hover:border-[#333]">
      {/* Category Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3.5 cursor-pointer"
      >
        <div className="flex items-center gap-3 w-1/2">
          <span
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: category.color }}
          />
          {isEditing ? (
            <input 
              type="text" 
              value={category.label}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onUpdateCategory?.({ ...category, label: e.target.value })}
              className="bg-[#2a2a2a] text-sm text-white px-2 py-1 rounded w-full"
            />
          ) : (
            <span className="font-medium text-sm text-white truncate">
              {category.label}{" "}
              <span className="text-gray-500">
                ({category.type === "needs" ? "Needs" : "Wants"})
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">{percentage}%</span>
          <span className="text-sm font-bold text-white">
            {formatCurrency(categoryTotal)}
          </span>
          {isEditing && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteCategory?.();
              }}
              className="text-red-500 text-xs px-2 py-1 rounded bg-red-500/10 hover:bg-red-500/20 mr-2"
            >
              Delete Group
            </button>
          )}
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${
              expanded ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {/* Expandable Items */}
      {expanded && (
        <div className="animate-slide-down px-4 pb-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
            {category.items.map((item) => {
              const val = values[item.key] ?? item.defaultAmount;
              let monthlyEquiv = val;
              if (item.frequency === "yearly") monthlyEquiv = val / 12;
              if (item.frequency === "quarterly") monthlyEquiv = val / 3;

              return (
                <div key={item.key} className="relative group">
                  {isEditing && (
                    <button 
                      onClick={() => onUpdateCategory?.({
                        ...category,
                        items: category.items.filter((i) => i.key !== item.key)
                      })}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    >
                      ×
                    </button>
                  )}
                  <div className="flex items-center justify-between mb-1.5">
                    {isEditing ? (
                      <div className="flex gap-2 w-full">
                        <input 
                          type="text" 
                          value={item.label}
                          onChange={(e) => {
                            const newItems = [...category.items];
                            const idx = newItems.findIndex(i => i.key === item.key);
                            newItems[idx] = { ...item, label: e.target.value };
                            onUpdateCategory?.({ ...category, items: newItems });
                          }}
                          className="bg-[#2a2a2a] text-xs text-white px-2 py-1 rounded w-full"
                        />
                        <select
                          value={item.frequency || "monthly"}
                          onChange={(e) => {
                            const newItems = [...category.items];
                            const idx = newItems.findIndex(i => i.key === item.key);
                            newItems[idx] = { ...item, frequency: e.target.value as any };
                            onUpdateCategory?.({ ...category, items: newItems });
                          }}
                          className="bg-[#2a2a2a] text-xs text-white px-2 py-1 rounded"
                        >
                          <option value="monthly">Monthly</option>
                          <option value="quarterly">Quarterly</option>
                          <option value="yearly">Yearly</option>
                        </select>
                      </div>
                    ) : (
                      <label className="text-xs text-gray-400 truncate pr-2 flex items-center gap-2">
                        {item.label}
                        {item.frequency && item.frequency !== "monthly" && (
                          <span className="bg-[#2a2a2a] text-[9px] px-1.5 py-0.5 rounded text-gray-400 uppercase">
                            {item.frequency}
                          </span>
                        )}
                      </label>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={item.maxAmount}
                      step={50}
                      value={val}
                      onChange={(e) =>
                        onChange(item.key, Number(e.target.value))
                      }
                      className="flex-1"
                      style={{
                        background: `linear-gradient(to right, ${category.color} 0%, ${category.color} ${
                          (val / item.maxAmount) * 100
                        }%, #2a2a2a ${
                          (val / item.maxAmount) * 100
                        }%, #2a2a2a 100%)`,
                      }}
                    />
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1 bg-[#111] rounded-lg px-2 py-1 min-w-[80px] justify-end">
                        <span className="text-gray-500 text-xs">₹</span>
                        <input
                          type="number"
                          value={val}
                          onChange={(e) =>
                            onChange(
                              item.key,
                              Math.min(Number(e.target.value) || 0, item.maxAmount)
                            )
                          }
                          className="bg-transparent text-white text-sm font-medium w-14 text-right focus:outline-none"
                        />
                      </div>
                      {item.frequency && item.frequency !== "monthly" && (
                        <span className="text-[10px] text-gray-500 mt-1">
                          ~₹{Math.round(monthlyEquiv)}/mo
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {isEditing && (
            <button
              onClick={() => {
                onUpdateCategory?.({
                  ...category,
                  items: [
                    ...category.items,
                    {
                      key: `item_${Date.now()}`,
                      label: "New Item",
                      defaultAmount: 1000,
                      maxAmount: 10000,
                      frequency: "monthly",
                    }
                  ]
                });
              }}
              className="mt-4 w-full py-2 border border-dashed border-[#333] rounded-lg text-xs text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
            >
              + Add Item to {category.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
