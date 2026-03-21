import { supabase } from "@/lib/supabase";
import type { Event } from "@/types/event";
import MonthCalendar from "@/components/MonthCalendar";

export const revalidate = 3600;

async function getUpcomingEvents(): Promise<Event[]> {
  // JST（UTC+9）で今日の日付を取得し、JST midnight を基準に比較する。
  // スクレイパーが "YYYY-MM-DDT00:00:00+09:00" で保存しているため、
  // UTC で比較すると 9 時間分ずれて当日イベントが欠落する。
  const todayJST = new Date(Date.now() + 9 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabase
    .from("events")
    .select("*")
    // start_date ではなく end_date で絞ることで、
    // 開始日が過去・終了日が未来の「開催中」イベントも取得できる。
    .gte("end_date", `${todayJST}T00:00:00+09:00`)
    .order("start_date", { ascending: true });

  if (error) {
    console.error("イベント取得エラー:", error.message);
    return [];
  }

  const events = data ?? [];
  console.log(
    `[getUpcomingEvents] 取得件数: ${events.length}`,
    events.slice(0, 3).map((e) => ({
      source_site: e.source_site,
      title: e.title.slice(0, 30),
      start_date: e.start_date.split("T")[0],
    }))
  );
  return events;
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
