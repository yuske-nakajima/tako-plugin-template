import { existsSync, readFileSync } from "node:fs";
import { validateManifest } from "@yuske-nakajima/tako-plugin-kit";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const own = JSON.parse(read("package.json"));
const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
const manifest = JSON.parse(read(".tako-plugin/plugin.json"));
// ツールを持たないプラグインには .mcp.json がない
const hasMcp = existsSync(new URL("../.mcp.json", import.meta.url));
const { mcpServers } = hasMcp
  ? JSON.parse(read(".mcp.json"))
  : { mcpServers: {} };

describe("宣言", () => {
  it("tako の宣言が正しい", () => {
    expect(validateManifest(manifest)).toMatchObject({ ok: true });
  });

  it.runIf(hasMcp)("MCP のサーバーの名前が、プラグインの名前と合う", () => {
    expect(Object.keys(mcpServers)).toEqual([`tako-${plugin.name}`]);
  });

  it("どの宣言も、package.json と同じ版を指す", () => {
    const spec = `${own.name}@${own.version}`;
    expect(plugin.version).toBe(own.version);
    expect(manifest.server.args[1]).toBe(spec);
    for (const server of Object.values<{ args: string[] }>(mcpServers))
      expect(server.args[1]).toBe(spec);
    expect(JSON.parse(read(".release-please-manifest.json"))).toEqual({
      ".": own.version,
    });
  });

  it("リリース PR が書き直しても、宣言の書き方が変わらない", () => {
    for (const file of [
      ".claude-plugin/plugin.json",
      ".tako-plugin/plugin.json",
      ...(hasMcp ? [".mcp.json"] : []),
    ])
      expect(read(file), file).toBe(
        `${JSON.stringify(JSON.parse(read(file)), null, 2)}\n`,
      );
  });

  it("リリース PR が、版を書いたすべての宣言を更新する", () => {
    const config = JSON.parse(read("release-please-config.json"));
    expect(config.packages["."]["extra-files"]).toEqual([
      {
        type: "json",
        path: ".claude-plugin/plugin.json",
        jsonpath: "$.version",
      },
      {
        type: "json",
        path: ".tako-plugin/plugin.json",
        jsonpath: "$.server.args[1]",
      },
      ...(hasMcp
        ? [
            {
              type: "json",
              path: ".mcp.json",
              jsonpath: "$.mcpServers.*.args[1]",
            },
          ]
        : []),
    ]);
  });

  it("スキルに書いた指し示しの対象が、ペインの画面にある", () => {
    const skill = read(`skills/${plugin.name}/SKILL.md`);
    const targets = [...skill.matchAll(/^\| `([\w-]+)` \|/gm)].map(
      ([, target]) => target,
    );
    const sections = [
      ...read("src/web/pane/index.html").matchAll(/<section id="([\w-]+)"/g),
    ].map(([, id]) => id);
    expect(targets.length).toBeGreaterThan(0);
    expect(targets).toEqual(sections);
  });
});
