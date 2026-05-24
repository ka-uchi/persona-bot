# persona-bot

Discord DM で人格を持って会話する最小構成の bot です。OpenAI 互換 API を話す LLM サーバーをバックエンドに使います。

## 前提

- Node.js 20 以上
- `pnpm` もしくは `npm`
- Discord Developer Portal で作成した bot
- `llama-server` などの OpenAI 互換エンドポイントが起動済み

`LLM_ENDPOINT` は `/v1/chat/completions` を提供している必要があります。例: `http://localhost:8080/v1`

## セットアップ

1. Discord Developer Portal で bot を作成する
2. Bot 設定で `Message Content Intent` を有効化する
3. OAuth2 URL Generator から bot を自分のサーバーに招待する
4. `.env.example` を元に `.env` を作成し、値を設定する
5. `config/persona.yaml.example` を元に `config/persona.yaml` を作る
6. 依存関係を入れる

```bash
cp .env.example .env
cp config/persona.yaml.example config/persona.yaml
pnpm install
```

`.env` の主な項目:

- `DISCORD_TOKEN`: Discord bot token
- `OWNER_DISCORD_ID`: DM を受け付ける Discord ユーザー ID
- `LLM_ENDPOINT`: OpenAI 互換 API のベース URL
- `LLM_MODEL`: 利用するモデル名

## ペルソナ設定

人格定義は `config/persona.yaml` から読み込みます。公開リポジトリには `config/persona.yaml.example` のみ含め、実際の `config/persona.yaml` は各自で作成する前提です。

## 起動

```bash
pnpm dev
```

本番向けにビルドする場合:

```bash
pnpm build
pnpm start
```

## 動作確認

1. `llama-server` などの OpenAI 互換サーバーが起動していることを確認する
2. `pnpm install` 後に `.env` を設定する
3. `pnpm dev` で bot を起動する
4. 自分の Discord アカウントから bot に DM を送る
5. `OWNER_DISCORD_ID` と一致するユーザーからの DM に対してのみ、人格を保った返答が来ることを確認する

## 補足

- 今回のスコープは DM のみです。サーバーチャンネルの投稿は無視します
- 短期記憶はインメモリです。再起動で消えます
- ベクトル DB、永続記憶、ペルソナ切替、権限管理、外部ツール連携は未実装です
- `.env` やトークン類はコミットしないでください
- `config/persona.yaml` もローカル専用として扱い、コミットしないでください
