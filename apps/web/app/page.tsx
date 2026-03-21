import { supabase } from "@/lib/supabase";
import type { Event } from "@/types/event";
import MonthCalendar from "@/components/MonthCalendar";

export const revalidate = 3600;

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
        <h1 className="text-2xl font-bold text-blue-950">
          盛岡のイベントを日付で探す
        </h1>
        <p className="text-sm text-gray-500 mt-2">
          日付を選ぶと、その日に開催されるイベントが見つかります
        </p>
      </div>

      <MonthCalendar events={events} />
    </div>
  );
}
