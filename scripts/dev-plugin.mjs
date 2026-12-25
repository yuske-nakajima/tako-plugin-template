import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { copyPluginFiles } from "./plugin-files.mjs";

// 宣言は npm の公開版を動かすので、手元のビルドを動かす宣言に書き換えた写しを作る
const root = path.resolve(import.meta.dirname, "..");
const target = path.join(root, ".dev-plugin");
const read = (file) => JSON.parse(readFileSync(path.join(root, file), "utf8"));
const { name, bin } = read("package.json");
const [entry] = Object.values(bin);

function local(launch) {
  if (launch.command !== "npx") return launch;
  const args = launch.args ?? [];
  const at = args.findIndex((arg) => arg.startsWith(`${name}@`));
  if (at < 0) return launch;
  return {
    ...launch,
    command: "node",
    args: [path.join(root, entry), ...args.slice(at + 1)],
  };
}

function rewrite(file, change) {
  if (existsSync(path.join(root, file)))
    writeFileSync(
      path.join(target, file),
      `${JSON.stringify(change(read(file)), null, 2)}\n`,
    );
}

rmSync(target, { recursive: true, force: true });
copyPluginFiles(root, target);
rewrite(".tako-plugin/plugin.json", (manifest) =>
  manifest.server ? { ...manifest, server: local(manifest.server) } : manifest,
);
rewrite(".mcp.json", ({ mcpServers }) => ({
  mcpServers: Object.fromEntries(
    Object.entries(mcpServers).map(([key, launch]) => [key, local(launch)]),
  ),
}));
console.log(`手元のビルドを動かすプラグインを作りました。次のコマンドで tako に差せます
  npx @yuske-nakajima/tako plugin link ${path.relative(process.cwd(), target)}`);
