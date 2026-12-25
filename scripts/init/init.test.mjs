import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { initPlugin, npmScope, parseRemote, pluginName } from "./init.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const directories = [];

afterEach(() => {
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

function init(options) {
  const root = mkdtempSync(path.join(os.tmpdir(), "plugin-init-"));
  directories.push(root);
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: ROOT, encoding: "utf8" },
  )
    .split("\0")
    .filter((file) => file && existsSync(path.join(ROOT, file)));
  for (const file of files)
    cpSync(path.join(ROOT, file), path.join(root, file), { recursive: true });
  initPlugin(root, files, options);
  const left = files.filter((file) => existsSync(path.join(root, file)));
  return {
    left,
    exists: (file) => existsSync(path.join(root, file)),
    read: (file) => readFileSync(path.join(root, file), "utf8"),
  };
}

describe("プラグインの名前の付け替え", () => {
  const options = {
    owner: "Sample-Owner",
    repository: "tako-my-notes",
    name: "my-notes",
    scope: "sample-npm",
  };

  it("例の名前とテンプレートの名前を残さない", () => {
    const { left, read } = init(options);
    for (const file of left.filter((name) => name !== "pnpm-lock.yaml"))
      expect(read(file), file).not.toMatch(
        /tako-example|tako-plugin-template|init:plugin/,
      );
    for (const file of left.filter((name) =>
      /^(src|test|\.\w+-plugin)\//.test(name),
    ))
      expect(read(file), file).not.toMatch(/\bexample\b/i);
  });

  it("宣言、パッケージ、スキルの名前をそろえる", () => {
    const { read, exists } = init(options);
    const json = (file) => JSON.parse(read(file));
    expect(json("package.json")).toMatchObject({
      name: "@sample-npm/tako-my-notes",
      author: "Sample-Owner",
      bin: { "tako-my-notes": "dist/cli.js" },
      repository: {
        url: "git+https://github.com/Sample-Owner/tako-my-notes.git",
      },
      dependencies: { "@yuske-nakajima/tako-plugin-kit": expect.any(String) },
    });
    expect(json(".claude-plugin/plugin.json")).toMatchObject({
      name: "my-notes",
      author: { name: "Sample-Owner" },
    });
    expect(json(".tako-plugin/plugin.json")).toMatchObject({
      server: {
        args: [
          "-y",
          expect.stringMatching(/^@sample-npm\/tako-my-notes@/),
          "server",
        ],
      },
      views: [{ path: "/pane", title: "My Notes" }],
      navigate: { method: "my-notes.navigate" },
    });
    expect(Object.keys(json(".mcp.json").mcpServers)).toEqual([
      "tako-my-notes",
    ]);
    expect(read("skills/my-notes/SKILL.md")).toContain("name: my-notes");
    expect(read("LICENSE")).toContain("Sample-Owner");
    expect(exists("skills/example")).toBe(false);
  });

  it("tako と共有のワークフローを指す名前は変えない", () => {
    const { read } = init(options);
    expect(read(".github/workflows/dep-check.yml")).toContain(
      "yuske-nakajima/shared-workflows/",
    );
    expect(read("README.md")).toContain("npx @yuske-nakajima/tako plugin add");
    expect(read("README.md")).toContain(
      "https://github.com/Sample-Owner/tako-my-notes.git",
    );
  });

  it.each(["example-notes", "my-example"])(
    "%s のように example を含む名前でも、1 度だけ付け替える",
    (name) => {
      const { read } = init({
        owner: "sample",
        repository: `tako-${name}`,
        name,
        scope: "sample",
      });
      const own = `@sample/tako-${name}`;
      expect(JSON.parse(read("package.json"))).toMatchObject({
        name: own,
        bin: { [`tako-${name}`]: "dist/cli.js" },
        repository: { url: `git+https://github.com/sample/tako-${name}.git` },
      });
      expect(JSON.parse(read(".tako-plugin/plugin.json"))).toMatchObject({
        server: { args: ["-y", `${own}@0.1.0`, "server"] },
        navigate: { method: `${name}.navigate` },
      });
      expect(JSON.parse(read(".claude-plugin/plugin.json")).name).toBe(name);
    },
  );

  it("名前の付け替えの処理を残さない", () => {
    const { exists } = init(options);
    expect(exists("scripts/init")).toBe(false);
  });
});

describe("名前の決め方", () => {
  it.each([
    "https://github.com/sample/tako-notes.git",
    "https://github.com/sample/tako-notes",
    "git@github.com:sample/tako-notes.git",
    "ssh://git@github.com/sample/tako-notes.git",
    "ssh://git@ssh.github.com:443/sample/tako-notes.git",
  ])("%s から、持ち主とリポジトリを読む", (url) => {
    expect(parseRemote(url)).toEqual({
      owner: "sample",
      repository: "tako-notes",
    });
  });

  it("GitHub でない URL を断る", () => {
    expect(parseRemote("https://git.example/sample/tako-notes")).toBeNull();
  });

  it("引数を優先し、なければリポジトリの名前から決める", () => {
    expect(pluginName(undefined, "tako-notes")).toBe("notes");
    expect(pluginName("todo", "tako-notes")).toBe("todo");
  });

  it("npm のスコープは、省くと持ち主の名前にする", () => {
    expect(npmScope(undefined, "Sample")).toBe("sample");
    expect(npmScope("@my-npm", "Sample")).toBe("my-npm");
    expect(() => npmScope("a/b", "Sample")).toThrow();
  });

  it.each([
    [undefined, "notes"],
    ["Notes", "tako-notes"],
    ["-notes", "tako-notes"],
    ["notes", "tako-plugin-template"],
  ])("%j と %s を断る", (argument, repository) => {
    expect(() => pluginName(argument, repository)).toThrow();
  });
});
