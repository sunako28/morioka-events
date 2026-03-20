# 岩手イベント集約アプリ（盛岡市公式対応版）

## 目的
盛岡市公式イベントカレンダーからイベント情報を取得し、日付・ジャンルで検索できるWebアプリを作る。

まずはMVPとして、盛岡市公式サイト1つからイベント取得・一覧表示を実装する。

## 開発方針
- MVP優先でシンプルに実装する
- スクレイピング対象は盛岡市公式イベントカレンダーのみ
- 重複イベントは登録しない
- 過去イベントは表示しない
- 元URLへ必ずリンクする
- 本文は転載せず要約のみ保持する
- 画像は扱わない
- エラー時も処理は止めない
- ログを記録する
- Secretsは環境変数で管理する
- 収益化は考えない

## 対象サイト
### 対象URL
https://www.city.morioka.iwate.jp/event_calendar.html

### 対象範囲
- 一覧ページ（event_calendar.html）
- 各イベントの詳細ページ

### 除外対象
- PDFページ
- 他カテゴリ（文化施設ページなど）
- 外部リンク先のイベントページ

## 技術構成
### フロントエンド
- Next.js（App Router）
- TypeScript
- Tailwind CSS

### DB
- Supabase（PostgreSQL）

### スクレイピング
- Python + BeautifulSoup

### ホスティング
- Vercel

### 定期実行
- GitHub Actions（1日1回）

### AI
- Claude API（説明文の要約のみ）

## データモデル
### events テーブル
- id (uuid)
- title (text)
- description (text)
- start_date (timestamp)
- end_date (timestamp)
- is_all_day (boolean)
- venue (text)
- category (text)
- source_url (text, unique)
- source_site (text) // "盛岡市公式"
- scraped_at (timestamp)
- updated_at (timestamp)

## 重複判定
- source_url をユニークキーとする

## スクレイピング仕様
### 一覧ページ処理
- イベント一覧から以下を取得：
  - タイトル
  - 詳細ページURL
  - カテゴリ
  - 日付（簡易）

### 詳細ページ処理
- 各イベントページから以下を取得：
  - タイトル
  - 日時（開始・終了）
  - 場所
  - 説明文

## 日付処理ルール
- 「YYYY年MM月DD日」形式をパース
- 開始日・終了日を分離
- 終了日がない場合は start_date と同じにする
- 日付不明な場合はスキップ

## データ保存ルール
- source_url が既存の場合は更新
- 新規イベントのみ追加
- scraped_at を毎回更新

## アプリ機能（Phase1）
- イベント一覧表示
- 今日以降のイベントのみ表示
- 日付順ソート
- カテゴリフィルタ
- 詳細ページ表示
- 元URLリンク

## 非機能要件
- エラー時も他イベント処理は継続
- スクレイピングログを出力
- GitHub Actionsで定期実行
- APIキーはフロントに露出しない

## Supabase設定
- RLS有効化
- eventsテーブルは読み取りのみ公開
- 書き込みはサーバー側のみ許可

## GitHub Actions
- 毎日1回スクレイピング
- Pythonスクリプト実行
- Supabaseへ保存

## ディレクトリ構成（必ず最初に提案すること）
- apps/web（Next.js）
- apps/scraper（Python）
- packages/common

## 実装手順
1. ディレクトリ構成を提案
2. Supabaseセットアップ
3. DBスキーマ作成
4. スクレイパー実装
5. データ保存処理
6. Next.jsで一覧表示
7. GitHub Actions設定
8. README作成

## 出力内容
1. ディレクトリ構成
2. 技術選定理由
3. DBスキーマ（SQL）
4. スクレイパーコード
5. フロントエンドコード
6. 環境変数一覧
7. GitHub Actions設定
8. README

## 注意事項
- robots.txtを確認すること
- サイトに負荷をかけない（リクエスト間隔を空ける）
- HTML構造変更に耐える設計にする
- 著作権を侵害しない
- 本文の全文転載は禁止

## Phase2
- 他サイト追加（まいぷれ、Walkerplus）
- 重複統合ロジック強化

## Phase3
- SNS投稿文案生成（自動投稿はしない）
- 管理画面の追加
- 検索・絞り込み機能の改善