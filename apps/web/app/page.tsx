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
      {/* タイトル */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-blue-950">
          盛岡のイベントを日付で探す
        </h1>
        <p className="text-sm text-gray-500 mt-2">
          盛岡市公式サイトのイベントをカレンダーから確認できます
        </p>

        {/* 操作説明 */}
        <div className="flex items-center gap-3 mt-4">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <span className="w-5 h-5 flex items-center justify-center bg-blue-950 text-white text-xs font-bold rounded-full shrink-0">
              1
            </span>
            <span>日付を選ぶ</span>
          </div>
          <span className="text-gray-300 text-base select-none">→</span>
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <span className="w-5 h-5 flex items-center justify-center bg-blue-950 text-white text-xs font-bold rounded-full shrink-0">
              2
            </span>
            <span>イベントを確認する</span>
          </div>
        </div>
      </div>

      <MonthCalendar events={events} />
    </div>
  );
}
