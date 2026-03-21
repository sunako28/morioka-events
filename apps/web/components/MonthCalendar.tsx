"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";

type Props = { events: Event[] };

const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"];
const CELL_LONG_TERM_DAYS = 7;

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

function isCellLongTerm(event: Event): boolean {
  const s = new Date(toDateStr(event.start_date));
  const e = new Date(toDateStr(event.end_date));
  const days = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return days >= CELL_LONG_TERM_DAYS;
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

// ── Selected day events panel ────────────────────────────────────────────────

function DayPanel({ date, events }: { date: string; events: Event[] }) {
  const [y, m, d] = date.split("-").map(Number);
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const dateObj = new Date(y, m - 1, d);
  const label = `${m}月${d}日（${WD[dateObj.getDay()]}）`;

  return (
    <div className="mt-5">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-[3px] h-5 rounded-full bg-[#2D6A4F] inline-block" />
        <h3 className="text-base font-bold text-gray-900">{label}のイベント</h3>
        <span className="text-sm text-gray-400">{events.length}件</span>
      </div>

      {events.length === 0 ? (
        <div className="py-10 text-center bg-gray-50 rounded-2xl">
          <p className="text-sm text-gray-500">この日のイベントはありません</p>
          <p className="text-xs text-gray-400 mt-1">別の日を選んでみてください</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {events.map((event) => {
            const isLong = isCellLongTerm(event);
            const officialUrl = event.detail_url ?? event.source_url;
            return (
              <div
                key={event.id}
                className="bg-white border border-gray-100 rounded-xl p-4 hover:border-[#2D6A4F]/30 hover:shadow-sm transition-all flex flex-col"
              >
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {isLong && (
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

// ── Main calendar ────────────────────────────────────────────────────────────

export default function MonthCalendar({ events }: Props) {
  // JST で今日の日付を取得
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

  const monthLabel = `${year}年${month + 1}月`;
  const selectedEvents = getEventsForDate(events, selectedDate);

  // 今月に開催中の長期イベント
  const monthStart = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const monthEnd = `${year}-${String(month + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;
  const longTermThisMonth = useMemo(
    () =>
      events.filter((e) => {
        if (!isCellLongTerm(e)) return false;
        const es = toDateStr(e.start_date);
        const ee = toDateStr(e.end_date);
        return es <= monthEnd && ee >= monthStart;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, year, month]
  );

  return (
    <div>
      {/* ── 長期イベントバナー ── */}
      {longTermThisMonth.length > 0 && (
        <div className="mb-3 flex items-center gap-2.5 bg-amber-50 border border-amber-200/70 rounded-2xl px-4 py-2.5">
          <span className="text-amber-500 text-base shrink-0">📌</span>
          <p className="text-sm text-amber-800">
            今月は長期開催中のイベントが{" "}
            <strong className="font-bold">{longTermThisMonth.length}件</strong>{" "}
            あります
          </p>
        </div>
      )}

      {/* ── カレンダー本体 ── */}
      <div className="rounded-3xl overflow-hidden shadow-sm border border-gray-100">

        {/* グリーンヘッダー */}
        <div className="bg-[#2D6A4F] px-5">
          {/* 毎日自動更新バッジ */}
          <div className="flex justify-end pt-3.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-white/70 bg-white/10 rounded-full px-3 py-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse inline-block" />
              毎日自動更新
            </span>
          </div>

          {/* 月ナビゲーション */}
          <div className="flex items-center justify-between py-3 px-1">
            <button
              onClick={prevMonth}
              aria-label="前の月"
              className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-colors text-lg select-none"
            >
              ←
            </button>
            <div className="flex items-center gap-3">
              <span className="text-white font-bold text-xl tracking-wide">
                {monthLabel}
              </span>
              {!isCurrentMonth && (
                <button
                  onClick={goToToday}
                  className="text-xs text-white/70 border border-white/30 rounded-full px-3 py-1 hover:bg-white/10 transition-colors"
                >
                  今日
                </button>
              )}
            </div>
            <button
              onClick={nextMonth}
              aria-label="次の月"
              className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-colors text-lg select-none"
            >
              →
            </button>
          </div>
        </div>

        {/* 曜日ヘッダー */}
        <div className="grid grid-cols-7 bg-[#2D6A4F]/8">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`text-center text-xs font-semibold py-2 ${
                i === 6
                  ? "text-red-500"
                  : i === 5
                  ? "text-blue-500"
                  : "text-[#2D6A4F]"
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* 日付グリッド */}
        <div className="p-3 bg-gray-50/60">
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((day, i) => {
              if (!day) {
                return (
                  <div
                    key={`empty-${i}`}
                    className="rounded-xl bg-white/50 min-h-[60px] sm:min-h-[72px]"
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
              const isSat = dow === 5;

              return (
                <div
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`rounded-xl p-2 min-h-[60px] sm:min-h-[72px] cursor-pointer transition-all select-none ${
                    isSelected
                      ? "bg-[#2D6A4F] shadow-md shadow-[#2D6A4F]/20"
                      : isToday
                      ? "bg-[#2D6A4F]/10 ring-1 ring-[#2D6A4F]/40 hover:ring-[#2D6A4F]/60"
                      : "bg-white hover:bg-[#2D6A4F]/5"
                  }`}
                >
                  {/* 日付数字 */}
                  <p
                    className={`text-sm font-bold leading-none mb-2 ${
                      isSelected
                        ? "text-white"
                        : isToday
                        ? "text-[#2D6A4F]"
                        : isSun
                        ? "text-red-500"
                        : isSat
                        ? "text-blue-500"
                        : "text-gray-700"
                    }`}
                  >
                    {day}
                    {isToday && !isSelected && (
                      <span className="ml-1 text-[8px] align-middle font-bold text-white bg-[#2D6A4F] rounded-full px-1 py-0.5">
                        今日
                      </span>
                    )}
                  </p>

                  {/* イベントドット */}
                  <div className="flex flex-wrap gap-0.5 items-center">
                    {cellRegular.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isSelected ? "bg-white/80" : "bg-[#2D6A4F]"
                        }`}
                      />
                    ))}
                    {cellRegular.length > 3 && (
                      <span
                        className={`text-[8px] font-bold leading-none ${
                          isSelected ? "text-white/80" : "text-[#2D6A4F]"
                        }`}
                      >
                        +{cellRegular.length - 3}
                      </span>
                    )}
                    {cellLongTerm.length > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isSelected ? "bg-amber-200" : "bg-amber-400"
                        }`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 下部ナビ + 凡例 */}
        <div className="flex items-center justify-between px-5 py-3 bg-white border-t border-gray-100">
          <button
            onClick={prevMonth}
            className="text-sm font-medium text-[#2D6A4F] hover:text-[#1f4d39] transition-colors"
          >
            ← 前の月
          </button>
          <div className="flex items-center gap-3 text-[10px] text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F] inline-block" />
              通常
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
              長期
            </span>
          </div>
          <button
            onClick={nextMonth}
            className="text-sm font-medium text-[#2D6A4F] hover:text-[#1f4d39] transition-colors"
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
