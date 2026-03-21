"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";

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

function formatDateRange(startIso: string, endIso: string): string {
  const [sy, sm, sd] = startIso.split("T")[0].split("-").map(Number);
  const [ey, em, ed] = endIso.split("T")[0].split("-").map(Number);
  const s = new Date(sy, sm - 1, sd);
  const e = new Date(ey, em - 1, ed);
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const fmt = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`;
  return startIso.split("T")[0] === endIso.split("T")[0]
    ? fmt(s)
    : `${fmt(s)} 〜 ${fmt(e)}`;
}

// ── 選択日のイベントパネル ───────────────────────────────────────────────────

function DayPanel({ date, events }: { date: string; events: Event[] }) {
  const [y, m, d] = date.split("-").map(Number);
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const label = `${m}月${d}日（${WD[new Date(y, m - 1, d).getDay()]}）`;

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-[3px] h-5 rounded-full bg-[#2D6A4F] inline-block shrink-0" />
        <h3 className="text-base font-bold text-gray-900">{label}のイベント</h3>
        <span className="text-sm text-gray-400">{events.length}件</span>
      </div>

      {events.length === 0 ? (
        <div className="py-12 text-center bg-white rounded-2xl border border-gray-100">
          <p className="text-sm text-gray-400">この日のイベントはありません</p>
          <p className="text-xs text-gray-300 mt-1">別の日を選んでみてください</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {events.map((event) => {
            const long = isLongTerm(event);
            const officialUrl = event.detail_url ?? event.source_url;
            return (
              <div
                key={event.id}
                className="bg-white border border-gray-100 rounded-2xl p-4 hover:border-[#2D6A4F]/30 hover:shadow-sm transition-all flex flex-col"
              >
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {long && (
                    <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 font-medium">
                      長期開催中
                    </span>
                  )}
                  {event.category && (
                    <span className="text-[10px] text-[#2D6A4F] bg-[#2D6A4F]/10 border border-[#2D6A4F]/20 rounded-full px-2 py-0.5">
                      {event.category}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-gray-900 leading-snug mb-2 flex-1">
                  {event.title}
                </p>
                <div className="space-y-0.5 text-xs text-gray-500 mb-3">
                  <p>{formatDateRange(event.start_date, event.end_date)}</p>
                  {event.venue && <p>{event.venue}</p>}
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/events/${event.id}`}
                    className="flex-1 text-center text-xs font-medium text-white bg-[#2D6A4F] rounded-lg px-3 py-2 hover:bg-[#1f4d39] transition-colors"
                  >
                    詳細を見る
                  </Link>
                  {officialUrl && (
                    <a
                      href={officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center text-xs text-[#2D6A4F] border border-[#2D6A4F]/30 rounded-lg px-3 py-2 hover:bg-[#2D6A4F]/5 transition-colors"
                    >
                      公式サイト
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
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
  const [selectedDate, setSelectedDate] = useState(todayStr);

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

  const selectedEvents = getEventsForDate(events, selectedDate);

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
        <div className="mb-3 flex items-center gap-2.5 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-2.5">
          <span className="text-amber-400 shrink-0">📌</span>
          <p className="text-sm text-amber-800">
            今月は長期開催中のイベントが{" "}
            <strong>{longTermThisMonth.length}件</strong> あります
          </p>
        </div>
      )}

      {/* ── カレンダーカード ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

        {/* 月ナビゲーション */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <button
            onClick={prevMonth}
            aria-label="前の月"
            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[#2D6A4F] hover:bg-[#2D6A4F]/5 rounded-xl transition-colors text-lg select-none"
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
                className="text-xs text-[#2D6A4F] border border-[#2D6A4F]/30 rounded-full px-3 py-1 hover:bg-[#2D6A4F]/5 transition-colors"
              >
                今月
              </button>
            )}
          </div>
          <button
            onClick={nextMonth}
            aria-label="次の月"
            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-[#2D6A4F] hover:bg-[#2D6A4F]/5 rounded-xl transition-colors text-lg select-none"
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
              const isSelected = dateStr === selectedDate;
              const dow = (firstDowMon + day - 1) % 7;
              const isSun = dow === 6;
              const isSat = dow === 5;

              return (
                <div
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`min-h-[52px] sm:min-h-[64px] rounded-xl p-2 cursor-pointer transition-all select-none ${
                    isSelected
                      ? "bg-[#2D6A4F] shadow-sm"
                      : isToday
                      ? "bg-[#2D6A4F]/8 ring-1 ring-[#2D6A4F]/30"
                      : "hover:bg-gray-50"
                  }`}
                >
                  {/* 日付数字 */}
                  <p
                    className={`text-sm font-bold leading-none mb-1.5 ${
                      isSelected
                        ? "text-white"
                        : isToday
                        ? "text-[#2D6A4F]"
                        : isSun
                        ? "text-red-400"
                        : isSat
                        ? "text-sky-500"
                        : "text-gray-800"
                    }`}
                  >
                    {day}
                    {isToday && !isSelected && (
                      <span className="ml-1 text-[7px] align-middle font-bold text-white bg-[#2D6A4F] rounded-full px-1 py-0.5">
                        今日
                      </span>
                    )}
                  </p>

                  {/* イベントドット */}
                  {dayEvents.length > 0 && (
                    <div className="flex flex-wrap gap-[3px] items-center">
                      {regular.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`w-[6px] h-[6px] rounded-full shrink-0 ${
                            isSelected ? "bg-white/80" : "bg-[#2D6A4F]"
                          }`}
                        />
                      ))}
                      {regular.length > 3 && (
                        <span
                          className={`text-[8px] font-bold ${
                            isSelected ? "text-white/70" : "text-[#2D6A4F]"
                          }`}
                        >
                          +{regular.length - 3}
                        </span>
                      )}
                      {longTerm.length > 0 && (
                        <span
                          className={`w-[6px] h-[6px] rounded-full shrink-0 ${
                            isSelected ? "bg-amber-200" : "bg-amber-400"
                          }`}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* フッター：ナビ＋凡例 */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
          <button
            onClick={prevMonth}
            className="text-sm text-[#2D6A4F] hover:text-[#1f4d39] font-medium transition-colors"
          >
            ← 前の月
          </button>
          <div className="flex items-center gap-3 text-[10px] text-gray-300">
            <span className="flex items-center gap-1">
              <span className="w-[6px] h-[6px] rounded-full bg-[#2D6A4F] inline-block" />
              通常
            </span>
            <span className="flex items-center gap-1">
              <span className="w-[6px] h-[6px] rounded-full bg-amber-400 inline-block" />
              長期
            </span>
          </div>
          <button
            onClick={nextMonth}
            className="text-sm text-[#2D6A4F] hover:text-[#1f4d39] font-medium transition-colors"
          >
            次の月 →
          </button>
        </div>
      </div>

      {/* ── 選択日のイベント ── */}
      <DayPanel date={selectedDate} events={selectedEvents} />
    </div>
  );
}
