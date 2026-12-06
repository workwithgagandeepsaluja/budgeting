"use client";

import { formatCurrency } from "@/lib/budget-config";

interface SummaryCardsProps {
  totalExpenses: number;
  surplus: number;
  savingsRate: number;
  totalInvestments: number;
}

interface SummaryCardsProps {
  totalExpenses: number;
  surplus: number;
  savingsRate: number;
  totalInvestments: number;
  actualSpend?: number;
}

export default function SummaryCards({
  totalExpenses,
  surplus,
  savingsRate,
  totalInvestments,
  actualSpend = 0,
}: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a] transition-all duration-300 hover:border-[#3a3a3a]">
        <div className="flex justify-between items-start">
          <p className="text-[10px] uppercase tracking-wider text-gray-500 leading-tight">
            Planned Expenses
            <br />
            <span className="text-gray-600">(Needs + Wants)</span>
          </p>
        </div>
        <p className="text-xl font-bold mt-2 text-white transition-all duration-300">
          {formatCurrency(totalExpenses)}
        </p>
      </div>

      <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a] transition-all duration-300 hover:border-[#3a3a3a] relative overflow-hidden">
        <div className="flex justify-between items-start relative z-10">
          <p className="text-[10px] uppercase tracking-wider text-blue-400 leading-tight">
            Actual Spent
            <br />
            <span className="text-gray-600">(So far this month)</span>
          </p>
        </div>
        <p className="text-xl font-bold mt-2 text-white transition-all duration-300 relative z-10">
          {formatCurrency(actualSpend)}
        </p>
        {/* Progress bar background */}
        <div 
          className="absolute bottom-0 left-0 h-1 bg-blue-500/50 transition-all duration-500" 
          style={{ width: `${Math.min((actualSpend / (totalExpenses || 1)) * 100, 100)}%` }}
        />
      </div>

      <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a] transition-all duration-300 hover:border-[#3a3a3a]">
        <p className="text-[10px] uppercase tracking-wider text-gray-500 leading-tight">
          Monthly surplus
          <br />
          <span className="text-gray-600">(Savings & SIP pool)</span>
        </p>
        <p
          className={`text-xl font-bold mt-2 transition-all duration-300 ${
            surplus >= 0 ? "text-white" : "text-red-400"
          }`}
        >
          {formatCurrency(surplus)}
        </p>
      </div>

      <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a] transition-all duration-300 hover:border-[#3a3a3a]">
        <p className="text-[10px] uppercase tracking-wider text-gray-500 leading-tight">
          Savings &<br />
          investment rate
        </p>
        <p
          className={`text-xl font-bold mt-2 transition-all duration-300 ${
            savingsRate >= 20
              ? "text-green-400"
              : savingsRate >= 10
              ? "text-yellow-400"
              : "text-red-400"
          }`}
        >
          {savingsRate.toFixed(0)}%
        </p>
        <p className="text-[10px] text-gray-600 mt-0.5">
          {formatCurrency(totalInvestments)} invested
        </p>
      </div>
    </div>
  );
}
