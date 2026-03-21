"use client";

import { useState } from "react";
import type { Event } from "@/types/event";
import EventCard from "./EventCard";

type Props = {
  events: Event[];
};

function toDateStr(iso: string): string {
  return iso.split("T")[0];
}

export default function EventList({ events }: Props) {
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);

  const filtered = events.filter((e) => {
    const start = toDateStr(e.start_date);
    const end = toDateStr(e.end_date);
    return start <= selectedDate && selectedDate <= end;
  });

  return (
    <div>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-sm font-medium text-gray-600 shrink-0">日付を選択</label>
        <input
          type="date"
          value={selectedDate}
          min={today}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="border border-green-200 rounded-lg px-4 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-green-300 focus:border-green-400 w-full sm:w-auto"
        />
        {selectedDate !== today && (
          <button
            onClick={() => setSelectedDate(today)}
            className="text-sm text-green-700 underline underline-offset-2 hover:text-green-900 sm:ml-1"
          >
            今日に戻す
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-gray-100">
          <p className="text-lg font-medium text-gray-400">この日のイベントはありません</p>
          <p className="text-sm text-gray-400 mt-1">別の日付を選択してみてください</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
