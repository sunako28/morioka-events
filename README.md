# 盛岡イベント情報

盛岡市公式サイトのイベントカレンダーを自動収集し、一覧・詳細表示するWebアプリです。

## 構成

```
apps/
  web/      # Next.js フロントエンド (Vercel)
  scraper/  # Python スクレイパー (GitHub Actions)
supabase/
  migrations/  # DBスキーマ
.github/
  workflows/   # 定期実行 (毎日1回)
```

## 初回セットアップ

### 1. Supabase プロジェクト作成

1. [Supabase](https://supabase.com) でプロジェクトを新規作成
2. 「SQL Editor」を開き、`supabase/migrations/001_create_events.sql` の内容を貼り付けて実行
3. 以下の値を控える（Settings → API）
   - `Project URL`
   - `anon public` キー
   - `service_role` キー（シークレット）

### 2. スクレイパーのセットアップ（ローカル動作確認）

```bash
cd apps/scraper
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# .env を編集して SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を設定

python main.py
```

### 3. Next.js フロントエンドのセットアップ（ローカル動作確認）

```bash
cd apps/web
npm install

cp .env.local.example .env.local
# .env.local を編集して NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_ANON_KEY を設定

npm run dev
# http://localhost:3000 で確認
```

### 4. GitHub Secrets の登録

リポジトリの **Settings → Secrets and variables → Actions** を開き、以下を登録する。

| Secret 名 | 値 | 取得元 |
|---|---|---|
| `SUPABASE_URL` | Supabase の Project URL | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role キー | Supabase → Settings → API |

> ⚠️ `service_role` キーは書き込み権限を持つ。外部に漏れないよう `.env` ファイルは絶対にコミットしない。

### 5. Vercel へのデプロイ

#### 接続・初回デプロイ手順

1. [Vercel](https://vercel.com) にログインし、「Add New Project」
2. GitHub リポジトリをインポート
3. 以下の設定を行う：

| 設定項目 | 値 |
|---|---|
| **Root Directory** | `apps/web` |
| Framework Preset | Next.js（自動検出） |
| Build Command | `npm run build`（デフォルトのまま） |
| Output Directory | `.next`（デフォルトのまま） |
| Install Command | `npm install`（デフォルトのまま） |

4. **Environment Variables** を追加する（実値は Supabase → Settings → API で確認）：

| 変数名 | 説明 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase の Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 読み取り専用の anon キー |

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` は絶対に Vercel に追加しない。フロント側は anon キーのみを使う。

5. 「Deploy」を実行

#### デプロイ前のセキュリティ確認

- [ ] Vercel の Environment Variables に `SERVICE_ROLE` が含まれていないこと
- [ ] `NEXT_PUBLIC_` に設定する値が anon キーのみであること
- [ ] `apps/web/.env` や `.env.local` が Git にコミットされていないこと
- [ ] Supabase の RLS（Row Level Security）が有効になっており、anon ロールは読み取り専用であること

#### デプロイ後の動作確認

- [ ] トップページ（`/`）が表示される
- [ ] 月間カレンダーにイベントが表示される（Supabase からデータが取れている）
- [ ] 日付セルをクリックするとその日のイベント一覧が出る
- [ ] 「公式サイトで見る」リンクが正しい URL に飛ぶ
- [ ] ブラウザの DevTools → Network タブで `service_role` や強権限のキーがリクエストヘッダーに出ていないこと
- [ ] 月切替（← →）が動作する

## 環境変数一覧

### スクレイパー (`apps/scraper/.env`)

| 変数名 | 説明 |
|---|---|
| `SUPABASE_URL` | SupabaseのProject URL |
| `SUPABASE_SERVICE_ROLE_KEY` | 書き込み権限のあるservice_roleキー |

### Next.js (`apps/web/.env.local`)

| 変数名 | 説明 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | SupabaseのProject URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 読み取り専用のanonキー |

## GitHub Actions による自動実行

### スケジュール

| 実行タイミング | cron 式 | 備考 |
|---|---|---|
| 毎日 07:00 JST | `0 22 * * *` (UTC) | UTC は JST − 9時間 |

### 手動実行

GitHub リポジトリの **Actions → Scrape Events → Run workflow** から手動実行できる。

### 実行ログの確認

Actions 実行後のログで以下を確認する。

```
スクレイピング完了:
  総取得件数        : XX 件   ← 詳細ページを開いた数
  日付不明・取得失敗: XX 件   ← パース失敗 / HTTP エラー
  期間外で除外      : XX 件   ← 過去 or 2ヶ月超のイベント
  最終保存対象      : XX 件   ← Supabase に upsert した数
  対象期間          : YYYY-MM-DD 〜 YYYY-MM-DD
```

### データ更新ルール

- 保存対象は **実行日当日〜2ヶ月先** のイベントのみ
- 判定条件: `end_date >= today` かつ `start_date <= today + 2ヶ月`
- 既存イベントは `source_url` をキーに upsert（重複登録なし）
- 日付が取得できないイベントは保存しない

### 失敗時の対処

| 症状 | 確認箇所 |
|---|---|
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` が空 | GitHub Secrets の登録漏れ |
| `upsert失敗` ログが出る | Supabase の RLS ポリシーまたはキーの権限を確認 |
| `GET失敗` が多い | 盛岡市公式サイトの HTML 構造変更の可能性 |
| タイムアウト（30分超） | ネットワーク問題またはスクレイピング対象の増加 |

## 開発方針

- 盛岡市公式サイト（https://www.city.morioka.iwate.jp/）のみ対象
- 本文の全文転載は行わず、説明文の冒頭500文字のみ保持
- 元URLへ必ずリンクする
- スクレイピング間隔を空けてサーバーに負荷をかけない
