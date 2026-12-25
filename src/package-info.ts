import { readFile } from "node:fs/promises";

const { version }: { version: string } = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);

export const VERSION = version;

/** ビルドした画面の HTML を読む。スクリプトとスタイルは HTML の中に入っている。 */
export function readPage(name: "pane" | "message"): Promise<string> {
  return readFile(
    new URL(`../dist/web/${name}/index.html`, import.meta.url),
    "utf8",
  );
}
