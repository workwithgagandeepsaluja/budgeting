"use client";

import { useState } from "react";
import { INVESTMENT_TYPES, formatCurrency } from "@/lib/budget-config";

import type { InvestmentTypeConfig } from "@/lib/budget-config";

interface InvestmentSectionProps {
  investmentTypes: InvestmentTypeConfig[];
  investments: { [typeKey: string]: number };
  totalInvestments: number;
  surplus: number;
  onChange: (typeKey: string, value: number) => void;
  isEditing?: boolean;
  onUpdateTypes?: (types: InvestmentTypeConfig[]) => void;
}

export default function InvestmentSection({
  investmentTypes,
  investments,
  totalInvestments,
  surplus,
  onChange,
  isEditing,
  onUpdateTypes,
}: InvestmentSectionProps) {
  const [expanded, setExpanded] = useState(true);

  const unallocated = surplus - totalInvestments;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <span className="text-2xl">💎</span>
          Savings & Investments
        </h2>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-gray-500 hover:text-gray-300 transition-colors"
        >
          <svg
            className={`w-5 h-5 transition-transform duration-300 ${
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
        </button>
      </div>

      {/* Investment Summary Bar */}
      <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4 mb-3">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm text-gray-400">Total Invested</span>
          <span className="text-lg font-bold text-white">
            {formatCurrency(totalInvestments)}
          </span>
        </div>
        <div className="w-full h-2 bg-[#2a2a2a] rounded-full overflow-hidden flex mb-2">
          {investmentTypes.map((inv) => {
            const pct =
              totalInvestments > 0
                ? ((investments[inv.key] ?? 0) / totalInvestments) * 100
                : 0;
            if (pct <= 0) return null;
            return (
              <div
                key={inv.key}
                className="h-full transition-all duration-500 ease-out first:rounded-l-full last:rounded-r-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor: inv.color,
                }}
                title={`${inv.label}: ${pct.toFixed(1)}%`}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap gap-3 mt-2">
          {investmentTypes.map((inv) => (
            <div key={inv.key} className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: inv.color }}
              />
              <span className="text-[10px] text-gray-500">{inv.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-[#2a2a2a] flex justify-between items-center">
          <span className="text-xs text-gray-500">
            Unallocated surplus
          </span>
          <span
            className={`text-sm font-semibold ${
              unallocated >= 0 ? "text-green-400" : "text-red-400"
            }`}
          >
            {formatCurrency(unallocated)}
          </span>
        </div>
      </div>

      {/* Investment Items */}
      {expanded && (
        <div className="animate-slide-down space-y-2">
          {investmentTypes.map((inv) => {
            const val = investments[inv.key] ?? 0;
            return (
              <div
                key={inv.key}
                className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4 transition-all duration-300 hover:border-[#333] relative group"
              >
                {isEditing && (
                  <button 
                    onClick={() => onUpdateTypes?.(investmentTypes.filter(i => i.key !== inv.key))}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    ×
                  </button>
                )}
                <div className="flex items-center justify-between mb-2">
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1 mr-4">
                      <input 
                        type="text" 
                        value={inv.icon}
                        onChange={(e) => {
                          const newTypes = [...investmentTypes];
                          const idx = newTypes.findIndex(i => i.key === inv.key);
                          newTypes[idx] = { ...inv, icon: e.target.value };
                          onUpdateTypes?.(newTypes);
                        }}
                        className="bg-[#2a2a2a] text-sm text-white px-1 py-1 rounded w-8 text-center"
                      />
                      <input 
                        type="text" 
                        value={inv.label}
                        onChange={(e) => {
                          const newTypes = [...investmentTypes];
                          const idx = newTypes.findIndex(i => i.key === inv.key);
                          newTypes[idx] = { ...inv, label: e.target.value };
                          onUpdateTypes?.(newTypes);
                        }}
                        className="bg-[#2a2a2a] text-sm text-white px-2 py-1 rounded w-full"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{inv.icon}</span>
                      <span className="text-sm font-medium text-white">
                        {inv.label}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {totalInvestments > 0
                        ? (
                            (val / totalInvestments) *
                            100
                          ).toFixed(0)
                        : 0}
                      %
                    </span>
                    <div className="flex items-center gap-1 bg-[#111] rounded-lg px-2 py-1 min-w-[90px] justify-end">
                      <span className="text-gray-500 text-xs">₹</span>
                      <input
                        type="number"
                        value={val}
                        onChange={(e) =>
                          onChange(
                            inv.key,
                            Math.min(
                              Number(e.target.value) || 0,
                              inv.maxAmount
                            )
                          )
                        }
                        className="bg-transparent text-white text-sm font-medium w-16 text-right focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={inv.maxAmount}
                  step={100}
                  value={val}
                  onChange={(e) =>
                    onChange(inv.key, Number(e.target.value))
                  }
                  className="w-full"
                  style={{
                    background: `linear-gradient(to right, ${inv.color} 0%, ${
                      inv.color
                    } ${
                      (val / inv.maxAmount) * 100
                    }%, #2a2a2a ${
                      (val / inv.maxAmount) * 100
                    }%, #2a2a2a 100%)`,
                  }}
                />
              </div>
            );
          })}
          {isEditing && (
            <button
              onClick={() => {
                onUpdateTypes?.([
                  ...investmentTypes,
                  {
                    key: `inv_${Date.now()}`,
                    label: "New Saving",
                    icon: "💰",
                    color: "#" + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0'),
                    defaultAmount: 0,
                    maxAmount: 50000
                  }
                ]);
              }}
              className="mt-4 w-full py-2 border border-dashed border-[#333] rounded-lg text-xs text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
            >
              + Add Investment/Saving
            </button>
          )}
        </div>
      )}
    </div>
  );
}
