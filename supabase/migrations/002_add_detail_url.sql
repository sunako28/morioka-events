-- fam-net などの中間サイト経由イベントで、
-- 公式外部リンクを別途保持するためのカラムを追加する。
-- source_url は重複排除キーとして変更しない。
ALTER TABLE events
  ADD COLUMN IF NOT EXISTS detail_url TEXT;
