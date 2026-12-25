# 版と依存

手順は `docs/releasing.md` にある。

YOU MUST `package.json` の `version` を版の正本として扱うこと。
YOU MUST 通常の PR では、`version` と、宣言の `npx` のパッケージの版を変えないこと。
YOU MUST 宣言で `npx` のパッケージを足したり並べ替えたりしたら、`release-please-config.json` の `extra-files` も同じ PR で更新すること。
YOU MUST 公開する画面かファイルの場所を変えたら、`scripts/release/package.mjs` の `required` も同じ PR で更新すること。
YOU MUST PR のタイトルに Conventional Commits を使い、非互換の変更には `!` を付けること。
YOU MUST 公開済みの版とタグを付け直さないこと。
YOU MUST 依存の版は `^` を付けずに書くこと。
YOU MUST `minimumReleaseAge` と `minimumReleaseAgeStrict` を下げたり外したりしないこと。`minimumReleaseAgeExclude` は、作者と合意してから、1 行に 1 項目の `- ` の形で足すこと。
