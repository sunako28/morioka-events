"use client";

import { useEffect, useCallback, useState } from "react";
import Link from "next/link";
import type { Event } from "@/types/event";

const LONG_TERM_DAYS = 7;

type Props = {
  date: string;
  events: Event[];
  onClose: () => void;
};

// ── ヘルパー ─────────────────────────────────────────────────────────────────

function toDateStr(iso: string) {
  return iso.split("T")[0];
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  return `${m}月${d}日（${WD[new Date(y, m - 1, d).getDay()]}）`;
}

function formatDateRange(startIso: string, endIso: string): string {
  const s = new Date(startIso.split("T")[0]);
  const e = new Date(endIso.split("T")[0]);
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const fmt = (d: Date) =>
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）`;
  if (s.toDateString() === e.toDateString()) return fmt(s);
  return `${fmt(s)} 〜 ${fmt(e)}`;
}

function formatEndDate(endIso: string): string {
  const e = new Date(endIso.split("T")[0]);
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  return `${e.getFullYear()}年${e.getMonth() + 1}月${e.getDate()}日（${WD[e.getDay()]}）まで`;
}

function isLongTerm(event: Event): boolean {
  const s = new Date(toDateStr(event.start_date));
  const e = new Date(toDateStr(event.end_date));
  return Math.round((e.getTime() - s.getTime()) / 86400000) >= LONG_TERM_DAYS;
}

type StatusBadge = { label: string; className: string };

function getStatusBadge(event: Event, selectedDate: string): StatusBadge {
  const start = toDateStr(event.start_date);
  const end = toDateStr(event.end_date);
  if (start === selectedDate && end === selectedDate)
    return { label: "本日開催", className: "text-[#2F6F73] bg-[#2F6F73]/10 border-[#2F6F73]/20" };
  if (start === selectedDate)
    return { label: "本日開始", className: "text-emerald-700 bg-emerald-50 border-emerald-200" };
  if (end === selectedDate)
    return { label: "本日最終日", className: "text-orange-600 bg-orange-50 border-orange-100" };
  return { label: "開催中", className: "text-[#6B6B69] bg-[#F0EFEB] border-transparent" };
}

function getStatusPriority(event: Event, selectedDate: string): number {
  const start = toDateStr(event.start_date);
  const end = toDateStr(event.end_date);
  if (start === selectedDate && end === selectedDate) return 0;
  if (start === selectedDate) return 1;
  if (end === selectedDate) return 2;
  return 3;
}

// ── モーダル本体 ─────────────────────────────────────────────────────────────

export default function EventDayModal({ date, events, onClose }: Props) {
  const [longTermOpen, setLongTermOpen] = useState(false);

  const handleKey = useCallback(
    (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); },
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

  const regularEvents = events
    .filter((e) => !isLongTerm(e))
    .sort((a, b) => {
      const diff = getStatusPriority(a, date) - getStatusPriority(b, date);
      if (diff !== 0) return diff;
      return toDateStr(a.start_date).localeCompare(toDateStr(b.start_date));
    });

  const longTermEvents = events
    .filter((e) => isLongTerm(e))
    .sort((a, b) => toDateStr(a.start_date).localeCompare(toDateStr(b.start_date)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`${formatDate(date)}のイベント`}
    >
      {/* オーバーレイ */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* パネル */}
      <div
        className="relative z-10 bg-white rounded-2xl w-full max-w-lg max-h-[88vh] flex flex-col"
        style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.16)" }}
      >
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <p className="text-xs text-[#6B6B69] mb-0.5">イベント一覧</p>
            <h2 className="text-base font-bold text-[#1A1A18]">
              {formatDate(date)}
              {events.length > 0 && (
                <span className="text-sm font-normal text-[#6B6B69] ml-1.5">
                  {events.length}件
                </span>
              )}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 flex items-center gap-1.5 text-sm text-[#6B6B69] bg-[#F0EFEB] rounded-full px-4 py-1.5 hover:bg-gray-200 transition-colors"
          >
            <span className="text-[11px]">✕</span>
            <span>閉じる</span>
          </button>
        </div>

        {/* コンテンツ */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {events.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-3xl mb-4">📅</p>
              <p className="text-sm font-medium text-[#1A1A18]">
                この日のイベントはありません
              </p>
              <p className="text-xs text-[#6B6B69] mt-1.5">
                別の日付を選んでみてください
              </p>
            </div>
          ) : (
            <div className="space-y-6">

              {/* 通常イベント */}
              {regularEvents.length > 0 && (
                <section>
                  {longTermEvents.length > 0 && (
                    <p className="text-[11px] font-semibold text-[#6B6B69] uppercase tracking-widest mb-3">
                      この日のイベント
                    </p>
                  )}
                  <div className="space-y-3">
                    {regularEvents.map((event) => {
                      const status = getStatusBadge(event, date);
                      const officialUrl = event.detail_url ?? event.source_url;
                      return (
                        <div
                          key={event.id}
                          className="border border-gray-100 rounded-2xl p-4"
                          style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}
                        >
                          {/* バッジ行 */}
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            <span
                              className={`text-[11px] border rounded-full px-2 py-0.5 font-medium ${status.className}`}
                            >
                              {status.label}
                            </span>
                            {event.category && (
                              <span className="text-[10px] text-[#6B6B69] bg-[#F0EFEB] rounded-full px-2 py-0.5">
                                {event.category}
                              </span>
                            )}
                          </div>

                          {/* タイトル */}
                          <h3 className="text-sm font-semibold text-[#1A1A18] leading-snug mb-2">
                            {event.title}
                          </h3>

                          {/* メタ情報 */}
                          <div className="space-y-0.5 text-[11px] text-[#6B6B69] mb-3">
                            <p>📅 {formatDateRange(event.start_date, event.end_date)}</p>
                            {event.venue && <p>📍 {event.venue}</p>}
                          </div>

                          {/* アクション */}
                          <div className="flex gap-2">
                            <Link
                              href={`/events/${event.id}`}
                              onClick={onClose}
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
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 長期開催中（折りたたみ） */}
              {longTermEvents.length > 0 && (
                <section>
                  <button
                    onClick={() => setLongTermOpen((o) => !o)}
                    className="w-full flex items-center justify-between py-2.5 px-4 bg-[#F7F7F5] rounded-xl text-sm hover:bg-[#F0EFEB] transition-colors"
                    aria-expanded={longTermOpen}
                  >
                    <span className="font-semibold text-[#1A1A18]">
                      長期開催中のイベント
                      <span className="text-[#6B6B69] font-normal ml-1.5">
                        （{longTermEvents.length}件）
                      </span>
                    </span>
                    <span className="text-[#6B6B69] text-xs">
                      {longTermOpen ? "▲ 閉じる" : "▼ 開く"}
                    </span>
                  </button>

                  {longTermOpen && (
                    <div className="mt-2 space-y-2">
                      {longTermEvents.map((event) => {
                        const officialUrl = event.detail_url ?? event.source_url;
                        return (
                          <div
                            key={event.id}
                            className="border border-gray-100 bg-[#FAFAF8] rounded-xl px-4 py-3"
                          >
                            <div className="flex flex-wrap gap-1.5 mb-1.5">
                              <span className="text-[10px] text-[#6B6B69] bg-[#F0EFEB] rounded-full px-2 py-0.5">
                                長期開催中
                              </span>
                              {event.category && (
                                <span className="text-[10px] text-[#6B6B69] bg-[#F0EFEB] rounded-full px-2 py-0.5">
                                  {event.category}
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-[#1A1A18] leading-snug mb-1.5">
                              {event.title}
                            </p>
                            <p className="text-[11px] text-[#6B6B69] mb-2.5">
                              {formatEndDate(event.end_date)}
                              {event.venue && (
                                <span className="ml-2">{event.venue}</span>
                              )}
                            </p>
                            <div className="flex gap-3">
                              <Link
                                href={`/events/${event.id}`}
                                onClick={onClose}
                                className="text-xs font-medium text-[#2F6F73] hover:text-[#245a5e] transition-colors"
                              >
                                詳細を見る →
                              </Link>
                              {officialUrl && (
                                <a
                                  href={officialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-[#6B6B69] hover:text-[#1A1A18] transition-colors"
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
                </section>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
