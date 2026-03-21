import { notFound } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Event } from "@/types/event";

export const revalidate = 3600;

async function getEvent(id: string): Promise<Event | null> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data;
}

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

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EventDetailPage({ params }: Props) {
  const { id } = await params;
  const event = await getEvent(id);

  if (!event) {
    notFound();
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        href="/"
        className="inline-flex items-center text-sm text-[#00A877] hover:text-[#008f65] mb-6"
      >
        ← 一覧に戻る
      </Link>

      <article>
        {event.category && (
          <span className="inline-block text-xs text-[#00A877] bg-[#00A877]/10 border border-[#00A877]/20 rounded-full px-2 py-0.5 mb-3">
            {event.category}
          </span>
        )}

        <h1 className="text-2xl font-bold text-gray-900 mb-4">{event.title}</h1>

        <dl className="space-y-3 mb-6">
          <div>
            <dt className="text-xs text-gray-500 uppercase tracking-wide">開催日</dt>
            <dd className="text-gray-900 mt-0.5">
              {formatDate(event.start_date, event.end_date)}
            </dd>
          </div>
          {event.venue && (
            <div>
              <dt className="text-xs text-gray-500 uppercase tracking-wide">会場</dt>
              <dd className="text-gray-900 mt-0.5">{event.venue}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-gray-500 uppercase tracking-wide">情報元</dt>
            <dd className="mt-0.5">{event.source_site}</dd>
          </div>
        </dl>

        {event.description && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>
        )}

        <a
          href={event.detail_url ?? event.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00A877] text-white text-sm font-medium rounded-[4px] hover:bg-[#008f65] transition-colors"
        >
          公式ページで詳細を見る
          <span aria-hidden="true">↗</span>
        </a>
      </article>
    </div>
  );
}
