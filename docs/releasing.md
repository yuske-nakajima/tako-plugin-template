# 版と公開の手順

リリース PR のマージを、公開の承認として扱います。通常の PR をマージしても公開されません。

```text
通常の PR を main へ squash マージ
  → release-please がリリース PR を作成・更新
  → リリース PR の CI を承認し、成功を待つ
  → リリース PR をマージ
  → タグと、GitHub Release の下書きを作成
  → タグのコミットで検証し、tarball を作る
  → npm へ公開して、GitHub Release を公開
```

## 版の決め方

版の正本は `package.json` の `version` で、タグは `v1.2.3` の形です。tako は、この形のいちばん新しいタグを入れます。
次のものは、リリース PR だけが変えます。

- `package.json`、`.claude-plugin/plugin.json`、`.release-please-manifest.json` の版
- `.tako-plugin/plugin.json` と `.mcp.json` の、`npx` で動かすパッケージの版
- `CHANGELOG.md`

PR のタイトルが squash のコミットになり、次の版を決めます。

| タイトル | 1.0.0 以降 | 0.x |
| --- | --- | --- |
| `feat!:` など `!` 付き | major | minor |
| `feat:` | minor | minor |
| `fix:`、`perf:`、`refactor:`、`docs:`、`deps:` | patch | patch |
| `ci:`、`test:`、`chore:`、`build:`、`style:`、`revert:` | 上がらない | 上がらない |

## GitHub の設定

テンプレートから作ったリポジトリには、設定が引き継がれません。最初に次を設定します。

- General: Squash merging だけを許し、コミットのタイトルを「Pull request title」、本文を空にする
- Actions → General: 「Allow GitHub Actions to create and approve pull requests」を有効にする。release-please がリリース PR を作るのに使う
- Rules: main に、PR を必須、ステータスチェック `ci` を必須、force push と削除の禁止を設定する
- Labels: 依存チェックが使う `dependencies` を作る
- 利用者の Settings → Emails: 「Keep my email addresses private」と「Block command line pushes that expose my email」を有効にする

## 最初の公開

npm の Trusted Publisher は、公開済みのパッケージにだけ登録できます。最初の版は、手元から公開します。
タグを付け終えるまで、リリース PR をマージしません。先にマージすると、npm にない版のタグが付き、公開も止まります。

1. main の最新のコミットで、検証した tarball を作ります

   ```bash
   RELEASE_DIRECTORY=/tmp/plugin-release pnpm run verify:package
   ```

2. リポジトリの外で公開します

   ```bash
   cd /tmp/plugin-release
   npm login
   npm publish ./*.tgz --access public
   ```

3. tarball を作ったコミットに、`package.json` の版のタグ（`0.1.0` なら `v0.1.0`）を付けて push します。先にできていたリリース PR は、次に main が変わると、このタグからの変更だけに作り直されます。次の版の変更履歴の起点になります
4. npm のパッケージの Settings → Trusted Publisher に、次を登録します

   | 項目 | 値 |
   | --- | --- |
   | Publisher | GitHub Actions |
   | Organization or user | `yuske-nakajima` |
   | Repository | `tako-plugin-template` |
   | Workflow filename | `release.yml` |
   | Environment | 空欄 |
   | Allowed actions | `npm publish` |

登録は、次のリリース PR をマージする直前に行います。登録から 2 日以内に公開が成功しないと失効します。失効したら、削除して登録し直します。
npm の長期トークンと、GitHub の個人用アクセストークンは使いません。

## 通常の公開

1. リリース PR の版と `CHANGELOG.md` を確かめます。文章を直すときは、マージの直前に、リリース PR のブランチの `CHANGELOG.md` を直します
2. マージ欄で「Approve workflows to run」を押し、CI の成功を待ちます。リリース PR に新しいコミットが積まれたら、承認し直します
3. リリース PR をマージします
4. Actions の Release の成功、npm の版、GitHub Release の公開を確かめます

## 失敗したとき

GitHub Release は下書きのまま残ります。原因を直してから、残っているタグを指定して再開します。

```bash
gh workflow run release.yml --ref main -f tag=v1.2.3
```

- 一時的な原因なら、失敗した run のやり直しでも再開できます
- 公開用のスクリプトと workflow を直したときは、main にマージしてから上のコマンドを使います
- 配布物のコードに原因があるときは、次の版で直します。版とタグは付け直しません

タグは npm への公開より先に付きます。公開が終わるまでの間、tako はこの版を選んで取得に失敗します。前の版を入れている利用者は、前の版のまま動きます。
再開できず次の版を待つ間に新しく入れる人には、前の版を指定してもらいます。タグは消しません。消すと、release-please が前の版からの変更を数えられなくなります。

```bash
npx @yuske-nakajima/tako plugin add "https://github.com/yuske-nakajima/tako-plugin-template.git#v1.2.2"
```

## 依存の版

依存の版は `package.json` に `^` を付けずに書きます。
`pnpm-workspace.yaml` の `minimumReleaseAge` により、公開から 7 日経った版だけを使います。推移的な依存も対象です。
`@yuske-nakajima/tako-plugin-kit` だけは、tako の約束事に合わせて一緒に上げるため、`minimumReleaseAgeExclude` で外しています。
依存の更新を公開するときは、タイトルを `fix(deps):` にします。`chore(deps):` では版が上がりません。
