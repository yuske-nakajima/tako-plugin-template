import { execFile } from "node:child_process";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { copyPluginFiles } from "./plugin-files.mjs";
import { requirePackageTerms } from "./public-check/terms.mjs";
import { PACKAGE, tarballName } from "./release/package.mjs";
import { npmReleaseAgeArgs } from "./release/release-age.mjs";
import { inspectTarball } from "./release/tarball.mjs";

const run = promisify(execFile);
const REPOSITORY = path.resolve(import.meta.dirname, "..");

const terms = requirePackageTerms();
// パスに空白と記号があっても動くことを確かめる
const root = await mkdtemp(path.join(os.tmpdir(), "plugin verify #%-"));
const consumer = path.join(root, "consumer");

try {
  await run("pnpm", ["pack", "--pack-destination", root], { cwd: REPOSITORY });
  const { version } = JSON.parse(
    await readFile(path.join(REPOSITORY, "package.json"), "utf8"),
  );
  const tarball = path.join(root, tarballName(version));
  const problems = inspectTarball(tarball, terms);
  if (problems.length > 0)
    throw new Error(`tarball に問題があります\n${problems.join("\n")}`);
  console.log("tarball の中身に問題はありません");

  await mkdir(consumer);
  await writeFile(
    path.join(consumer, "package.json"),
    JSON.stringify({ private: true }),
  );
  await run(
    "npm",
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      ...npmReleaseAgeArgs(
        await readFile(path.join(REPOSITORY, "pnpm-workspace.yaml"), "utf8"),
      ),
      tarball,
    ],
    {
      cwd: consumer,
      env: { ...process.env, NPM_CONFIG_CACHE: path.join(root, "npm-cache") },
      timeout: 180_000,
    },
  );

  // tarball から入れたパッケージに宣言を並べ、宣言の npx が tarball の中身を動かすようにする
  const plugin = path.join(consumer, "node_modules", PACKAGE.name);
  copyPluginFiles(REPOSITORY, plugin);
  const { stdout } = await run(
    path.join(REPOSITORY, "node_modules", ".bin", "tako-plugin-check"),
    [plugin],
    { cwd: consumer, timeout: 120_000 },
  ).catch((error) => {
    throw new Error(`tako-plugin-check に通りません\n${error.stdout}`);
  });
  console.log(stdout.trim());

  const { RELEASE_DIRECTORY } = process.env;
  if (RELEASE_DIRECTORY) {
    await mkdir(RELEASE_DIRECTORY, { recursive: true });
    await copyFile(
      tarball,
      path.join(RELEASE_DIRECTORY, path.basename(tarball)),
    );
    console.log("検証した tarball を RELEASE_DIRECTORY に置きました");
  }
} finally {
  await rm(root, { recursive: true, force: true });
}
