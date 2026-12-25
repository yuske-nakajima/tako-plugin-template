# プラグイン

宣言の仕様は [tako の docs/plugins.md](https://github.com/yuske-nakajima/tako/blob/main/docs/plugins.md)、項目ごとの使い方は [tako-plugin-kit の README](https://github.com/yuske-nakajima/tako/blob/main/packages/tako-plugin-kit/README.ja.md) にある。

YOU MUST 宣言、サーバー、画面を変えたら、`pnpm run check:plugin` と `claude plugin validate .` を通すこと。
YOU MUST サーバーの起動、health、イベントの受け取りに、kit の `createPluginRuntime()` を使うこと。
YOU MUST 書き込む処理では、Origin かトークンを確かめること。書き込むツールを足したら、宣言の `access` を `write` にすること。
YOU MUST 秘密と残したいものを `TAKO_PLUGIN_DATA` に置き、cookie、localStorage、プロセスの中に持たないこと。MCP のサーバーには `TAKO_PLUGIN_DATA` が渡らない。
YOU MUST 指し示す対象を変えたら、`skills/` の対象の一覧も同じ PR で更新すること。
YOU MUST 手元の tako で試すときは、`pnpm run dev:plugin` で作った `.dev-plugin` を差すこと。リポジトリを直接差すと、npm の公開版が動く。
YOU MUST 使い方が変わったら、英語と日本語の README を同時に更新すること。
