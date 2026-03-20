-- events テーブル作成
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  is_all_day boolean not null default true,
  venue text,
  category text,
  source_url text not null unique,
  source_site text not null default '盛岡市公式',
  scraped_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- インデックス
create index if not exists events_start_date_idx on events (start_date);
create index if not exists events_category_idx on events (category);

-- updated_at 自動更新
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger events_updated_at
  before update on events
  for each row execute function update_updated_at();

-- RLS 有効化
alter table events enable row level security;

-- 読み取りは全員に公開
create policy "events_select_public"
  on events for select
  using (true);

-- 書き込みは service_role のみ（デフォルトで anon/authenticated は拒否）
