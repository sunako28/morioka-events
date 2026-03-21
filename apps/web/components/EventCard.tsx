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
    <div className="bg-white rounded-xl border border-gray-200 hover:border-green-300 hover:shadow-sm transition-all flex flex-col">
      <Link href={`/events/${event.id}`} className="block p-5 flex-1">
        {event.category && (
          <span className="inline-block text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-2.5 py-0.5 mb-3">
            {event.category}
          </span>
        )}
        <h2 className="text-base font-bold text-gray-900 leading-snug mb-3">
          {event.title}
        </h2>
        <div className="space-y-1.5 text-sm">
          <p>
            <span className="text-gray-400 mr-1.5">日程</span>
            <span className="text-gray-700">
              {formatDate(event.start_date, event.end_date)}
            </span>
          </p>
          {event.venue && (
            <p>
              <span className="text-gray-400 mr-1.5">会場</span>
              <span className="text-gray-700">{event.venue}</span>
            </p>
          )}
        </div>
      </Link>
      {event.source_url && (
        <div className="px-5 pb-4 pt-3 border-t border-gray-100">
          <a
            href={event.source_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="block text-center text-sm text-green-700 border border-green-200 rounded-lg px-3 py-2 hover:bg-green-50 transition-colors"
          >
            公式サイトで見る
          </a>
        </div>
      )}
    </div>
  );
}
