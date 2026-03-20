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

### 4. GitHub リポジトリの設定

1. GitHubリポジトリを作成し、コードをpush
2. Settings → Secrets and variables → Actions で以下を登録：
   - `SUPABASE_URL`：SupabaseのProject URL
   - `SUPABASE_SERVICE_ROLE_KEY`：service_roleキー

### 5. Vercel へのデプロイ

1. [Vercel](https://vercel.com) でリポジトリをインポート
2. **Root Directory** を `apps/web` に設定
3. 環境変数を設定：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. デプロイ実行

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

## GitHub Actions

- 毎日07:00 JST に自動でスクレイピングを実行
- GitHub ActionsのUIから手動実行も可能（workflow_dispatch）

## 開発方針

- 盛岡市公式サイト（https://www.city.morioka.iwate.jp/）のみ対象
- 本文の全文転載は行わず、説明文の冒頭500文字のみ保持
- 元URLへ必ずリンクする
- スクレイピング間隔を空けてサーバーに負荷をかけない
