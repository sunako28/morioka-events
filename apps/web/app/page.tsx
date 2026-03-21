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
      {/* Page title */}
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-blue-950 tracking-[0.2em] uppercase">
          Schedule
        </h1>
        <p className="text-[11px] tracking-[0.3em] text-gray-400 mt-1.5 uppercase">
          Monthly Lineup
        </p>
      </div>

      <MonthCalendar events={events} />
    </div>
  );
}
