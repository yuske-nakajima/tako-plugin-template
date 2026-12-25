import {
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const TEMPLATE_OWNER = "yuske-nakajima";
const TEMPLATE_REPOSITORY = "tako-plugin-template";
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** 例の名前を、単語としても付け替える場所。ほかの場所では「例」の意味の example を残す。 */
const EXAMPLE_FILES = /^(?:\.claude-plugin|\.tako-plugin|src|skills|test)\//;
const OWNER_FILES = [
  ".claude-plugin/plugin.json",
  ".claude/rules/public-information.md",
  "LICENSE",
  "package.json",
];
const SKIPPED = /^(?:pnpm-lock\.yaml$|scripts\/init\/)/;

/** リモートの URL から、GitHub の持ち主とリポジトリの名前を取り出す。 */
export function parseRemote(url) {
  const match =
    /github\.com(?::443)?[:/]([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url);
  return match ? { owner: match[1], repository: match[2] } : null;
}

/** 引数か、リポジトリの名前の `tako-` のあとを、プラグインの名前にする。 */
export function pluginName(argument, repository) {
  const name = argument ?? /^tako-(.+)$/.exec(repository)?.[1] ?? "";
  if (repository === TEMPLATE_REPOSITORY)
    throw new Error("テンプレートから作ったリポジトリで実行してください");
  if (!NAME.test(name))
    throw new Error(
      "プラグインの名前を、英小文字、数字、ハイフンで指定してください (例: pnpm run init:plugin notes)",
    );
  return name;
}

/** npm のスコープ。省くと、GitHub の持ち主の名前にする。 */
export function npmScope(argument, owner) {
  const scope = (argument ?? owner).replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(scope))
    throw new Error("npm のスコープの形が違います (例: --scope my-npm-name)");
  return scope;
}

/**
 * 例の名前と持ち主を付け替え、README を差し替えて、この処理自身を消す。
 * @param {string} root リポジトリの場所
 * @param {string[]} files 付け替える対象のファイル。リポジトリからの相対パス
 * @param {{owner: string, repository: string, name: string, scope: string}} options scope は npm のスコープ。@ を含めない
 */
export function initPlugin(root, files, options) {
  const { owner, repository, name, scope } = options;
  const title = name
    .split("-")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
  const read = (file) => readFileSync(path.join(root, file), "utf8");
  const write = (file, text) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };
  const names = {
    [`@${TEMPLATE_OWNER}/tako-example`]: `@${scope}/tako-${name}`,
    [`${TEMPLATE_OWNER}/${TEMPLATE_REPOSITORY}`]: `${owner}/${repository}`,
    [TEMPLATE_REPOSITORY]: repository,
    "tako-example": `tako-${name}`,
  };
  const examples = {
    "An example plugin": `The ${name} plugin`,
    example: name,
    Example: title,
  };
  // 付け替えた名前が example を含んでも、もう一度置き換えないよう、1 度に置き換える
  const replaceNames = (text, table) =>
    text.replace(
      new RegExp(`(?:${Object.keys(table).join("|")})(?![A-Za-z0-9_])`, "g"),
      (found) => table[found],
    );
  const rename = (text) => replaceNames(text, names);
  const renameExample = (text) => replaceNames(text, { ...names, ...examples });

  for (const file of files) {
    if (SKIPPED.test(file) || file.startsWith("README.")) continue;
    const text = read(file);
    let next = EXAMPLE_FILES.test(file) ? renameExample(text) : rename(text);
    if (OWNER_FILES.includes(file))
      next = next.replace(
        // tako とその部品を指す名前は、持ち主が違っても変えない
        new RegExp(`(?<![@/])\\b${TEMPLATE_OWNER}\\b(?!/)`, "g"),
        owner,
      );
    if (file === "docs/releasing.md")
      next = next.replace(
        `| Organization or user | \`${TEMPLATE_OWNER}\` |`,
        `| Organization or user | \`${owner}\` |`,
      );
    if (next !== text) write(file, next);
  }
  for (const file of ["README.md", "README.ja.md"])
    write(file, renameExample(read(`scripts/init/${file}`)));

  const manifest = JSON.parse(read("package.json"));
  manifest.description = `The ${name} plugin for tako.`;
  delete manifest.scripts["init:plugin"];
  write("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
  const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
  plugin.description = manifest.description;
  write(".claude-plugin/plugin.json", `${JSON.stringify(plugin, null, 2)}\n`);

  if (
    name !== "example" &&
    readdirSync(path.join(root, "skills")).includes("example")
  )
    renameSync(
      path.join(root, "skills/example"),
      path.join(root, "skills", name),
    );
  rmSync(path.join(root, "scripts/init"), { recursive: true });
}
