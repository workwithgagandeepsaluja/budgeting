"use client";

import { useState, useRef, useEffect } from "react";
import { formatMonth } from "@/lib/budget-config";

interface MonthSelectorProps {
  month: string;
  onChange: (month: string) => void;
}

function getMonthOptions(): string[] {
  const months: string[] = [];
  const now = new Date();
  // Show 12 months back and 3 months forward
  for (let i = -12; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i);
    months.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    );
  }
  return months;
}

export default function MonthSelector({ month, onChange }: MonthSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const months = getMonthOptions();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-1.5 text-sm text-white hover:border-[#3a3a3a] transition-colors flex items-center gap-2"
      >
        <svg
          className="w-4 h-4 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        {formatMonth(month)}
        <svg
          className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${
            open ? "rotate-180" : ""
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

      {open && (
        <div className="animate-scale-in absolute right-0 top-full mt-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl shadow-2xl py-2 min-w-[180px] z-50 max-h-[300px] overflow-y-auto">
          {months.map((m) => (
            <button
              key={m}
              onClick={() => {
                onChange(m);
                setOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                m === month
                  ? "text-white bg-[#2a2a2a]"
                  : "text-gray-400 hover:text-white hover:bg-[#222]"
              }`}
            >
              {formatMonth(m)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
