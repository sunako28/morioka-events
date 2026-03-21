"use client";

import { useState, useMemo } from "react";
import type { Event } from "@/types/event";

type Props = {
  events: Event[];
  selectedDate: string;
  onSelect: (date: string) => void;
};

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function toDateStr(iso: string) {
  return iso.split("T")[0];
}

export default function Calendar({ events, selectedDate, onSelect }: Props) {
  const today = new Date().toISOString().split("T")[0];

  const [year, setYear] = useState(() => {
    const d = new Date(selectedDate);
    return d.getFullYear();
  });
  const [month, setMonth] = useState(() => {
    const d = new Date(selectedDate);
    return d.getMonth();
  });

  const eventDates = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      const start = new Date(toDateStr(e.start_date));
      const end = new Date(toDateStr(e.end_date));
      const cur = new Date(start);
      let count = 0;
      while (cur <= end && count < 366) {
        set.add(cur.toISOString().split("T")[0]);
        cur.setDate(cur.getDate() + 1);
        count++;
      }
    });
    return set;
  }, [events]);

  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      {/* 月ナビ */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={prevMonth}
          className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors text-lg leading-none"
          aria-label="前の月"
        >
          ‹
        </button>
        <span className="text-sm font-semibold text-gray-700 tracking-wide">
          {year}年{month + 1}月
        </span>
        <button
          onClick={nextMonth}
          className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors text-lg leading-none"
          aria-label="次の月"
        >
          ›
        </button>
      </div>

      {/* 曜日ヘッダー */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map((w, i) => (
          <div
            key={w}
            className={`text-center text-xs py-1 font-medium ${
              i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-gray-400"
            }`}
          >
            {w}
          </div>
        ))}
      </div>

      {/* 日付グリッド */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} />;

          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === today;
          const hasEvent = eventDates.has(dateStr);
          const dow = (firstDow + day - 1) % 7;

          return (
            <button
              key={day}
              onClick={() => onSelect(dateStr)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-lg text-sm transition-colors ${
                isSelected
                  ? "bg-green-600 text-white font-semibold"
                  : isToday
                  ? "bg-green-50 text-green-800 font-medium"
                  : dow === 0
                  ? "text-red-400 hover:bg-gray-50"
                  : dow === 6
                  ? "text-blue-400 hover:bg-gray-50"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <span>{day}</span>
              {hasEvent && (
                <span
                  className={`w-1 h-1 rounded-full mt-0.5 ${
                    isSelected ? "bg-white/70" : "bg-green-400"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* 凡例 */}
      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-1.5 text-xs text-gray-400">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
        イベントあり
      </div>
    </div>
  );
}
