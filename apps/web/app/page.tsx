import { supabase } from "@/lib/supabase";
import type { Event } from "@/types/event";
import EventList from "@/components/EventList";

export const revalidate = 3600; // 1時間キャッシュ

async function getUpcomingEvents(): Promise<Event[]> {
  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .gte("start_date", today)
    .order("start_date", { ascending: true });

  if (error) {
    console.error("イベント取得エラー:", error);
    return [];
  }

  return data ?? [];
}

export default async function HomePage() {
  const events = await getUpcomingEvents();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">開催予定のイベント</h1>
        <p className="text-sm text-gray-500">
          {events.length} 件のイベントが見つかりました
        </p>
      </div>
      <EventList events={events} />
    </div>
  );
}
