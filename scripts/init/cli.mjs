import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { parseArgs } from "node:util";
import { isNoreplyEmail } from "../public-check/rules.mjs";
import { initPlugin, npmScope, parseRemote, pluginName } from "./init.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const run = (command, ...args) =>
  execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim();

function currentEmail() {
  const result = spawnSync("git", ["config", "user.email"], {
    cwd: root,
    encoding: "utf8",
  });
  return result.stdout.trim();
}

/** noreply でないメールのときだけ、このリポジトリに GitHub の noreply のメールを設定する。 */
function useNoreplyEmail() {
  if (isNoreplyEmail(currentEmail())) return;
  const user = JSON.parse(run("gh", "api", "user"));
  run("git", "config", "--local", "user.name", user.login);
  run(
    "git",
    "config",
    "--local",
    "user.email",
    `${user.id}+${user.login}@users.noreply.github.com`,
  );
  console.log("このリポジトリに、GitHub の noreply のメールを設定しました");
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { repository: { type: "string" }, scope: { type: "string" } },
  });
  if (run("git", "status", "--porcelain") !== "")
    throw new Error("コミットしていない変更があります。先に片付けてください");
  const remote = values.repository
    ? parseRemote(`https://github.com/${values.repository}`)
    : // get-url は、利用者の insteadOf で書き換えた URL を返す
      parseRemote(run("git", "config", "--get", "remote.origin.url"));
  if (!remote)
    throw new Error(
      "リモートの origin から GitHub のリポジトリを読めません。--repository <持ち主>/<リポジトリ> で指定してください",
    );
  const name = pluginName(positionals[0], remote.repository);
  const scope = npmScope(values.scope, remote.owner);
  useNoreplyEmail();
  const files = run("git", "ls-files", "-z").split("\0").filter(Boolean);
  initPlugin(root, files, { ...remote, name, scope });
  run("pnpm", "run", "format");
  console.log(
    `プラグインの名前を ${name}、npm のパッケージを @${scope}/tako-${name} にしました。git diff で確かめてからコミットしてください`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
