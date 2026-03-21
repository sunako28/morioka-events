"use client";

import { useState } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";
import EventDayModal from "./EventDayModal";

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

// カレンダーセルでの長期イベント判定閾値（この日数以上を長期扱い）
const CELL_LONG_TERM_DAYS = 7;

function isCellLongTerm(event: Event): boolean {
  const s = new Date(toDateStr(event.start_date));
  const e = new Date(toDateStr(event.end_date));
  const days = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return days >= CELL_LONG_TERM_DAYS;
}

function MonthNav({
  label,
  onPrev,
  onNext,
  showTodayBtn,
  onToday,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  showTodayBtn: boolean;
  onToday: () => void;
}) {
  return (
    <div className="flex items-center justify-between py-5 px-1">
      <button
        onClick={onPrev}
        aria-label="前の月"
        className="w-10 h-10 flex items-center justify-center text-blue-950 hover:text-blue-600 hover:bg-white rounded-xl transition-colors text-xl select-none"
      >
        ←
      </button>

      <div className="flex items-center gap-3">
        <span className="text-blue-950 font-bold text-2xl tracking-[0.18em] tabular-nums">
          {label}
        </span>
        {showTodayBtn && (
          <button
            onClick={onToday}
            className="text-xs text-blue-700 border border-blue-300 rounded-full px-3 py-1 hover:bg-blue-50 transition-colors"
          >
            今日
          </button>
        )}
      </div>

      <button
        onClick={onNext}
        aria-label="次の月"
        className="w-10 h-10 flex items-center justify-center text-blue-950 hover:text-blue-600 hover:bg-white rounded-xl transition-colors text-xl select-none"
      >
        →
      </button>
    </div>
  );
}

export default function MonthCalendar({ events }: Props) {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();

  const [year, setYear] = useState(todayYear);
  const [month, setMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [modalDate, setModalDate] = useState<string | null>(null);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };
  const goToToday = () => {
    setYear(todayYear);
    setMonth(todayMonth);
    setSelectedDate(todayStr);
    setModalDate(todayStr);
  };

  const isCurrentMonth = year === todayYear && month === todayMonth;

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
  const modalEvents = modalDate ? getEventsForDate(events, modalDate) : [];

  return (
    <div>
      {/* ── Modal ── */}
      {modalDate && (
        <EventDayModal
          date={modalDate}
          events={modalEvents}
          onClose={() => setModalDate(null)}
        />
      )}

      {/* ── Calendar container ── */}
      <div className="bg-gray-100 rounded-3xl px-5 pt-2 pb-6">
        <MonthNav
          label={monthLabel}
          onPrev={prevMonth}
          onNext={nextMonth}
          showTodayBtn={!isCurrentMonth}
          onToday={goToToday}
        />

        {/* Weekday headers */}
        <div className="grid grid-cols-7 mb-2">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`text-center text-xs font-semibold py-2 ${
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
                  className="rounded-xl bg-white/30 min-h-[140px]"
                />
              );
            }

            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayEvents = getEventsForDate(events, dateStr);
            const cellRegular = dayEvents.filter((e) => !isCellLongTerm(e));
            const cellLongTerm = dayEvents.filter((e) => isCellLongTerm(e));
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const dow = (firstDowMon + day - 1) % 7;
            const isSun = dow === 6;

            return (
              <div
                key={day}
                onClick={() => {
                  setSelectedDate(dateStr);
                  setModalDate(dateStr);
                }}
                className={`rounded-xl p-3 min-h-[140px] cursor-pointer transition-all ${
                  isSelected
                    ? "bg-white ring-2 ring-blue-500 ring-offset-1"
                    : isToday
                    ? "bg-blue-50 hover:shadow-md"
                    : "bg-white hover:shadow-md"
                }`}
              >
                {/* Day number */}
                <div className="flex items-center gap-1 mb-2">
                  <p
                    className={`text-base font-bold leading-none ${
                      isToday
                        ? "text-blue-600"
                        : isSun
                        ? "text-red-500"
                        : "text-blue-950"
                    }`}
                  >
                    {String(day).padStart(2, "0")}
                  </p>
                  {isToday && (
                    <span className="text-[9px] font-bold text-white bg-blue-500 rounded-full px-1.5 py-0.5 leading-none">
                      今日
                    </span>
                  )}
                </div>

                {/* Events in cell */}
                <div className="space-y-1.5">
                  {/* 通常イベント（7日未満）: タイトル表示、最大3件 */}
                  {cellRegular.slice(0, 3).map((event) => (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="block group"
                    >
                      <p className="text-xs leading-snug text-gray-700 line-clamp-2 group-hover:text-blue-700 transition-colors">
                        {event.title}
                      </p>
                      {event.category && (
                        <p className="text-[10px] text-gray-400">{event.category}</p>
                      )}
                    </Link>
                  ))}
                  {cellRegular.length > 3 && (
                    <p className="text-[10px] text-blue-500 font-medium">
                      他 {cellRegular.length - 3} 件
                    </p>
                  )}
                  {/* 長期イベント（7日以上）: 件数サマリーのみ */}
                  {cellLongTerm.length > 0 && (
                    <p className="text-[10px] text-amber-600 font-medium">
                      {cellLongTerm.length === 1
                        ? "長期イベントあり"
                        : `長期イベント ${cellLongTerm.length}件`}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <MonthNav
          label={monthLabel}
          onPrev={prevMonth}
          onNext={nextMonth}
          showTodayBtn={!isCurrentMonth}
          onToday={goToToday}
        />
      </div>

      {/* ── Hint ── */}
      <p className="mt-4 text-center text-sm text-gray-400">
        日付をクリックすると、その日のイベントを確認できます
      </p>
    </div>
  );
}
