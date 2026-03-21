"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";
import MonthCalendar from "./MonthCalendar";

// ──────────────────────────────────────────────
// 日付ヘルパー
// ──────────────────────────────────────────────

function todayJST(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split("T")[0];
}

function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d + n);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

/** 今週の土曜・日曜を返す（今日が土日なら今週末、それ以外は次の土日） */
function getWeekendDates(): [string, string] {
  const today = todayJST();
  const dow = new Date(today).getDay(); // 0=Sun … 6=Sat
  const satOffset = dow === 6 ? 0 : dow === 0 ? -1 : 6 - dow;
  return [addDays(today, satOffset), addDays(today, satOffset + 1)];
}

function includesDate(event: Event, dateStr: string): boolean {
  const start = event.start_date.split("T")[0];
  const end = event.end_date.split("T")[0];
  return start <= dateStr && dateStr <= end;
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

// ──────────────────────────────────────────────
// フィルタ定義
// ──────────────────────────────────────────────

type FilterDef = {
  key: string;
  label: string;
  icon: string;
  activeClass: string;
  filter: (events: Event[]) => Event[];
};

const FILTERS: FilterDef[] = [
  {
    key: "today",
    label: "今日",
    icon: "☀️",
    activeClass: "bg-amber-500 text-white shadow-amber-200",
    filter: (evs) => {
      const d = todayJST();
      return evs.filter((e) => includesDate(e, d));
    },
  },
  {
    key: "tomorrow",
    label: "明日",
    icon: "🌤",
    activeClass: "bg-sky-500 text-white shadow-sky-200",
    filter: (evs) => {
      const d = addDays(todayJST(), 1);
      return evs.filter((e) => includesDate(e, d));
    },
  },
  {
    key: "weekend",
    label: "今週末",
    icon: "🎉",
    activeClass: "bg-violet-600 text-white shadow-violet-200",
    filter: (evs) => {
      const [sat, sun] = getWeekendDates();
      const seen = new Set<string>();
      return evs.filter((e) => {
        if (!includesDate(e, sat) && !includesDate(e, sun)) return false;
        if (seen.has(e.id)) return false;
        seen.add(e.id);
        return true;
      });
    },
  },
  {
    key: "exhibition",
    label: "展示・アート",
    icon: "🎨",
    activeClass: "bg-pink-500 text-white shadow-pink-200",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["芸術", "文化", "展示", "アート"].some((kw) => e.category!.includes(kw))
      ),
  },
  {
    key: "sports",
    label: "スポーツ",
    icon: "⚽",
    activeClass: "bg-emerald-500 text-white shadow-emerald-200",
    filter: (evs) => evs.filter((e) => e.category?.includes("スポーツ")),
  },
  {
    key: "food",
    label: "食・マルシェ",
    icon: "🍱",
    activeClass: "bg-orange-500 text-white shadow-orange-200",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["食", "マルシェ", "催し"].some((kw) => e.category!.includes(kw))
      ),
  },
  {
    key: "music",
    label: "音楽・ライブ",
    icon: "🎵",
    activeClass: "bg-rose-500 text-white shadow-rose-200",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["音楽", "ライブ", "コンサート"].some((kw) => e.category!.includes(kw))
      ),
  },
  {
    key: "festival",
    label: "祭り・文化",
    icon: "🏮",
    activeClass: "bg-yellow-500 text-white shadow-yellow-200",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["祭り", "観光"].some((kw) => e.category!.includes(kw))
      ),
  },
];

// ──────────────────────────────────────────────
// メインコンポーネント
// ──────────────────────────────────────────────

export default function ThemeFilter({ events }: { events: Event[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    if (!activeKey) return [];
    return FILTERS.find((f) => f.key === activeKey)?.filter(events) ?? [];
  }, [activeKey, events]);

  const toggle = (key: string) =>
    setActiveKey((prev) => (prev === key ? null : key));

  return (
    <div>
      {/* ── テーマから探す ── */}
      <div className="mb-6">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-3">
          テーマから探す
        </p>
        <div className="flex gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => toggle(f.key)}
              className={`shrink-0 inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full shadow-sm transition-all duration-200 whitespace-nowrap ${
                activeKey === f.key
                  ? `${f.activeClass} shadow-md scale-[1.04]`
                  : "bg-white text-gray-600 shadow-gray-100 hover:shadow-gray-200 hover:scale-[1.02] border border-gray-100"
              }`}
            >
              <span className="text-base leading-none">{f.icon}</span>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── フィルタ結果 or カレンダー ── */}
      {activeKey ? (
        <FilteredList
          events={filteredEvents}
          label={FILTERS.find((f) => f.key === activeKey)!.label}
          onClear={() => setActiveKey(null)}
        />
      ) : (
        <MonthCalendar events={events} />
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// フィルタ結果リスト
// ──────────────────────────────────────────────

function FilteredList({
  events,
  label,
  onClear,
}: {
  events: Event[];
  label: string;
  onClear: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <p className="text-base font-bold text-[#2D6A4F]">
          {label}
          <span className="text-sm font-normal text-gray-400 ml-2">
            {events.length}件
          </span>
        </p>
        <button
          onClick={onClear}
          className="text-xs text-gray-500 border border-gray-200 rounded-full px-3 py-1.5 hover:bg-gray-50 transition-colors"
        >
          ← カレンダーに戻る
        </button>
      </div>

      {events.length === 0 ? (
        <div className="py-20 text-center bg-gray-50 rounded-2xl">
          <p className="text-sm text-gray-500 font-medium">
            該当するイベントがありません
          </p>
          <p className="text-xs text-gray-400 mt-1.5">
            別のテーマを選んでみてください
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// イベントカード
// ──────────────────────────────────────────────

const CARD_LONG_TERM_DAYS = 7;

function EventCard({ event }: { event: Event }) {
  const start = event.start_date.split("T")[0];
  const end = event.end_date.split("T")[0];
  const durationDays = Math.round(
    (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24)
  );
  const isLongTerm = durationDays >= CARD_LONG_TERM_DAYS;
  const officialUrl = event.detail_url ?? event.source_url;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-200 transition-colors flex flex-col">
      {/* Badges */}
      <div className="flex flex-wrap gap-1.5 mb-2.5">
        {isLongTerm && (
          <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 font-medium">
            長期開催中
          </span>
        )}
        {event.category && (
          <span className="text-[11px] text-[#2D6A4F] bg-[#2D6A4F]/10 border border-[#2D6A4F]/20 rounded-full px-2 py-0.5">
            {event.category}
          </span>
        )}
      </div>

      {/* Title */}
      <p className="text-sm font-bold text-gray-900 leading-snug mb-2 flex-1">
        {event.title}
      </p>

      {/* Meta */}
      <div className="space-y-0.5 text-xs text-gray-500 mb-3">
        <p>{formatDateRange(event.start_date, event.end_date)}</p>
        {event.venue && <p>{event.venue}</p>}
      </div>

      {/* CTA */}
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
            公式サイトで見る
          </a>
        )}
      </div>
    </div>
  );
}
