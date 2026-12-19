# simple-bbs

自分用のシンプルな掲示板アプリです。ログイン不要で、手元の PC で動かします。

- スレッドの一覧・作成
- スレッドへの書き込み（名前は空欄なら「名無しさん」）
- 投稿の削除（最後の投稿を消すとスレッドも消えます）
- 投稿のお気に入り（☆ を押すと ★ に。トップの「★ お気に入り」から一覧できます）

## 構成

- Next.js（App Router、Server Actions）+ TypeScript
- SQLite（better-sqlite3）。データは `data/bbs.db` に保存されます（`BBS_DB_PATH` で変更可）

## 使い方

```bash
npm install
npm run dev          # http://localhost:3000
```

本番ビルドで動かす場合:

```bash
npm run build
npm start
```

## テスト

```bash
npm test             # データ層のユニットテスト（Vitest）
npm run typecheck
npm run lint

# ブラウザでのスモークテスト（アプリを起動した状態で、Chrome のパスを指定）
BASE_URL=http://localhost:3000 CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run e2e
```
