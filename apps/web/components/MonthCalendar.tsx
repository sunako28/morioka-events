"use client";

import { useState } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";

type Props = { events: Event[] };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toDateStr(iso: string) {
  return iso.split("T")[0];
}

function getEventsForDate(events: Event[], dateStr: string): Event[] {
  return events.filter((e) => {
    const start = toDateStr(e.start_date);
    const end = toDateStr(e.end_date);
    return start <= dateStr && dateStr <= end;
  });
}

function formatDisplayDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${weekdays[d.getDay()]}）`;
}

function formatDateRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  const fmt = (d: Date) =>
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  if (s.toDateString() === e.toDateString()) return fmt(s);
  return `${fmt(s)} 〜 ${fmt(e)}`;
}

function MonthNav({
  label,
  onPrev,
  onNext,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-center gap-10 py-5">
      <button
        onClick={onPrev}
        aria-label="前の月"
        className="w-8 h-8 flex items-center justify-center text-blue-950 hover:text-blue-600 transition-colors text-xl select-none"
      >
        ←
      </button>
      <span className="text-blue-950 font-bold text-2xl tracking-[0.18em] tabular-nums">
        {label}
      </span>
      <button
        onClick={onNext}
        aria-label="次の月"
        className="w-8 h-8 flex items-center justify-center text-blue-950 hover:text-blue-600 transition-colors text-xl select-none"
      >
        →
      </button>
    </div>
  );
}

export default function MonthCalendar({ events }: Props) {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  // Monday-first offset
  const firstDow = new Date(year, month, 1).getDay(); // 0=Sun
  const firstDowMon = (firstDow + 6) % 7;            // 0=Mon … 6=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDowMon).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = `${String(month + 1).padStart(2, "0")}.${year}`;
  const selectedDayEvents = getEventsForDate(events, selectedDate);

  return (
    <div>
      {/* ── Calendar container ── */}
      <div className="bg-gray-100 rounded-3xl px-5 pt-2 pb-5">
        <MonthNav label={monthLabel} onPrev={prevMonth} onNext={nextMonth} />

        {/* Weekday headers */}
        <div className="grid grid-cols-7 mb-1.5">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`text-center text-xs font-medium py-2 ${
                i === 6 ? "text-red-500" : "text-gray-400"
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, i) => {
            if (!day) {
              return (
                <div
                  key={`empty-${i}`}
                  className="rounded-xl bg-white/30 min-h-[130px]"
                />
              );
            }

            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayEvents = getEventsForDate(events, dateStr);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const dow = (firstDowMon + day - 1) % 7;
            const isSun = dow === 6;

            return (
              <div
                key={day}
                onClick={() => setSelectedDate(dateStr)}
                className={`bg-white rounded-xl p-2.5 min-h-[130px] cursor-pointer transition-all ${
                  isSelected
                    ? "ring-2 ring-blue-500 ring-offset-1"
                    : "hover:shadow-md"
                }`}
              >
                {/* Day number */}
                <p
                  className={`text-sm font-bold leading-none mb-2 ${
                    isToday
                      ? "text-blue-500"
                      : isSun
                      ? "text-red-500"
                      : "text-blue-950"
                  }`}
                >
                  {String(day).padStart(2, "0")}
                </p>

                {/* Events in cell */}
                <div className="space-y-1.5">
                  {dayEvents.slice(0, 3).map((event) => (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="block group"
                    >
                      <p className="text-[11px] leading-snug text-gray-700 line-clamp-2 group-hover:text-blue-700 transition-colors">
                        {event.title}
                      </p>
                      {event.category && (
                        <p className="text-[10px] text-gray-400">{event.category}</p>
                      )}
                    </Link>
                  ))}
                  {dayEvents.length > 3 && (
                    <p className="text-[10px] text-blue-400">
                      他 {dayEvents.length - 3} 件
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <MonthNav label={monthLabel} onPrev={prevMonth} onNext={nextMonth} />
      </div>

      {/* ── Selected day events ── */}
      <div className="mt-10">
        <div className="flex items-baseline gap-3 mb-5 pb-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-blue-950">
            {formatDisplayDate(selectedDate)}
          </h2>
          <span className="text-sm text-gray-400">
            {selectedDayEvents.length > 0
              ? `${selectedDayEvents.length} 件`
              : "イベントなし"}
          </span>
        </div>

        {selectedDayEvents.length === 0 ? (
          <div className="py-14 text-center text-sm text-gray-400 bg-gray-50 rounded-2xl">
            この日に開催しているイベントはありません
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {selectedDayEvents.map((event) => (
              <div
                key={event.id}
                className="bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all flex flex-col"
              >
                <Link href={`/events/${event.id}`} className="block p-5 flex-1">
                  {event.category && (
                    <span className="inline-block text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2.5 py-0.5 mb-3">
                      {event.category}
                    </span>
                  )}
                  <h3 className="text-sm font-bold text-gray-900 leading-snug mb-3">
                    {event.title}
                  </h3>
                  <div className="space-y-1.5 text-xs">
                    <p>
                      <span className="text-gray-400 mr-1.5">日程</span>
                      <span className="text-gray-700">
                        {formatDateRange(event.start_date, event.end_date)}
                      </span>
                    </p>
                    {event.venue && (
                      <p>
                        <span className="text-gray-400 mr-1.5">会場</span>
                        <span className="text-gray-700">{event.venue}</span>
                      </p>
                    )}
                  </div>
                </Link>
                {event.source_url && (
                  <div className="px-5 pb-4 pt-3 border-t border-gray-100">
                    <a
                      href={event.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-center text-xs text-blue-700 border border-blue-200 rounded-lg px-3 py-2 hover:bg-blue-50 transition-colors"
                    >
                      公式サイトで見る
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
