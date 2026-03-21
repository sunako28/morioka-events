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

function getWeekendDates(): [string, string] {
  const today = todayJST();
  const dow = new Date(today).getDay();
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
// テーマカード定義
// ──────────────────────────────────────────────

type ThemeCard = {
  key: string;
  label: string;
  icon: string;
  filter: (events: Event[]) => Event[];
};

const THEME_CARDS: ThemeCard[] = [
  {
    key: "today",
    label: "今日のイベント",
    icon: "🌅",
    filter: (evs) => {
      const d = todayJST();
      return evs.filter((e) => includesDate(e, d));
    },
  },
  {
    key: "weekend",
    label: "今週末",
    icon: "📅",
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
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["芸術", "文化", "展示", "アート"].some((kw) => e.category!.includes(kw))
      ),
  },
  {
    key: "music",
    label: "音楽・ライブ",
    icon: "🎵",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["音楽", "ライブ", "コンサート"].some((kw) => e.category!.includes(kw))
      ),
  },
  {
    key: "food",
    label: "食・マルシェ",
    icon: "🍴",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["食", "マルシェ", "催し"].some((kw) => e.category!.includes(kw))
      ),
  },
  {
    key: "sports",
    label: "スポーツ",
    icon: "🏃",
    filter: (evs) => evs.filter((e) => e.category?.includes("スポーツ")),
  },
  {
    key: "festival",
    label: "祭り・文化",
    icon: "🎭",
    filter: (evs) =>
      evs.filter(
        (e) =>
          e.category &&
          ["祭り", "観光"].some((kw) => e.category!.includes(kw))
      ),
  },
];

// ──────────────────────────────────────────────
// カテゴリ別のカード装飾
// ──────────────────────────────────────────────

function getCategoryStyle(category: string | null): { bg: string; icon: string } {
  if (!category) return { bg: "bg-gray-100", icon: "📅" };
  if (["芸術", "文化", "展示", "アート"].some((kw) => category.includes(kw)))
    return { bg: "bg-violet-100", icon: "🎨" };
  if (["音楽", "ライブ", "コンサート"].some((kw) => category.includes(kw)))
    return { bg: "bg-pink-100", icon: "🎵" };
  if (["食", "マルシェ", "催し"].some((kw) => category.includes(kw)))
    return { bg: "bg-emerald-100", icon: "🍴" };
  if (category.includes("スポーツ"))
    return { bg: "bg-yellow-100", icon: "🏃" };
  if (["祭り", "観光"].some((kw) => category.includes(kw)))
    return { bg: "bg-red-100", icon: "🎭" };
  return { bg: "bg-gray-100", icon: "📅" };
}

// ──────────────────────────────────────────────
// イベントカード
// ──────────────────────────────────────────────

function EventCard({ event }: { event: Event }) {
  const { bg, icon } = getCategoryStyle(event.category);
  const officialUrl = event.detail_url ?? event.source_url;
  const start = event.start_date.split("T")[0];
  const end = event.end_date.split("T")[0];
  const isLong =
    Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) >= 7;

  return (
    <div
      className="bg-white rounded-2xl overflow-hidden flex flex-col hover:shadow-[0_4px_16px_rgba(47,111,115,0.12)] transition-shadow"
      style={{ boxShadow: "0 2px 10px rgba(0,0,0,0.07)" }}
    >
      {/* カテゴリ装飾エリア */}
      <div className={`${bg} h-28 flex items-center justify-center shrink-0 relative`}>
        <span className="text-4xl">{icon}</span>
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/[0.06] to-transparent pointer-events-none" />
      </div>

      {/* コンテンツ */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {isLong && (
            <span className="text-[10px] text-[#6B6B69] bg-[#F0EFEB] rounded-full px-2 py-0.5">
              長期開催中
            </span>
          )}
          {event.category && (
            <span className="text-[10px] text-[#6B6B69] bg-[#F0EFEB] rounded-full px-2 py-0.5">
              {event.category}
            </span>
          )}
        </div>

        <p className="text-sm font-semibold text-[#1A1A18] leading-snug mb-2 flex-1">
          {event.title}
        </p>

        <div className="space-y-0.5 text-[11px] text-gray-400 font-normal mb-3">
          <p>{formatDateRange(event.start_date, event.end_date)}</p>
          {event.venue && <p>{event.venue}</p>}
        </div>

        <div className="flex gap-2">
          <Link
            href={`/events/${event.id}`}
            className="flex-1 text-center text-xs font-medium text-white bg-[#2F6F73] rounded-[4px] px-3 py-1.5 hover:bg-[#245a5e] transition-colors"
          >
            詳細を見る
          </Link>
          {officialUrl && (
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center text-xs font-medium text-[#2F6F73] bg-white border border-[#2F6F73] rounded-[4px] px-3 py-1.5 hover:bg-[#2F6F73]/5 transition-colors"
            >
              公式サイト
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// メインコンポーネント
// ──────────────────────────────────────────────

export default function ThemeFilter({ events }: { events: Event[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    if (!activeKey) return [];
    return THEME_CARDS.find((c) => c.key === activeKey)?.filter(events) ?? [];
  }, [activeKey, events]);

  const activeCard = THEME_CARDS.find((c) => c.key === activeKey);

  // 各カードの件数を一括計算
  const cardCounts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const card of THEME_CARDS) {
      result[card.key] = card.filter(events).length;
    }
    return result;
  }, [events]);

  const toggle = (key: string) =>
    setActiveKey((prev) => (prev === key ? null : key));

  return (
    <div className="space-y-12">

      {/* ── 1. テーマから探す ── */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#1A1A1A]">テーマから探す</h2>
          <p className="text-sm text-gray-400 mt-1">
            気になるジャンルを選んでください
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {THEME_CARDS.map((card) => {
            const count = cardCounts[card.key] ?? 0;
            const isActive = activeKey === card.key;
            return (
              <button
                key={card.key}
                onClick={() => toggle(card.key)}
                className={`rounded-2xl p-5 text-left w-full transition-all border ${
                  isActive
                    ? "bg-[#2F6F73] border-[#2F6F73]"
                    : "bg-white border-[#E8E6E0] hover:border-[#2F6F73]/30"
                }`}
                style={
                  isActive
                    ? { boxShadow: "0 4px 16px rgba(47,111,115,0.25)" }
                    : { boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }
                }
              >
                <div className="text-3xl mb-3">{card.icon}</div>
                <p className={`font-semibold text-sm leading-snug ${isActive ? "text-white" : "text-[#1A1A18]"}`}>
                  {card.label}
                </p>
                <p className={`text-xs mt-1 ${isActive ? "text-white/70" : "text-[#6B6B69]"}`}>{count}件</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 2. 選択テーマのイベント一覧 ── */}
      {activeKey && (
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-[#1A1A1A]">
                {activeCard?.label}
              </h2>
              <p className="text-sm text-gray-400 mt-0.5">
                {filteredEvents.length}件のイベント
              </p>
            </div>
            <button
              onClick={() => setActiveKey(null)}
              className="text-xs text-gray-400 border border-gray-200 rounded-full px-3 py-1.5 hover:bg-gray-50 transition-colors"
            >
              ✕ 閉じる
            </button>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="py-16 text-center bg-[#F7F7F7] rounded-2xl">
              <p className="text-sm text-gray-400">
                該当するイベントがありません
              </p>
              <p className="text-xs text-gray-300 mt-1">
                別のテーマを選んでみてください
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {filteredEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── 3. カレンダーから探す ── */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#1A1A1A]">カレンダーから探す</h2>
          <p className="text-sm text-gray-400 mt-1">
            日付をクリックするとイベント一覧が表示されます
          </p>
        </div>
        <MonthCalendar events={events} />
      </section>
    </div>
  );
}
