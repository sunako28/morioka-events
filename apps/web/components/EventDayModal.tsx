"use client";

import { useEffect, useCallback } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";

type Props = {
  date: string;
  events: Event[];
  onClose: () => void;
};

function toDateStr(iso: string) {
  return iso.split("T")[0];
}

function formatModalDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${y}/${m}/${d}`;
}

function formatDateRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  const fmt = (d: Date) =>
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${weekdays[d.getDay()]}）`;
  if (s.toDateString() === e.toDateString()) return fmt(s);
  return `${fmt(s)} 〜 ${fmt(e)}`;
}

type StatusBadge = { label: string; className: string };

function getStatusBadge(event: Event, selectedDate: string): StatusBadge {
  const start = toDateStr(event.start_date);
  const end = toDateStr(event.end_date);

  if (start === selectedDate && end === selectedDate) {
    return { label: "本日開催", className: "text-blue-700 bg-blue-50 border-blue-200" };
  }
  if (start === selectedDate) {
    return { label: "本日開始", className: "text-green-700 bg-green-50 border-green-200" };
  }
  if (end === selectedDate) {
    return { label: "本日最終日", className: "text-orange-600 bg-orange-50 border-orange-200" };
  }
  return { label: "開催中", className: "text-gray-500 bg-gray-50 border-gray-200" };
}

export default function EventDayModal({ date, events, onClose }: Props) {
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [handleKey]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
    >
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="relative z-10 bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">イベント一覧</p>
            <h2 className="text-base font-bold text-blue-950">
              {formatModalDate(date)} のイベント
              {events.length > 0 && (
                <span className="text-sm font-normal text-gray-400 ml-1.5">
                  （{events.length}件）
                </span>
              )}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="閉じる"
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors text-sm"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {events.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm text-gray-500 font-medium">
                この日に開催されるイベントはありません
              </p>
              <p className="text-xs text-gray-400 mt-1.5">
                別の日を選んでみてください
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => {
                const status = getStatusBadge(event, date);
                return (
                  <div
                    key={event.id}
                    className="border border-gray-200 rounded-xl p-4 hover:border-blue-200 transition-colors"
                  >
                    {/* Badges */}
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      <span
                        className={`text-[11px] border rounded-full px-2 py-0.5 font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                      {event.category && (
                        <span className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5">
                          {event.category}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-sm font-bold text-gray-900 leading-snug mb-2.5">
                      {event.title}
                    </h3>

                    {/* Meta */}
                    <div className="space-y-1 text-xs mb-3.5">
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

                    {/* CTA */}
                    <div className="flex gap-2">
                      <Link
                        href={`/events/${event.id}`}
                        onClick={onClose}
                        className="flex-1 text-center text-xs font-medium text-white bg-blue-950 rounded-lg px-3 py-2 hover:bg-blue-800 transition-colors"
                      >
                        詳細を見る
                      </Link>
                      {event.source_url && (
                        <a
                          href={event.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 text-center text-xs text-blue-700 border border-blue-200 rounded-lg px-3 py-2 hover:bg-blue-50 transition-colors"
                        >
                          公式サイトで見る
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
