import type { Event } from "@/types/event";
import EventCard from "./EventCard";

type Props = {
  events: Event[];
  selectedDate: string;
};

function toDateStr(iso: string) {
  return iso.split("T")[0];
}

function formatDisplayDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getMonth() + 1}月${d.getDate()}日（${weekdays[d.getDay()]}）`;
}

export default function DayEvents({ events, selectedDate }: Props) {
  const filtered = events.filter((e) => {
    const start = toDateStr(e.start_date);
    const end = toDateStr(e.end_date);
    return start <= selectedDate && selectedDate <= end;
  });

  return (
    <div>
      <div className="flex items-baseline gap-2 mb-5 pb-3 border-b border-gray-100">
        <h2 className="text-base font-semibold text-gray-800">
          {formatDisplayDate(selectedDate)}
        </h2>
        {filtered.length > 0 && (
          <span className="text-sm text-gray-400">{filtered.length}件</span>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-gray-400 text-sm bg-white rounded-xl border border-gray-100">
          この日に開催しているイベントはありません
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}
