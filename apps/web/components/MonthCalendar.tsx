"use client";

import { useState, useMemo } from "react";
import type { Event } from "@/types/event";
import EventDayModal from "./EventDayModal";

type Props = { events: Event[] };

const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];
const LONG_TERM_DAYS = 7;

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

function isLongTerm(event: Event): boolean {
  const s = new Date(toDateStr(event.start_date));
  const e = new Date(toDateStr(event.end_date));
  return Math.round((e.getTime() - s.getTime()) / 86400000) >= LONG_TERM_DAYS;
}

// ── カレンダー本体 ────────────────────────────────────────────────────────────

export default function MonthCalendar({ events }: Props) {
  const todayStr = new Date(Date.now() + 9 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
  const todayYear = parseInt(todayStr.split("-")[0]);
  const todayMonth = parseInt(todayStr.split("-")[1]) - 1;

  const [year, setYear] = useState(todayYear);
  const [month, setMonth] = useState(todayMonth);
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
  };

  const isCurrentMonth = year === todayYear && month === todayMonth;
  const firstDow = new Date(year, month, 1).getDay();
  const firstDowMon = (firstDow + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDowMon).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  // 今月に重なる長期イベント
  const monthStart = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const monthEnd = `${year}-${String(month + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;
  const longTermThisMonth = useMemo(
    () =>
      events.filter((e) => {
        if (!isLongTerm(e)) return false;
        return toDateStr(e.start_date) <= monthEnd && toDateStr(e.end_date) >= monthStart;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, year, month]
  );

  return (
    <div>
      {/* ── 長期イベントバナー ── */}
      {longTermThisMonth.length > 0 && (
        <div className="mb-3 flex items-center gap-2.5 bg-[#F0EFEB] rounded-2xl px-4 py-2.5">
          <span className="shrink-0 text-[#6B6B69]">📌</span>
          <p className="text-sm text-[#6B6B69]">
            今月は長期開催中のイベントが{" "}
            <strong className="text-[#1A1A18]">{longTermThisMonth.length}件</strong> あります
          </p>
        </div>
      )}

      {/* ── カレンダーカード ── */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.07)" }}>

        {/* 月ナビゲーション */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <button
            onClick={prevMonth}
            aria-label="前の月"
            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[#2F6F73] hover:bg-[#2F6F73]/5 rounded-xl transition-colors text-lg select-none"
          >
            ←
          </button>
          <div className="flex items-center gap-3">
            <span className="font-bold text-lg text-gray-900 tabular-nums">
              {year}年{month + 1}月
            </span>
            {!isCurrentMonth && (
              <button
                onClick={goToToday}
                className="text-xs text-[#2F6F73] border border-[#2F6F73]/30 rounded-full px-3 py-1 hover:bg-[#2F6F73]/5 transition-colors"
              >
                今月
              </button>
            )}
          </div>
          <button
            onClick={nextMonth}
            aria-label="次の月"
            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[#2F6F73] hover:bg-[#2F6F73]/5 rounded-xl transition-colors text-lg select-none"
          >
            →
          </button>
        </div>

        {/* 曜日ヘッダー */}
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-100">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`text-center text-xs font-semibold py-2.5 ${
                i === 6
                  ? "text-red-400"
                  : i === 5
                  ? "text-sky-400"
                  : "text-gray-400"
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* 日付グリッド */}
        <div className="p-3">
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (!day) {
                return (
                  <div
                    key={`empty-${i}`}
                    className="min-h-[52px] sm:min-h-[64px] rounded-xl"
                  />
                );
              }

              const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayEvents = getEventsForDate(events, dateStr);
              const regular = dayEvents.filter((e) => !isLongTerm(e));
              const longTerm = dayEvents.filter((e) => isLongTerm(e));
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === modalDate;
              const dow = (firstDowMon + day - 1) % 7;
              const isSun = dow === 6;
              const isSat = dow === 5;

              return (
                <div
                  key={day}
                  onClick={() => setModalDate(dateStr)}
                  className={`min-h-[52px] sm:min-h-[64px] rounded-xl p-2 cursor-pointer transition-all select-none ${
                    isSelected
                      ? "bg-[#2F6F73] shadow-sm"
                      : isToday
                      ? "bg-[#2F6F73]/8 ring-1 ring-[#2F6F73]/30"
                      : "hover:bg-gray-50"
                  }`}
                >
                  {/* 日付数字 */}
                  <p
                    className={`text-sm font-bold leading-none mb-1.5 ${
                      isSelected
                        ? "text-white"
                        : isToday
                        ? "text-[#2F6F73]"
                        : isSun
                        ? "text-red-400"
                        : isSat
                        ? "text-sky-500"
                        : "text-gray-800"
                    }`}
                  >
                    {day}
                    {isToday && !isSelected && (
                      <span className="ml-1 text-[7px] align-middle font-bold text-white bg-[#2F6F73] rounded-full px-1 py-0.5">
                        今日
                      </span>
                    )}
                  </p>

                  {/* イベントドット（全て同色） */}
                  {dayEvents.length > 0 && (
                    <div className="flex flex-wrap gap-[3px] items-center">
                      {dayEvents.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`w-[6px] h-[6px] rounded-full shrink-0 ${
                            isSelected ? "bg-white/80" : "bg-[#2F6F73]"
                          }`}
                        />
                      ))}
                      {dayEvents.length > 3 && (
                        <span
                          className={`text-[8px] font-bold ${
                            isSelected ? "text-white/70" : "text-[#2F6F73]"
                          }`}
                        >
                          +{dayEvents.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* フッター：ナビ */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
          <button
            onClick={prevMonth}
            className="text-sm text-[#2F6F73] hover:text-[#245a5e] font-medium transition-colors"
          >
            ← 前の月
          </button>
          <button
            onClick={nextMonth}
            className="text-sm text-[#2F6F73] hover:text-[#245a5e] font-medium transition-colors"
          >
            次の月 →
          </button>
        </div>
      </div>

      {modalDate && (
        <EventDayModal
          date={modalDate}
          events={getEventsForDate(events, modalDate)}
          onClose={() => setModalDate(null)}
        />
      )}
    </div>
  );
}
