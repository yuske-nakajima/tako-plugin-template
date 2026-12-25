import { appendFileSync } from "node:fs";
import { draftTags, releaseState } from "./github.mjs";
import { parseTag } from "./policy.mjs";

// リリースするタグを確かめ、後続のジョブにタグとコミットを渡す
const { GITHUB_REPOSITORY, GITHUB_OUTPUT, RELEASE_SHA, RELEASE_TAG } =
  process.env;

function findTag() {
  if (RELEASE_TAG) return RELEASE_TAG;
  if (!RELEASE_SHA) throw new Error("リリースのタグがありません");
  const drafts = draftTags(GITHUB_REPOSITORY, RELEASE_SHA);
  if (drafts.length > 1)
    throw new Error(
      "下書きが 2 つ以上あります。タグを指定して実行してください",
    );
  return drafts[0];
}

const tag = findTag();
if (tag) {
  parseTag(tag);
  const { sha } = releaseState(GITHUB_REPOSITORY, tag);
  if (RELEASE_SHA && RELEASE_SHA !== sha)
    throw new Error("タグが、リリースしたコミットと違います");
  appendFileSync(GITHUB_OUTPUT, `tag=${tag}\nsha=${sha}\n`);
} else console.log("公開するリリースはありません");
