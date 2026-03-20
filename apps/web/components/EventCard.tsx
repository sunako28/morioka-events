import Link from "next/link";
import type { Event } from "@/types/event";

type Props = {
  event: Event;
};

function formatDate(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  const fmt = (d: Date) =>
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  if (s.toDateString() === e.toDateString()) {
    return fmt(s);
  }
  return `${fmt(s)} 〜 ${fmt(e)}`;
}

export default function EventCard({ event }: Props) {
  return (
    <Link href={`/events/${event.id}`} className="block">
      <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-blue-400 hover:shadow-sm transition-all">
        {event.category && (
          <span className="inline-block text-xs text-blue-600 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5 mb-2">
            {event.category}
          </span>
        )}
        <h2 className="font-semibold text-gray-900 leading-snug mb-1">
          {event.title}
        </h2>
        <p className="text-sm text-gray-500">
          {formatDate(event.start_date, event.end_date)}
        </p>
        {event.venue && (
          <p className="text-sm text-gray-500 mt-0.5">{event.venue}</p>
        )}
      </div>
    </Link>
  );
}
