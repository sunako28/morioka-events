"use client";

import { useEffect, useCallback } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";

// 開催期間がこの日数以上のイベントを「長期開催中」セクションに表示する
const LONG_TERM_THRESHOLD_DAYS = 7;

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

function formatEndDate(end: string): string {
  const e = new Date(end);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${e.getFullYear()}年${e.getMonth() + 1}月${e.getDate()}日（${weekdays[e.getDay()]}）まで`;
}

function getDurationDays(start: string, end: string): number {
  const s = new Date(toDateStr(start));
  const e = new Date(toDateStr(end));
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

function isLongTerm(event: Event): boolean {
  return getDurationDays(event.start_date, event.end_date) >= LONG_TERM_THRESHOLD_DAYS;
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

// 通常イベントの並び順: 本日開催(0) → 本日開始(1) → 本日最終日(2) → 開催中(3)
function getStatusPriority(event: Event, selectedDate: string): number {
  const start = toDateStr(event.start_date);
  const end = toDateStr(event.end_date);
  if (start === selectedDate && end === selectedDate) return 0;
  if (start === selectedDate) return 1;
  if (end === selectedDate) return 2;
  return 3;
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

  // 通常イベントと長期イベントに分離
  const regularEvents = events
    .filter((e) => !isLongTerm(e))
    .sort((a, b) => {
      const pa = getStatusPriority(a, date);
      const pb = getStatusPriority(b, date);
      if (pa !== pb) return pa - pb;
      return toDateStr(a.start_date).localeCompare(toDateStr(b.start_date));
    });

  const longTermEvents = events
    .filter((e) => isLongTerm(e))
    .sort((a, b) =>
      toDateStr(a.start_date).localeCompare(toDateStr(b.start_date))
    );

  const hasBothSections = regularEvents.length > 0 && longTermEvents.length > 0;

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
            <div className="space-y-6">

              {/* ── 通常イベント ── */}
              {regularEvents.length > 0 && (
                <section>
                  {hasBothSections && (
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
                      この日のイベント
                    </p>
                  )}
                  <div className="space-y-4">
                    {regularEvents.map((event) => {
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
                            {(event.detail_url ?? event.source_url) && (
                              <a
                                href={(event.detail_url ?? event.source_url)!}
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
                </section>
              )}

              {/* ── 長期開催中 ── */}
              {longTermEvents.length > 0 && (
                <section>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                    長期開催中
                  </p>
                  <div className="space-y-2.5">
                    {longTermEvents.map((event) => (
                      <div
                        key={event.id}
                        className="border border-gray-100 bg-gray-50 rounded-xl px-4 py-3 hover:border-gray-200 transition-colors"
                      >
                        {/* Badge row */}
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 font-medium">
                            長期開催中
                          </span>
                          {event.category && (
                            <span className="text-[11px] text-gray-500 bg-white border border-gray-200 rounded-full px-2 py-0.5">
                              {event.category}
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <p className="text-sm font-medium text-gray-800 leading-snug mb-1.5">
                          {event.title}
                        </p>

                        {/* End date only */}
                        <p className="text-xs text-gray-400 mb-2.5">
                          {formatEndDate(event.end_date)}
                          {event.venue && (
                            <span className="ml-2 text-gray-400">{event.venue}</span>
                          )}
                        </p>

                        {/* CTA */}
                        <div className="flex gap-2">
                          <Link
                            href={`/events/${event.id}`}
                            onClick={onClose}
                            className="text-xs font-medium text-blue-700 hover:text-blue-900 transition-colors"
                          >
                            詳細を見る →
                          </Link>
                          {(event.detail_url ?? event.source_url) && (
                            <a
                              href={(event.detail_url ?? event.source_url)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                            >
                              公式サイト
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
