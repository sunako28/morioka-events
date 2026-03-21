import { supabase } from "@/lib/supabase";
import type { Event } from "@/types/event";
import ThemeFilter from "@/components/ThemeFilter";

export const revalidate = 3600;

async function getUpcomingEvents(): Promise<Event[]> {
  // JST midnight を基準に比較（end_date で絞ることで開催中イベントも取得）
  const todayJST = new Date(Date.now() + 9 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .gte("end_date", `${todayJST}T00:00:00+09:00`)
    .order("start_date", { ascending: true });

  if (error) {
    console.error("イベント取得エラー:", error.message);
    return [];
  }

  return data ?? [];
}

export default async function HomePage() {
  const events = await getUpcomingEvents();
  return <ThemeFilter events={events} />;
}
