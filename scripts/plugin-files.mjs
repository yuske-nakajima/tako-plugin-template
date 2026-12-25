import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

/** 宣言から読まれないファイル。残りは、スキルや hooks から読まれることがある。 */
const SKIPPED = /^(?:src|test)\/|^(?:package\.json|pnpm-[\w-]+\.yaml)$/;

/** 宣言と、宣言から読まれうるファイルを写す。.gitignore で外したファイルは写さない。 */
export function copyPluginFiles(root, target) {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: root, encoding: "utf8" },
  )
    .split("\0")
    .filter((file) => file && !SKIPPED.test(file));
  for (const file of files) {
    // 消してまだコミットしていないファイルも一覧に出る
    if (!existsSync(path.join(root, file))) continue;
    mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    cpSync(path.join(root, file), path.join(target, file), { recursive: true });
  }
}
