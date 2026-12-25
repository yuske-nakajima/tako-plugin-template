# tako-plugin-template

[English](./README.md)

[tako](https://github.com/yuske-nakajima/tako) のプラグインを作るためのテンプレートリポジトリです。そのまま動く小さなプラグインが入っています。

| 内容 | 場所 |
| --- | --- |
| ツール `show_message` と、会話の中の画面 | `src/mcp.ts`、`src/web/message/` |
| tako のペインに出し、Claude が指し示せるページ | `src/server.ts`、`src/web/pane/` |
| Claude に使いどころを伝えるスキル | `skills/example/` |
| Claude Code と tako の宣言 | `.claude-plugin/`、`.tako-plugin/`、`.mcp.json` |
| 公開してはいけない情報の検査、CI、npm への公開 | `.githooks/`、`scripts/`、`.github/workflows/` |

## プラグインを作り始める

[mise](https://mise.jdx.dev/) と [GitHub CLI](https://cli.github.com/) が要ります。

1. GitHub の[メールの設定](https://github.com/settings/emails)で「Keep my email addresses private」を有効にします。新しいリポジトリの最初のコミットは GitHub が作り、そこに実際のメールが入ると CI に失敗します

2. このテンプレートから `tako-<name>` という名前のリポジトリを作り、clone します

   ```bash
   gh repo create tako-<name> --template yuske-nakajima/tako-plugin-template --public --clone
   ```

3. リポジトリの中で、道具と依存を入れます。Git のフックも有効になります

   ```bash
   mise install
   pnpm install
   ```

4. 例の名前を付け替えます。名前、npm のスコープ、URL は、リモートの `origin` から決まります。README も差し替えます。メールが noreply でなければ、このリポジトリだけに GitHub の noreply のメールを設定します

   ```bash
   pnpm run init:plugin
   ```

   公開するには、npm のスコープが自分のものである必要があります。npm の名前がリポジトリの持ち主と違うときは、`pnpm run init:plugin --scope <npm の名前>` のように渡します

5. 公開してはいけない語の一覧を、`~/.config/tako-dev/private-terms.txt` に 1 行 1 語で用意します。一覧がないとコミットに失敗します。この検査だけを省くには、`git config --local tako.privateTerms skip` を実行します

6. 結果をコミットします。GitHub の設定と最初の公開は、[docs/releasing.md](./docs/releasing.md) のとおりに進めます

宣言は、npm のパッケージを `npx` で動かします。Windows では、tako がプラグインのサーバーを `npx` で起動できないため、ペインは開きません。ツールと会話の中の画面は、サーバーを使いません。

## 開発

```bash
pnpm run dev:plugin
npx @yuske-nakajima/tako plugin link .dev-plugin
```

宣言は npm の公開版を動かします。`dev:plugin` は、ビルドしてから、手元のビルドを動かす宣言に書き換えた写しを `.dev-plugin/` に作ります。変更したら、もう一度実行して tako を起動し直します。

| コマンド | 内容 |
| --- | --- |
| `pnpm run check` | 書き方と整形を調べる |
| `pnpm run typecheck` | 型を調べる |
| `pnpm run test` | テストを動かす |
| `pnpm run check:plugin` | ビルドし、tako と同じように起動して、tako の約束事に沿っているかを調べる |
| `pnpm run verify:package` | npm の配布物を別のディレクトリーに入れて、同じ検査をする |
| `pnpm run check:public <file>` | Issue や PR に投稿する文を、投稿の前に調べる |

宣言の書き方は、[プラグインの作り方](https://github.com/yuske-nakajima/tako/blob/main/docs/plugins.md) と [tako-plugin-kit の README](https://github.com/yuske-nakajima/tako/blob/main/packages/tako-plugin-kit/README.ja.md) にあります。

Anthropic の公式製品ではなく、Anthropic の提携製品でもありません。

## ライセンス

[MIT](./LICENSE)
